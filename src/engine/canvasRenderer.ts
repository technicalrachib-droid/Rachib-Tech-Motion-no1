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

function springOut(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  if (x === 0 || x === 1) return x;
  return (
    Math.pow(2, -9 * x) * Math.sin(((x * 10 - 0.75) * (2 * Math.PI)) / 3) + 1
  );
}

function seededValue(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function tokenizeHighlightedText(
  rawText: string,
  keywords: string[]
): WordToken[] {
  const normalizedKeywords = keywords
    .map((k) => k.toLowerCase().trim())
    .filter(Boolean);

  const tokens: WordToken[] = [];
  const regex = /(\*[^*]+\*|\[[^\]]+\]|\S+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    const rawToken = match[1];
    const isStar =
      rawToken.startsWith('*') && rawToken.endsWith('*') && rawToken.length > 2;
    const isBracket =
      rawToken.startsWith('[') && rawToken.endsWith(']') && rawToken.length > 2;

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
      token.highlighted ? Math.round(baseFontSize * 1.06) : baseFontSize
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
  motionStyle: MotionStyle,
  theme: ColorThemePalette,
  frequencyData: Uint8Array | null
): void {
  if (motionStyle === 'chalkboard-sketch') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0F1B18');
    grad.addColorStop(1, '#091210');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle chalkboard dust speckles
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 90; i++) {
      const sx = seededValue(i * 7 + 1) * width;
      const sy = seededValue(i * 7 + 2) * height;
      const r = 1 + seededValue(i * 7 + 3) * 2.5;
      ctx.fillRect(sx, sy, r, r);
    }
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Ambient central radial glow
  const pulse = 0.88 + Math.sin(time * 1.2) * 0.12;
  const rad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    width * 0.04,
    width * 0.5,
    height * 0.48,
    Math.max(width, height) * 0.65 * pulse
  );
  rad.addColorStop(0, theme.accentSoft);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);

  if (mode === 'cyber-grid') {
    ctx.save();
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = Math.max(1, width / 960);

    const horizonY = height * 0.48;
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

    ctx.globalAlpha = 0.22;
    const cellSize = Math.round(Math.min(width, height) / 10);
    const offset = (time * 16) % cellSize;
    for (let x = offset; x < width; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, horizonY);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mode === 'starfield') {
    ctx.save();
    const count = 52;
    const points: Array<{ x: number; y: number; r: number; a: number }> = [];
    for (let i = 0; i < count; i++) {
      const baseX = seededValue(i * 3 + 1);
      const baseY = seededValue(i * 3 + 2);
      const speed = 0.016 + seededValue(i * 3 + 3) * 0.032;
      const x = ((baseX + time * speed * 0.45) % 1) * width;
      const y = (((baseY - time * speed) % 1) + 1) % 1 * height;
      const r = (1.2 + seededValue(i + 99) * 2.5) * (width / 1080);
      const a = 0.25 + seededValue(i + 55) * 0.6;
      points.push({ x, y, r, a });

      ctx.fillStyle = i % 4 === 0 ? theme.accentBright : theme.textPrimary;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1;
    const linkDist = Math.min(width, height) * 0.15;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          ctx.globalAlpha = (1 - dist / linkDist) * 0.16;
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
    const barAreaW = width * 0.84;
    const startX = (width - barAreaW) / 2;
    const step = barAreaW / barCount;
    const barW = step * 0.54;
    const baseY = height * 0.88;
    const maxBarH = height * 0.18;

    for (let i = 0; i < barCount; i++) {
      let energy = 0;
      if (frequencyData && frequencyData.length > 0) {
        const bin = Math.floor((i / barCount) * (frequencyData.length * 0.75));
        energy = frequencyData[bin] / 255;
      }
      const synthWave =
        0.22 +
        0.26 * Math.abs(Math.sin(time * 3.4 + i * 0.42)) +
        0.14 * Math.abs(Math.cos(time * 2.1 - i * 0.25));
      const amp = Math.max(energy, synthWave * 0.65);
      const barH = Math.max(6, amp * maxBarH);

      const x = startX + i * step;
      const y = baseY - barH / 2;

      ctx.fillStyle = i % 3 === 0 ? theme.accentBright : theme.accent;
      ctx.globalAlpha = 0.22 + amp * 0.38;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, barW / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft edge vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.32,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.8
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.56)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draws procedural animated infographics / diagrams inside a target rectangle
 * so every scene feels like a custom-animated motion graphics video.
 */
function drawVisualGraphic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  slide: RenderSlide,
  slideElapsed: number,
  globalTime: number,
  theme: ColorThemePalette,
  motionStyle: MotionStyle
): void {
  const enter = springOut(Math.min(1, slideElapsed / 0.75));
  const isChalk = motionStyle === 'chalkboard-sketch';
  const cx = x + w / 2;
  const cy = y + h / 2;
  const minDim = Math.min(w, h);
  const fontFamily = `'Hind Siliguri', 'Outfit', sans-serif`;
  const monoFamily = `'JetBrains Mono', monospace`;

  ctx.save();

  if (slide.visualLayout === 'stat-card') {
    const ringR = minDim * 0.32;
    const targetPct = 0.76 + ((slide.sceneNumber * 7) % 19) * 0.01;
    const sweep = Math.PI * 2 * targetPct * easeOutCubic(Math.min(1, slideElapsed / 0.9));

    // Track ring
    ctx.strokeStyle = isChalk ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = Math.max(8, minDim * 0.055);
    ctx.beginPath();
    ctx.arc(cx, cy - minDim * 0.04, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Animated progress arc
    ctx.strokeStyle = isChalk ? '#FDE68A' : theme.accentBright;
    ctx.lineCap = 'round';
    ctx.shadowColor = isChalk ? 'transparent' : theme.accent;
    ctx.shadowBlur = isChalk ? 0 : 18;
    ctx.beginPath();
    ctx.arc(cx, cy - minDim * 0.04, ringR, -Math.PI / 2, -Math.PI / 2 + sweep);
    ctx.stroke();

    // Center stat label
    ctx.shadowBlur = 0;
    const labelText =
      slide.statBadge || `${Math.round(targetPct * 100 * enter)}%`;
    ctx.fillStyle = isChalk ? '#FEFCE8' : theme.textPrimary;
    ctx.font = `700 ${Math.round(minDim * 0.16)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, cx, cy - minDim * 0.04, ringR * 1.65);

    // Mini animated growth sparkline below ring
    ctx.font = `500 ${Math.round(minDim * 0.07)}px ${monoFamily}`;
    ctx.fillStyle = theme.accentBright;
    ctx.fillText(
      `KEY METRIC · #${String(Math.max(1, slide.sceneNumber)).padStart(2, '0')}`,
      cx,
      cy + ringR + minDim * 0.12
    );
  } else if (slide.visualLayout === 'chart-bars') {
    const barCount = 5;
    const areaW = w * 0.78;
    const areaH = h * 0.56;
    const startX = x + (w - areaW) / 2;
    const baseY = y + h * 0.76;
    const step = areaW / barCount;
    const barW = step * 0.56;

    // Baseline axis
    ctx.strokeStyle = isChalk ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX - 10, baseY);
    ctx.lineTo(startX + areaW + 10, baseY);
    ctx.stroke();

    const heights = [0.32, 0.48, 0.62, 0.78, 0.96];
    heights.forEach((ratio, idx) => {
      const stagger = Math.max(0, Math.min(1, (slideElapsed - idx * 0.08) / 0.55));
      const grow = springOut(stagger);
      const bh = Math.max(6, areaH * ratio * grow);
      const bx = startX + idx * step + (step - barW) / 2;
      const by = baseY - bh;

      const isTop = idx === barCount - 1;
      ctx.fillStyle = isTop
        ? isChalk
          ? '#FDE68A'
          : theme.accentBright
        : isChalk
          ? 'rgba(255,255,255,0.28)'
          : theme.accentSoft;
      ctx.strokeStyle = isTop ? theme.accentBright : theme.accent;
      ctx.lineWidth = isChalk ? 2 : 1.5;

      ctx.beginPath();
      ctx.roundRect(bx, by, barW, bh, 6);
      ctx.fill();
      if (!isTop || isChalk) ctx.stroke();
    });

    if (slide.statBadge) {
      ctx.fillStyle = theme.accentBright;
      ctx.font = `700 ${Math.round(minDim * 0.11)}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.fillText(slide.statBadge, cx, y + h * 0.16);
    }
  } else if (slide.visualLayout === 'step-flow') {
    const steps = 3;
    const nodeR = minDim * 0.1;
    const spanW = w * 0.66;
    const leftX = cx - spanW / 2;
    const lineY = cy - minDim * 0.06;
    const activeIdx = Math.max(0, Math.min(2, (slide.sceneNumber - 1) % 3));

    // Connecting line
    const lineProg = easeOutCubic(Math.min(1, slideElapsed / 0.65));
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftX, lineY);
    ctx.lineTo(leftX + spanW, lineY);
    ctx.stroke();

    ctx.strokeStyle = isChalk ? '#FDE68A' : theme.accentBright;
    ctx.beginPath();
    ctx.moveTo(leftX, lineY);
    ctx.lineTo(leftX + spanW * lineProg, lineY);
    ctx.stroke();

    for (let i = 0; i < steps; i++) {
      const nx = leftX + (i / (steps - 1)) * spanW;
      const isCurrent = i === activeIdx;
      const nodeScale = springOut(Math.max(0, Math.min(1, (slideElapsed - i * 0.1) / 0.5)));

      ctx.save();
      ctx.translate(nx, lineY);
      ctx.scale(nodeScale, nodeScale);

      ctx.fillStyle = isCurrent
        ? isChalk
          ? '#FDE68A'
          : theme.accentBright
        : '#0F172A';
      ctx.strokeStyle = isCurrent ? theme.accentBright : theme.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, nodeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isCurrent ? '#080C14' : theme.textPrimary;
      ctx.font = `700 ${Math.round(nodeR * 0.82)}px ${monoFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${i + 1}`, 0, 1);
      ctx.restore();
    }

    ctx.fillStyle = theme.textMuted;
    ctx.font = `500 ${Math.round(minDim * 0.072)}px ${monoFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `WORKFLOW STAGE 0${activeIdx + 1}`,
      cx,
      lineY + nodeR + minDim * 0.16
    );
  } else if (slide.visualLayout === 'diagram-nodes') {
    const orbitR = minDim * 0.28;
    const hubR = minDim * 0.11;
    const nodes = 5;

    // Orbit ring
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < nodes; i++) {
      const angle = (i / nodes) * Math.PI * 2 + globalTime * 0.35;
      const nx = cx + Math.cos(angle) * orbitR;
      const ny = cy + Math.sin(angle) * orbitR;

      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = i % 2 === 0 ? theme.accentBright : theme.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(nx, ny, minDim * 0.055 * enter, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pulsing central core
    const pulse = 1 + Math.sin(globalTime * 4) * 0.07;
    ctx.fillStyle = isChalk ? '#FDE68A' : theme.accentBright;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = isChalk ? 0 : 22;
    ctx.beginPath();
    ctx.arc(cx, cy, hubR * enter * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // kinetic-quote / editorial emblem
    const boxW = w * 0.65 * enter;
    const boxH = h * 0.46 * enter;
    ctx.strokeStyle = isChalk ? '#FDE68A' : theme.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 16);
    ctx.stroke();

    ctx.fillStyle = theme.accentBright;
    ctx.font = `700 ${Math.round(minDim * 0.24)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('“ ”', cx, cy);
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

  const margin = Math.round(Math.min(width, height) * 0.04);
  const fontSize = Math.round(Math.min(width, height) * 0.025);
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
    motionStyle,
    theme,
    frequencyData
  );

  if (!slide) return;

  const slideDuration = Math.max(0.5, slide.duration);
  const progress = Math.max(0, Math.min(1, slideElapsed / slideDuration));
  const enterT = Math.min(1, slideElapsed / 0.55);
  const springT = springOut(enterT);
  const exitRemaining = slideDuration - slideElapsed;
  const exitAlpha =
    exitRemaining < 0.25 ? Math.max(0, exitRemaining / 0.25) : 1;
  const alpha = easeOutCubic(Math.min(1, slideElapsed / 0.32)) * exitAlpha;

  const isPortrait = height > width;
  const isSquare = Math.abs(width - height) < 10;
  const isLandscape = !isPortrait && !isSquare;
  const fontFamily = `'Hind Siliguri', 'Outfit', sans-serif`;
  const monoFamily = `'JetBrains Mono', monospace`;

  const useSplitGraphic =
    slide.kind === 'scene' &&
    (motionStyle === 'bento-motion' ||
      motionStyle === 'editorial-split' ||
      motionStyle === 'neo-brutalist' ||
      motionStyle === 'chalkboard-sketch');

  const pad = Math.round(Math.min(width, height) * 0.065);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Compute Text Zone & Visual Graphic Zone
  let textBoxX = pad;
  let textBoxY = pad;
  let textBoxW = width - pad * 2;
  let textBoxH = height - pad * 2;
  let textAlignCenter = true;

  let graphicBox: { x: number; y: number; w: number; h: number } | null = null;

  if (useSplitGraphic) {
    if (isLandscape) {
      // Two-column Pro Bento / Split layout
      const gap = Math.round(width * 0.03);
      const leftW = Math.round((width - pad * 2 - gap) * 0.56);
      const rightW = width - pad * 2 - gap - leftW;
      textBoxX = pad;
      textBoxY = pad + Math.round(height * 0.08);
      textBoxW = leftW;
      textBoxH = height - pad * 2 - Math.round(height * 0.14);
      textAlignCenter = false;

      graphicBox = {
        x: pad + leftW + gap,
        y: textBoxY,
        w: rightW,
        h: textBoxH,
      };
    } else {
      // Stacked Top Graphic + Bottom Typography for 9:16 Reels / 1:1 Square
      const gap = Math.round(height * 0.03);
      const topH = Math.round((height - pad * 2 - gap) * 0.36);
      const bottomH = height - pad * 2 - gap - topH;

      graphicBox = {
        x: pad,
        y: pad + Math.round(height * 0.06),
        w: width - pad * 2,
        h: topH - Math.round(height * 0.04),
      };
      textBoxX = pad;
      textBoxY = graphicBox.y + graphicBox.h + gap;
      textBoxW = width - pad * 2;
      textBoxH = bottomH - Math.round(height * 0.04);
      textAlignCenter = true;
    }
  }

  // Style-specific Card Containers (Bento, Neo-Brutalist, Chalkboard)
  if (useSplitGraphic) {
    const slideOffset = (1 - springT) * (isLandscape ? 34 : 24);

    if (motionStyle === 'bento-motion') {
      // Text Bento Card
      ctx.save();
      ctx.translate(0, slideOffset);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(textBoxX, textBoxY, textBoxW, textBoxH, 22);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Graphic Bento Card
      if (graphicBox) {
        ctx.save();
        ctx.translate(0, -slideOffset * 0.8);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
        ctx.strokeStyle = theme.accentSoft;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(
          graphicBox.x,
          graphicBox.y,
          graphicBox.w,
          graphicBox.h,
          22
        );
        ctx.fill();
        ctx.stroke();
        drawVisualGraphic(
          ctx,
          graphicBox.x,
          graphicBox.y,
          graphicBox.w,
          graphicBox.h,
          slide,
          slideElapsed,
          globalTime,
          theme,
          motionStyle
        );
        ctx.restore();
      }
    } else if (motionStyle === 'neo-brutalist') {
      const shadowOffset = Math.max(8, Math.round(width * 0.008));
      // Text Neo-Brutalist Card
      ctx.save();
      ctx.translate(slideOffset * 0.6, 0);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(
        textBoxX + shadowOffset,
        textBoxY + shadowOffset,
        textBoxW,
        textBoxH
      );
      ctx.fillStyle = '#0B1120';
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 3;
      ctx.fillRect(textBoxX, textBoxY, textBoxW, textBoxH);
      ctx.strokeRect(textBoxX, textBoxY, textBoxW, textBoxH);
      ctx.restore();

      if (graphicBox) {
        ctx.save();
        ctx.translate(-slideOffset * 0.6, 0);
        ctx.fillStyle = theme.accentBright;
        ctx.fillRect(
          graphicBox.x + shadowOffset,
          graphicBox.y + shadowOffset,
          graphicBox.w,
          graphicBox.h
        );
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.fillRect(graphicBox.x, graphicBox.y, graphicBox.w, graphicBox.h);
        ctx.strokeRect(graphicBox.x, graphicBox.y, graphicBox.w, graphicBox.h);
        drawVisualGraphic(
          ctx,
          graphicBox.x,
          graphicBox.y,
          graphicBox.w,
          graphicBox.h,
          slide,
          slideElapsed,
          globalTime,
          theme,
          motionStyle
        );
        ctx.restore();
      }
    } else if (motionStyle === 'chalkboard-sketch') {
      // Hand-drawn chalk frame
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.roundRect(textBoxX, textBoxY, textBoxW, textBoxH, 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      if (graphicBox) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.roundRect(
          graphicBox.x,
          graphicBox.y,
          graphicBox.w,
          graphicBox.h,
          16
        );
        ctx.stroke();
        ctx.setLineDash([]);
        drawVisualGraphic(
          ctx,
          graphicBox.x,
          graphicBox.y,
          graphicBox.w,
          graphicBox.h,
          slide,
          slideElapsed,
          globalTime,
          theme,
          motionStyle
        );
        ctx.restore();
      }
    } else if (motionStyle === 'editorial-split' && graphicBox) {
      // Clean open split divider + animated visual diagram
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      if (isLandscape) {
        ctx.beginPath();
        ctx.moveTo(graphicBox.x - width * 0.015, textBoxY + 20);
        ctx.lineTo(graphicBox.x - width * 0.015, textBoxY + textBoxH - 20);
        ctx.stroke();
      }
      drawVisualGraphic(
        ctx,
        graphicBox.x,
        graphicBox.y,
        graphicBox.w,
        graphicBox.h,
        slide,
        slideElapsed,
        globalTime,
        theme,
        motionStyle
      );
      ctx.restore();
    }
  } else {
    // Full-canvas ambient motion accents for Hook/Outro or tech-zoom/typewriter
    if (motionStyle === 'typewriter-scan') {
      const scanY = ((progress * 1.4) % 1) * height;
      const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
      scanGrad.addColorStop(0, 'rgba(0,0,0,0)');
      scanGrad.addColorStop(0.5, theme.accentSoft);
      scanGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 24, width, 48);

      ctx.strokeStyle = theme.accentBright;
      ctx.globalAlpha = 0.45 * alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(width, scanY);
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }

    if (slide.kind === 'hook' || slide.kind === 'outro') {
      // Subtle animated pulse ring behind Hook / Outro
      const ringProgress = (progress * 1.2) % 1;
      const radius =
        Math.min(width, height) * (0.16 + easeOutCubic(ringProgress) * 0.3);
      ctx.save();
      ctx.strokeStyle = theme.accentBright;
      ctx.globalAlpha = (1 - ringProgress) * 0.24 * alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Typography layout inside textBox
  const innerPad = useSplitGraphic ? Math.round(Math.min(textBoxW, textBoxH) * 0.08) : 0;
  const maxTextWidth = textBoxW - innerPad * 2;
  const cleanTitle = slide.title.replace(/[*[\]]/g, '');
  const charLen = cleanTitle.length;

  let baseFontSize = isPortrait
    ? width * (useSplitGraphic ? 0.056 : 0.066)
    : isSquare
      ? width * (useSplitGraphic ? 0.044 : 0.054)
      : width * (useSplitGraphic ? 0.036 : 0.048);

  if (slide.kind === 'hook') {
    baseFontSize *= 1.1;
  } else if (charLen > 75) {
    baseFontSize *= 0.8;
  } else if (charLen > 45) {
    baseFontSize *= 0.9;
  }
  baseFontSize = Math.round(baseFontSize);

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

  const fullLines = layoutTokenLines(
    ctx,
    tokensAll,
    maxTextWidth,
    baseFontSize,
    fontFamily
  );

  let renderLines = fullLines;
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

  const boxCenterX = textBoxX + textBoxW / 2;
  const boxCenterY = textBoxY + textBoxH / 2;

  ctx.save();
  if (motionStyle === 'tech-zoom') {
    const zoomScale = 0.95 + progress * 0.08;
    ctx.translate(boxCenterX, boxCenterY);
    ctx.scale(zoomScale, zoomScale);
    ctx.translate(-boxCenterX, -boxCenterY);
  }

  // Kicker label
  const kickerY = boxCenterY - blockHeight / 2 - Math.round(baseFontSize * 0.92);
  const kickerX = textAlignCenter ? boxCenterX : textBoxX + innerPad;
  ctx.save();
  ctx.font = `600 ${Math.round(baseFontSize * 0.36)}px ${
    slide.speaker ? fontFamily : monoFamily
  }`;
  ctx.fillStyle =
    motionStyle === 'chalkboard-sketch' ? '#FDE68A' : theme.accentBright;
  ctx.textAlign = textAlignCenter ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  const kickerLabel =
    slide.kind === 'hook'
      ? 'INTRO HOOK'
      : slide.kind === 'outro'
        ? 'CALL TO ACTION'
        : slide.speaker
          ? `${slide.speaker} · SCENE ${slide.indexLabel}`
          : `SCENE ${slide.indexLabel}`;
  ctx.fillText(kickerLabel, kickerX, kickerY);

  const barW = Math.round(Math.min(width, height) * 0.07);
  ctx.fillStyle =
    motionStyle === 'chalkboard-sketch' ? '#FDE68A' : theme.accent;
  ctx.fillRect(
    textAlignCenter ? kickerX - barW / 2 : kickerX,
    kickerY + Math.round(baseFontSize * 0.32),
    barW,
    3
  );
  ctx.restore();

  // Render lines
  const startY = boxCenterY - blockHeight / 2 + lineHeight / 2;
  fullLines.forEach((fullLine, lineIdx) => {
    const lineTokens = renderLines[lineIdx] || [];
    if (lineTokens.length === 0 && motionStyle === 'typewriter-scan') return;

    ctx.font = `700 ${baseFontSize}px ${fontFamily}`;
    const spaceW = ctx.measureText(' ').width;
    const tokenWidths = fullLine.map((t) => {
      const fs = t.highlighted ? Math.round(baseFontSize * 1.06) : baseFontSize;
      ctx.font = `${t.highlighted ? 700 : 600} ${fs}px ${fontFamily}`;
      return ctx.measureText(t.text).width;
    });
    const totalLineWidth =
      tokenWidths.reduce((a, b) => a + b, 0) +
      Math.max(0, fullLine.length - 1) * spaceW;

    let cursorX = textAlignCenter
      ? boxCenterX - totalLineWidth / 2
      : textBoxX + innerPad;
    const y = startY + lineIdx * lineHeight;

    // Subtle per-line stagger entrance
    const lineEnter = easeOutCubic(
      Math.max(0, Math.min(1, (slideElapsed - lineIdx * 0.06) / 0.38))
    );
    const lineYOffset = (1 - lineEnter) * 14;

    lineTokens.forEach((tok, tokIdx) => {
      const fs = tok.highlighted ? Math.round(baseFontSize * 1.06) : baseFontSize;
      ctx.font = `${tok.highlighted ? 700 : 600} ${fs}px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const drawW = ctx.measureText(tok.text).width;
      const drawY = y + lineYOffset;

      if (tok.highlighted) {
        ctx.save();
        ctx.globalAlpha = alpha * lineEnter;
        if (motionStyle !== 'chalkboard-sketch') {
          ctx.fillStyle = theme.accentSoft;
          ctx.beginPath();
          ctx.roundRect(
            cursorX - 6,
            drawY - fs * 0.56,
            drawW + 12,
            fs * 1.12,
            8
          );
          ctx.fill();
        }

        ctx.fillStyle =
          motionStyle === 'chalkboard-sketch' ? '#FDE68A' : theme.accentBright;
        ctx.fillText(tok.text, cursorX, drawY);

        // Underline highlight
        ctx.fillRect(cursorX, drawY + fs * 0.52, drawW, Math.max(2.5, fs * 0.06));
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha * lineEnter;
        ctx.fillStyle =
          motionStyle === 'chalkboard-sketch' ? '#F8FAFC' : theme.textPrimary;
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 10;
        ctx.fillText(tok.text, cursorX, drawY);
        ctx.restore();
      }

      const isLastVisibleLine =
        lineIdx ===
        renderLines.reduce((acc, l, idx) => (l.length > 0 ? idx : acc), 0);
      if (showCursor && isLastVisibleLine && tokIdx === lineTokens.length - 1) {
        ctx.save();
        ctx.fillStyle = theme.accentBright;
        ctx.fillRect(
          cursorX + drawW + 4,
          drawY - fs * 0.45,
          Math.max(3, fs * 0.08),
          fs * 0.9
        );
        ctx.restore();
      }

      cursorX += tokenWidths[tokIdx] + spaceW;
    });
  });

  // Subtitle for Hook or Outro slides
  if ((slide.kind === 'hook' || slide.kind === 'outro') && slide.subtitle?.trim()) {
    const subSize = Math.round(baseFontSize * 0.48);
    const subY = boxCenterY + blockHeight / 2 + Math.round(baseFontSize * 0.85);
    ctx.save();
    ctx.font = `500 ${subSize}px ${fontFamily}`;
    ctx.fillStyle = theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slide.subtitle.trim(), boxCenterX, subY, maxTextWidth);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();

  // 4. Watermark
  drawWatermark(ctx, width, height, watermark, logoImage, theme);

  // 5. Overall Video Progress Bar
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
