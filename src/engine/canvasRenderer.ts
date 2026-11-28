import { COLOR_THEMES } from '../constants/themes';
import {
  BackgroundMode,
  ColorThemeId,
  ColorThemePalette,
  MotionStyle,
  RenderSlide,
  WatermarkConfig,
} from '../types/studio';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  globalTime: number;
  totalDuration: number;
  slide: RenderSlide | null;
  slideElapsed: number;
  motionStyle: MotionStyle;
  backgroundMode: BackgroundMode;
  colorTheme: ColorThemeId;
  watermark: WatermarkConfig;
  logoImage: HTMLImageElement | null;
  frequencyData: Uint8Array | null;
}

interface WordToken {
  text: string;
  highlighted: boolean;
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Deterministic pseudo-random helper for consistent starfield particles.
 */
function seededValue(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Parses text into tokens preserving *explicit* highlights and matching scene keywords.
 */
function tokenizeHighlightedText(
  rawText: string,
  keywords: string[]
): WordToken[] {
  const normalizedKeywords = keywords
    .map((k) => k.toLowerCase().trim())
    .filter(Boolean);

  // Split by spaces while keeping *phrase* or [phrase] intact if single word or multi-word
  const tokens: WordToken[] = [];
  const regex = /(\*[^*]+\*|\[[^\]]+\]|\S+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    const rawToken = match[1];
    const isStar = rawToken.startsWith('*') && rawToken.endsWith('*') && rawToken.length > 2;
    const isBracket = rawToken.startsWith('[') && rawToken.endsWith(']') && rawToken.length > 2;

    if (isStar || isBracket) {
      const inner = rawToken.slice(1, -1).trim();
      inner.split(/\s+/).forEach((sub) => {
        if (sub) tokens.push({ text: sub, highlighted: true });
      });
    } else {
      const stripped = rawToken.replace(/[।.,!?'"():;—-]/g, '').toLowerCase();
      const isKeyword =
        stripped.length > 0 &&
        normalizedKeywords.some(
          (kw) => stripped === kw || (kw.length >= 4 && stripped.includes(kw))
        );
      tokens.push({ text: rawToken, highlighted: isKeyword });
    }
  }

  return tokens;
}

/**
 * Wraps WordTokens across multiple balanced lines fitting inside maxWidth.
 */
function layoutTokenLines(
  ctx: CanvasRenderingContext2D,
  tokens: WordToken[],
  maxWidth: number,
  baseFontSize: number,
  fontFamily: string
): WordToken[][] {
  const lines: WordToken[][] = [];
  let currentLine: WordToken[] = [];
  let currentWidth = 0;

  ctx.font = `700 ${baseFontSize}px ${fontFamily}`;
  const spaceWidth = ctx.measureText(' ').width;

  for (const token of tokens) {
    ctx.font = `${token.highlighted ? 700 : 600} ${
      token.highlighted ? Math.round(baseFontSize * 1.07) : baseFontSize
    }px ${fontFamily}`;
    const w = ctx.measureText(token.text).width;

    if (currentLine.length > 0 && currentWidth + spaceWidth + w > maxWidth) {
      lines.push(currentLine);
      currentLine = [token];
      currentWidth = w;
    } else {
      if (currentLine.length > 0) currentWidth += spaceWidth;
      currentLine.push(token);
      currentWidth += w;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  mode: BackgroundMode,
  theme: ColorThemePalette,
  frequencyData: Uint8Array | null
): void {
  // Base dark gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Ambient central radial glow
  const pulse = 0.88 + Math.sin(time * 1.2) * 0.12;
  const rad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    width * 0.04,
    width * 0.5,
    height * 0.48,
    Math.max(width, height) * 0.62 * pulse
  );
  rad.addColorStop(0, theme.accentSoft);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);

  if (mode === 'cyber-grid') {
    ctx.save();
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = Math.max(1, width / 960);

    // Horizon perspective grid on lower half + subtle vertical grid
    const horizonY = height * 0.46;
    const vanishX = width * 0.5;
    const cols = 16;
    for (let i = -cols; i <= cols; i++) {
      const bottomX = vanishX + (i / cols) * width * 1.5;
      ctx.beginPath();
      ctx.moveTo(vanishX + i * (width * 0.015), horizonY);
      ctx.lineTo(bottomX, height);
      ctx.stroke();
    }

    const speed = (time * 0.55) % 1;
    const rows = 12;
    for (let r = 0; r < rows; r++) {
      const progress = (r + speed) / rows;
      const eased = Math.pow(progress, 2.1);
      const y = horizonY + eased * (height - horizonY);
      ctx.globalAlpha = Math.min(1, progress * 1.3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Subtle upper subtle blueprint lines
    ctx.globalAlpha = 0.25;
    const cellSize = Math.round(Math.min(width, height) / 10);
    const offset = (time * 18) % cellSize;
    for (let x = offset; x < width; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, horizonY);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mode === 'starfield') {
    ctx.save();
    const count = 58;
    const points: Array<{ x: number; y: number; r: number; a: number }> = [];
    for (let i = 0; i < count; i++) {
      const baseX = seededValue(i * 3 + 1);
      const baseY = seededValue(i * 3 + 2);
      const speed = 0.018 + seededValue(i * 3 + 3) * 0.035;
      const x = ((baseX + time * speed * 0.45) % 1) * width;
      const y = ((baseY - time * speed) % 1 + 1) % 1 * height;
      const r = (1.2 + seededValue(i + 99) * 2.6) * (width / 1080);
      const a = 0.25 + seededValue(i + 55) * 0.65;
      points.push({ x, y, r, a });

      ctx.fillStyle = i % 4 === 0 ? theme.accentBright : theme.textPrimary;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle constellation links
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1;
    const linkDist = Math.min(width, height) * 0.16;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          ctx.globalAlpha = (1 - dist / linkDist) * 0.18;
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  } else if (mode === 'audio-waveform') {
    ctx.save();
    const barCount = 44;
    const barAreaW = width * 0.78;
    const startX = (width - barAreaW) / 2;
    const step = barAreaW / barCount;
    const barW = step * 0.54;
    const baseY = height * 0.84;
    const maxBarH = height * 0.24;

    for (let i = 0; i < barCount; i++) {
      let energy = 0;
      if (frequencyData && frequencyData.length > 0) {
        const bin = Math.floor((i / barCount) * (frequencyData.length * 0.75));
        energy = frequencyData[bin] / 255;
      }
      // Smooth organic fallback wave so bars always look dynamic
      const synthWave =
        0.22 +
        0.28 * Math.abs(Math.sin(time * 3.4 + i * 0.42)) +
        0.16 * Math.abs(Math.cos(time * 2.1 - i * 0.25));
      const amp = Math.max(energy, synthWave * 0.65);
      const barH = Math.max(6, amp * maxBarH);

      const x = startX + i * step;
      const y = baseY - barH / 2;

      ctx.fillStyle = i % 3 === 0 ? theme.accentBright : theme.accent;
      ctx.globalAlpha = 0.22 + amp * 0.42;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, barW / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft edge vignette for high legibility
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.3,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

function drawTechFrameDecor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ColorThemePalette,
  motionStyle: MotionStyle,
  slideProgress: number
): void {
  const pad = Math.round(Math.min(width, height) * 0.045);
  const cornerLen = Math.round(Math.min(width, height) * 0.035);

  ctx.save();
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = Math.max(1.5, width / 640);

  // Subtle corner brackets
  const corners = [
    [pad, pad, 1, 1],
    [width - pad, pad, -1, 1],
    [pad, height - pad, 1, -1],
    [width - pad, height - pad, -1, -1],
  ];
  corners.forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * cornerLen);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * cornerLen, y);
    ctx.stroke();
  });

  if (motionStyle === 'focus-pulse') {
    // Expanding concentric pulse rings
    const ringProgress = (slideProgress * 1.4) % 1;
    const radius =
      Math.min(width, height) * (0.14 + easeOutCubic(ringProgress) * 0.34);
    ctx.strokeStyle = theme.accentBright;
    ctx.globalAlpha = (1 - ringProgress) * 0.28;
    ctx.lineWidth = Math.max(2, width / 420);
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.5, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (motionStyle === 'typewriter-scan') {
    // Sweeping horizontal cyber scan line
    const scanY = ((slideProgress * 1.35) % 1) * height;
    const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    scanGrad.addColorStop(0, 'rgba(0,0,0,0)');
    scanGrad.addColorStop(0.5, theme.accentSoft);
    scanGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = scanGrad;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(0, scanY - 24, width, 48);

    ctx.strokeStyle = theme.accentBright;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, scanY);
    ctx.lineTo(width, scanY);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermark: WatermarkConfig,
  logoImage: HTMLImageElement | null,
  theme: ColorThemePalette
): void {
  if (!watermark.enabled) return;
  const text = watermark.brandText.trim();
  if (!text && !logoImage) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0.15, Math.min(1, watermark.opacity));

  const margin = Math.round(Math.min(width, height) * 0.045);
  const fontSize = Math.round(Math.min(width, height) * 0.026);
  const iconSize = Math.round(fontSize * 1.45);
  const fontFamily = `'Outfit', 'Hind Siliguri', sans-serif`;

  ctx.font = `600 ${fontSize}px ${fontFamily}`;
  const textW = text ? ctx.measureText(text).width : 0;
  const gap = text && logoImage ? Math.round(fontSize * 0.45) : 0;
  const totalW = (logoImage ? iconSize : 0) + gap + textW;
  const totalH = Math.max(iconSize, fontSize * 1.2);

  let x = margin;
  let y = margin;
  if (watermark.position === 'top-right') {
    x = width - margin - totalW;
    y = margin;
  } else if (watermark.position === 'bottom-left') {
    x = margin;
    y = height - margin - totalH;
  } else if (watermark.position === 'bottom-right') {
    x = width - margin - totalW;
    y = height - margin - totalH;
  }

  let cursorX = x;
  if (logoImage && logoImage.complete && logoImage.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cursorX, y, iconSize, iconSize, Math.round(iconSize * 0.22));
    ctx.clip();
    ctx.drawImage(logoImage, cursorX, y, iconSize, iconSize);
    ctx.restore();
    cursorX += iconSize + gap;
  } else if (text) {
    // Draw crisp minimal monogram mark if no custom PNG uploaded
    const badgeSize = Math.round(fontSize * 1.25);
    ctx.fillStyle = theme.accentSoft;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cursorX, y + (totalH - badgeSize) / 2, badgeSize, badgeSize, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.accentBright;
    ctx.font = `700 ${Math.round(fontSize * 0.68)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initials = text
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    ctx.fillText(
      initials || 'R',
      cursorX + badgeSize / 2,
      y + totalH / 2 + 1
    );
    cursorX += badgeSize + Math.round(fontSize * 0.45);
  }

  if (text) {
    ctx.font = `600 ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.fillText(text, cursorX, y + totalH / 2);
  }

  ctx.restore();
}

export function renderStudioFrame(params: RenderFrameParams): void {
  const {
    ctx,
    width,
    height,
    globalTime,
    totalDuration,
    slide,
    slideElapsed,
    motionStyle,
    backgroundMode,
    colorTheme,
    watermark,
    logoImage,
    frequencyData,
  } = params;

  const theme = COLOR_THEMES[colorTheme];
  ctx.clearRect(0, 0, width, height);

  // 1. Background Visual Mode
  drawBackground(
    ctx,
    width,
    height,
    globalTime,
    backgroundMode,
    theme,
    frequencyData
  );

  if (!slide) return;

  const slideDuration = Math.max(0.5, slide.duration);
  const progress = Math.max(0, Math.min(1, slideElapsed / slideDuration));

  // 2. Motion Decor (corner brackets, scanline, pulse rings)
  drawTechFrameDecor(ctx, width, height, theme, motionStyle, progress);

  // 3. Entrance & Exit Envelope
  const enterT = Math.min(1, slideElapsed / 0.48);
  const exitRemaining = slideDuration - slideElapsed;
  const exitAlpha = exitRemaining < 0.28 ? Math.max(0, exitRemaining / 0.28) : 1;
  const alpha = easeOutCubic(enterT) * exitAlpha;

  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (motionStyle === 'tech-zoom') {
    scale = 0.94 + progress * 0.1;
    offsetY = (1 - easeOutCubic(enterT)) * (height * 0.02);
  } else if (motionStyle === 'kinetic-slide') {
    const slideEase = easeOutCubic(enterT);
    offsetX = (1 - slideEase) * (width * 0.09);
    scale = 0.98 + slideEase * 0.02;
  } else if (motionStyle === 'focus-pulse') {
    scale = 0.86 + easeOutBack(enterT) * 0.14;
  } else if (motionStyle === 'typewriter-scan') {
    scale = 1;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(width * 0.5 + offsetX, height * 0.5 + offsetY);
  ctx.scale(scale, scale);

  const isPortrait = height > width;
  const isSquare = Math.abs(width - height) < 10;
  const fontFamily = `'Hind Siliguri', 'Outfit', sans-serif`;
  const monoFamily = `'JetBrains Mono', monospace`;

  const maxTextWidth = isPortrait
    ? width * 0.84
    : isSquare
      ? width * 0.82
      : width * 0.78;

  // Base font sizing responsive to aspect ratio & word count
  const cleanTitleForMeasure = slide.title.replace(/[*[\]]/g, '');
  const charLen = cleanTitleForMeasure.length;
  let baseFontSize = isPortrait
    ? width * 0.068
    : isSquare
      ? width * 0.056
      : width * 0.048;

  if (slide.kind === 'hook') {
    baseFontSize *= 1.12;
  } else if (charLen > 70) {
    baseFontSize *= 0.82;
  } else if (charLen > 45) {
    baseFontSize *= 0.9;
  }
  baseFontSize = Math.round(baseFontSize);

  // If Typewriter mode, compute visible character slice
  const tokensAll = tokenizeHighlightedText(slide.title, slide.keywords);
  let tokensToRender = tokensAll;
  let showCursor = false;

  if (motionStyle === 'typewriter-scan') {
    const typeProgress = Math.min(1, progress / 0.58);
    const totalChars = tokensAll.reduce((acc, t) => acc + t.text.length, 0);
    const visibleChars = Math.max(1, Math.floor(totalChars * typeProgress));
    showCursor = typeProgress < 0.98 && Math.floor(globalTime * 5) % 2 === 0;

    let remaining = visibleChars;
    const sliced: WordToken[] = [];
    for (const tok of tokensAll) {
      if (remaining <= 0) break;
      if (remaining >= tok.text.length) {
        sliced.push(tok);
        remaining -= tok.text.length;
      } else {
        sliced.push({
          text: tok.text.slice(0, remaining),
          highlighted: tok.highlighted,
        });
        remaining = 0;
      }
    }
    tokensToRender = sliced;
  }

  // Layout lines using full tokens so layout stays centered and doesn't jump during typewriter!
  const fullLines = layoutTokenLines(
    ctx,
    tokensAll,
    maxTextWidth,
    baseFontSize,
    fontFamily
  );

  // Map visible tokens onto fixed line slots when typewriter is active
  let renderLines: WordToken[][] = fullLines;
  if (motionStyle === 'typewriter-scan') {
    let remainingVisible = tokensToRender.reduce(
      (sum, t) => sum + t.text.length,
      0
    );
    renderLines = fullLines.map((line) => {
      const out: WordToken[] = [];
      for (const tok of line) {
        if (remainingVisible <= 0) break;
        if (remainingVisible >= tok.text.length) {
          out.push(tok);
          remainingVisible -= tok.text.length;
        } else {
          out.push({
            text: tok.text.slice(0, remainingVisible),
            highlighted: tok.highlighted,
          });
          remainingVisible = 0;
        }
      }
      return out;
    });
  }

  const lineHeight = Math.round(baseFontSize * 1.42);
  const blockHeight = fullLines.length * lineHeight;

  // Draw optional Outro card border
  if (slide.kind === 'outro') {
    const cardW = maxTextWidth + width * 0.08;
    const cardH = blockHeight + Math.round(baseFontSize * 3.6);
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = Math.max(2, width / 480);
    ctx.shadowColor = theme.accentSoft;
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Kicker / Scene index label above headline
  const kickerY = -blockHeight / 2 - Math.round(baseFontSize * 0.95);
  ctx.save();
  ctx.font = `600 ${Math.round(baseFontSize * 0.34)}px ${slide.speaker ? fontFamily : monoFamily}`;
  ctx.fillStyle = theme.accentBright;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const kickerLabel =
    slide.kind === 'hook'
      ? 'INTRO HOOK'
      : slide.kind === 'outro'
        ? 'CALL TO ACTION'
        : slide.speaker
          ? `${slide.speaker} · SCENE ${slide.indexLabel}`
          : `SCENE ${slide.indexLabel}`;
  ctx.fillText(kickerLabel, 0, kickerY);

  // Subtle accent bar under kicker
  const barW = Math.round(Math.min(width, height) * 0.08);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(-barW / 2, kickerY + Math.round(baseFontSize * 0.32), barW, 3);
  ctx.restore();

  // Render each line centered with highlighted keywords
  const startY = -blockHeight / 2 + lineHeight / 2;
  fullLines.forEach((fullLine, lineIdx) => {
    const lineTokens = renderLines[lineIdx] || [];
    if (lineTokens.length === 0 && motionStyle === 'typewriter-scan') return;

    // Measure full line width for stable alignment
    ctx.font = `700 ${baseFontSize}px ${fontFamily}`;
    const spaceW = ctx.measureText(' ').width;
    const tokenWidths = fullLine.map((t) => {
      const fs = t.highlighted ? Math.round(baseFontSize * 1.07) : baseFontSize;
      ctx.font = `${t.highlighted ? 700 : 600} ${fs}px ${fontFamily}`;
      return ctx.measureText(t.text).width;
    });
    const totalLineWidth =
      tokenWidths.reduce((a, b) => a + b, 0) +
      Math.max(0, fullLine.length - 1) * spaceW;

    let cursorX = -totalLineWidth / 2;
    const y = startY + lineIdx * lineHeight;

    lineTokens.forEach((tok, tokIdx) => {
      const fs = tok.highlighted ? Math.round(baseFontSize * 1.07) : baseFontSize;
      ctx.font = `${tok.highlighted ? 700 : 600} ${fs}px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const drawW = ctx.measureText(tok.text).width;

      if (tok.highlighted) {
        // Highlight glow + accent underline
        ctx.save();
        ctx.fillStyle = theme.accentSoft;
        ctx.beginPath();
        ctx.roundRect(
          cursorX - 6,
          y - fs * 0.56,
          drawW + 12,
          fs * 1.12,
          8
        );
        ctx.fill();

        ctx.fillStyle = theme.accentBright;
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = motionStyle === 'kinetic-slide' ? 24 : 14;
        ctx.fillText(tok.text, cursorX, y);

        // Crisp underline
        ctx.shadowBlur = 0;
        ctx.fillStyle = theme.accentBright;
        ctx.fillRect(cursorX, y + fs * 0.52, drawW, Math.max(2.5, fs * 0.06));
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = theme.textPrimary;
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 12;
        if (motionStyle === 'kinetic-slide') {
          ctx.shadowColor = theme.accentSoft;
          ctx.shadowBlur = 14;
        }
        ctx.fillText(tok.text, cursorX, y);
        ctx.restore();
      }

      // Cursor right after the final visible character in typewriter mode
      const isLastVisibleLine =
        lineIdx ===
        renderLines.reduce((acc, l, idx) => (l.length > 0 ? idx : acc), 0);
      if (
        showCursor &&
        isLastVisibleLine &&
        tokIdx === lineTokens.length - 1
      ) {
        ctx.save();
        ctx.fillStyle = theme.accentBright;
        ctx.fillRect(cursorX + drawW + 4, y - fs * 0.45, Math.max(3, fs * 0.08), fs * 0.9);
        ctx.restore();
      }

      cursorX += tokenWidths[tokIdx] + spaceW;
    });
  });

  // Render subtitle for Hook or Outro slides
  if ((slide.kind === 'hook' || slide.kind === 'outro') && slide.subtitle?.trim()) {
    const subSize = Math.round(baseFontSize * 0.48);
    const subY = blockHeight / 2 + Math.round(baseFontSize * 0.85);
    ctx.save();
    ctx.font = `500 ${subSize}px ${fontFamily}`;
    ctx.fillStyle = theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slide.subtitle.trim(), 0, subY, maxTextWidth);
    ctx.restore();
  }

  ctx.restore();

  // 4. Custom Logo / Watermark Overlay
  drawWatermark(ctx, width, height, watermark, logoImage, theme);

  // 5. Overall Video Progress Bar at very bottom edge
  if (watermark.showProgressBar && totalDuration > 0) {
    const barH = Math.max(4, Math.round(height * 0.006));
    const overallProgress = Math.max(0, Math.min(1, globalTime / totalDuration));
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, height - barH, width, barH);
    ctx.fillStyle = theme.accentBright;
    ctx.fillRect(0, height - barH, width * overallProgress, barH);
    ctx.restore();
  }
}
