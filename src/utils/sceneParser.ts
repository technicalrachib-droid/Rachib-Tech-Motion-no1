import {
  AmbientPreset,
  BackgroundMode,
  ColorThemeId,
  HookOutroConfig,
  MotionStyle,
  RenderSlide,
  SceneItem,
} from '../types/studio';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her',
  'was', 'one', 'our', 'out', 'with', 'that', 'this', 'from', 'they', 'have',
  'এবং', 'কিন্তু', 'তবে', 'যদি', 'জন্য', 'থেকে', 'করে', 'হয়', 'হবে', 'একটি',
  'আপনি', 'আমার', 'আমাদের', 'তাদের', 'এই', 'সেই', 'যখন', 'তখন', 'কিছু', 'আর',
  'ও', 'বা', 'না', 'হয়ে', 'আছে', 'ছিল', 'যায়', 'করা', 'নতুন', 'সব', 'মাত্র',
]);

export function countWords(text: string): number {
  const cleaned = text.replace(/[*[\]]/g, '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/**
 * Unlimited automatic scene duration (seconds) calibrated to word count,
 * character length, punctuation pauses, and voiceover speed.
 * No maximum time limit — supports short reels and multi-hour scripts alike.
 */
export function calculateSmartDuration(text: string, speechRate = 1.0): number {
  const clean = text.replace(/[*[\]]/g, '').trim();
  const words = countWords(clean);
  if (words === 0) return 2.2;

  const chars = clean.replace(/\s+/g, '').length;
  const pauseCount = (clean.match(/[।.,!?—–-]/g) || []).length;

  // Natural speaking & reading pace: ~2.3 words/sec + dwell buffer + punctuation pauses
  const rawSeconds = 1.2 + words * 0.42 + chars * 0.016 + pauseCount * 0.25;
  const rateAdjusted = rawSeconds / Math.max(0.75, Math.min(1.25, speechRate));
  return Number(Math.max(2.0, rateAdjusted).toFixed(1));
}

export function extractKeywordsFromText(text: string): string[] {
  const explicit: string[] = [];
  const starRegex = /\*([^*]+)\*/g;
  const bracketRegex = /\[([^\]]+)\]/g;

  let match: RegExpExecArray | null;
  while ((match = starRegex.exec(text)) !== null) {
    explicit.push(match[1].trim());
  }
  while ((match = bracketRegex.exec(text)) !== null) {
    explicit.push(match[1].trim());
  }
  if (explicit.length > 0) {
    return Array.from(new Set(explicit));
  }

  const words = text
    .replace(/[।.,!?'"():;—-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));

  if (words.length === 0) return [];
  const sorted = [...words].sort((a, b) => b.length - a.length);
  return sorted.slice(0, 1);
}

export function stripHighlightMarkers(text: string): string {
  return text.replace(/\*([^*]+)\*/g, '$1').replace(/\[([^\]]+)\]/g, '$1').trim();
}

function splitLongSentence(sentence: string, maxWords = 16, maxChars = 96): string[] {
  const trimmed = sentence.trim();
  if (!trimmed) return [];

  const words = trimmed.split(/\s+/);
  if (words.length <= maxWords && trimmed.length <= maxChars) {
    return [trimmed];
  }

  const clauseParts = trimmed
    .split(/(?<=[,;—–-])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (clauseParts.length > 1) {
    const merged: string[] = [];
    let buffer = '';
    for (const part of clauseParts) {
      const candidate = buffer ? `${buffer} ${part}` : part;
      if (
        candidate.split(/\s+/).length <= maxWords &&
        candidate.length <= maxChars
      ) {
        buffer = candidate;
      } else {
        if (buffer) merged.push(buffer);
        buffer = part;
      }
    }
    if (buffer) merged.push(buffer);

    const finalChunks: string[] = [];
    for (const chunk of merged) {
      if (chunk.split(/\s+/).length > maxWords || chunk.length > maxChars) {
        finalChunks.push(...splitByWordCount(chunk, maxWords));
      } else {
        finalChunks.push(chunk);
      }
    }
    return finalChunks;
  }

  return splitByWordCount(trimmed, maxWords);
}

function splitByWordCount(text: string, maxWords: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return [text];

  const chunks: string[] = [];
  const numChunks = Math.ceil(words.length / maxWords);
  const idealSize = Math.ceil(words.length / numChunks);

  for (let i = 0; i < words.length; i += idealSize) {
    chunks.push(words.slice(i, i + idealSize).join(' '));
  }
  return chunks;
}

/**
 * Parses dialogue speaker prefixes like "রাকিব: ..." or "Host: ..."
 * while ignoring generic "Scene 1:" markers.
 */
function parseLineSpeaker(line: string): { speaker?: string; body: string } {
  const match = line.match(/^([^\n:]{1,26}):\s+(.+)$/);
  if (!match) return { body: line };

  const prefix = match[1].trim();
  const body = match[2].trim();

  // If prefix is just "Scene 1" or "সিন ১", strip label without showing speaker tag
  if (/^(scene|সিন|দৃশ্য)\s*\d*$/i.test(prefix)) {
    return { body };
  }
  return { speaker: prefix, body };
}

/**
 * Detects whether short input is a topic/prompt vs. a full script/dialogue,
 * and builds an expanded multi-scene narrative when given a brief prompt.
 */
function expandBriefPromptToScript(promptText: string): {
  expandedScript: string;
  hookTitle: string;
  hookSubtitle: string;
  outroTitle: string;
  outroSubtitle: string;
} {
  const cleanTopic = promptText
    .replace(/^(prompt|টপিক|বিষয়)\s*[:：-]\s*/i, '')
    .replace(/[।.!?]+$/, '')
    .trim();

  const isBangla = /[\u0980-\u09FF]/.test(cleanTopic);

  if (isBangla) {
    const expanded = [
      `আজকের আলোচনার বিষয়: *${cleanTopic}*।`,
      `শুরুতে অনেকেই ভাবেন এটি *কঠিন*, কিন্তু সঠিক পরিকল্পনায় সবই সম্ভব।`,
      `প্রতিদিন ছোট ছোট *পদক্ষেপ* আপনাকে বড় লক্ষ্যের দিকে এগিয়ে নেবে।`,
      `সবচেয়ে জরুরি বিষয় হলো *ধারাবাহিকতা* এবং নিজের কাজের ওপর বিশ্বাস রাখা।`,
      `সময়ের সঠিক *ব্যবহার* করলে যেকোনো সাধারণ মানুষই অসাধারণ সাফল্য অর্জন করতে পারে।`,
      `তাই আর অপেক্ষা নয়, আজ থেকেই *${cleanTopic}* নিয়ে কাজ শুরু করুন।`,
    ].join('\n');

    return {
      expandedScript: expanded,
      hookTitle: `*${cleanTopic}*`,
      hookSubtitle: 'গুরুত্বপূর্ণ দিক ও বাস্তবসম্মত সমাধান',
      outroTitle: 'ভিডিওটি ভালো লাগলে *শেয়ার* করুন',
      outroSubtitle: 'নতুন ভিডিও পেতে Rachib Tech Motion ফলো করুন',
    };
  }

  const expanded = [
    `Today we explore *${cleanTopic}* and why it truly matters right now.`,
    `Most people wait for the *perfect* moment, instead of starting with what they have.`,
    `When you stay *consistent* every single day, small efforts compound into massive results.`,
    `Focus on solving real *problems* and mastering one core skill at a time.`,
    `Take action today and turn *${cleanTopic}* into your strongest advantage.`,
  ].join('\n');

  return {
    expandedScript: expanded,
    hookTitle: `*${cleanTopic}*`,
    hookSubtitle: 'Everything you need to know in one clear flow',
    outroTitle: 'Save & *Subscribe* for More',
    outroSubtitle: 'Created with Rachib Tech Motion',
  };
}

/**
 * Context-aware mood & visual matcher: analyzes the prompt/dialogue/script
 * and picks the best matching theme, motion style, background mode, and ambient sound.
 */
export function detectBestVisualSettings(text: string): {
  colorTheme: ColorThemeId;
  motionStyle: MotionStyle;
  backgroundMode: BackgroundMode;
  ambientPreset: AmbientPreset;
} {
  const lower = text.toLowerCase();

  const motivationalScore = (
    lower.match(
      /(স্বপ্ন|সফল|সাফল্য|পরিশ্রম|হাল|সাহস|বিশ্বাস|লক্ষ্য|জীবন|motivat|success|dream|goal|hustle|never give up|focus)/g
    ) || []
  ).length;

  const techScore = (
    lower.match(
      /(এআই|প্রযুক্তি|টেক|অটোমেশন|কোড|সফটওয়্যার|ডিজিটাল|ল্যাপটপ|ভবিষ্যৎ|ai|tech|code|software|cyber|digital|automation|future)/g
    ) || []
  ).length;

  const factsScore = (
    lower.match(
      /(বিজ্ঞান|মস্তিষ্ক|তথ্য|ফ্যাক্ট|গবেষণা|মহাকাশ|পৃথিবী|বিস্ময়|science|brain|fact|data|research|space|earth|stats)/g
    ) || []
  ).length;

  const storyScore = (
    lower.match(
      /(গল্প|কাহিনি|অভিজ্ঞতা|একদিন|রাত|কষ্ট|বন্ধু|যাত্রা|story|journey|night|memory|feel|life|dialogue)/g
    ) || []
  ).length;

  if (motivationalScore >= techScore && motivationalScore >= factsScore && motivationalScore >= storyScore && motivationalScore > 0) {
    return {
      colorTheme: 'motivational-gold',
      motionStyle: 'focus-pulse',
      backgroundMode: 'starfield',
      ambientPreset: 'motivational-pulse',
    };
  }

  if (factsScore > techScore && factsScore >= storyScore && factsScore > 0) {
    return {
      colorTheme: 'emerald-tech',
      motionStyle: 'typewriter-scan',
      backgroundMode: 'audio-waveform',
      ambientPreset: 'dark-tech',
    };
  }

  if (storyScore > techScore && storyScore > 0) {
    return {
      colorTheme: 'shadow-purple',
      motionStyle: 'kinetic-slide',
      backgroundMode: 'starfield',
      ambientPreset: 'minimal-pad',
    };
  }

  return {
    colorTheme: 'cyber-blue',
    motionStyle: 'tech-zoom',
    backgroundMode: 'cyber-grid',
    ambientPreset: 'dark-tech',
  };
}

/**
 * Auto Scene Generator (Unlimited Length):
 * Accepts a prompt, dialogue script, or multi-scene narration.
 * - If given a short 1-sentence prompt (< 16 words and single line), offers smart prompt expansion.
 * - Otherwise parses all dialogues/sentences cleanly into unlimited timed scenes.
 */
export function parseScriptToScenes(
  scriptText: string,
  speechRate = 1.0,
  options?: { expandShortPrompt?: boolean }
): SceneItem[] {
  const normalized = scriptText
    .replace(/\r\n/g, '\n')
    .replace(/\n+/g, '\n')
    .trim();

  if (!normalized) return [];

  let textToParse = normalized;
  if (options?.expandShortPrompt) {
    const lineCount = normalized.split('\n').filter(Boolean).length;
    const totalWords = countWords(normalized);
    if (lineCount === 1 && totalWords <= 16 && !normalized.includes(':')) {
      textToParse = expandBriefPromptToScript(normalized).expandedScript;
    }
  }

  const rawLines = textToParse.split('\n');
  const extractedEntries: Array<{ speaker?: string; text: string }> = [];

  for (const line of rawLines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;

    const { speaker, body } = parseLineSpeaker(cleanLine);
    const parts = body.split(/(?<=[।.!?])\s+/);

    for (const part of parts) {
      const p = part.trim();
      if (p) {
        const chunks = splitLongSentence(p);
        chunks.forEach((chunk) => {
          extractedEntries.push({ speaker, text: chunk });
        });
      }
    }
  }

  return extractedEntries.map((entry, idx) => ({
    id: `scene-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    text: entry.text,
    speaker: entry.speaker,
    duration: calculateSmartDuration(entry.text, speechRate),
    keywords: extractKeywordsFromText(entry.text),
  }));
}

export function buildAutoHookOutroFromPrompt(
  promptText: string,
  current: HookOutroConfig
): HookOutroConfig {
  const normalized = promptText.trim();
  const lineCount = normalized.split('\n').filter(Boolean).length;
  const totalWords = countWords(normalized);
  if (lineCount === 1 && totalWords <= 16 && !normalized.includes(':')) {
    const expanded = expandBriefPromptToScript(normalized);
    return {
      ...current,
      hookTitle: expanded.hookTitle,
      hookSubtitle: expanded.hookSubtitle,
      outroTitle: expanded.outroTitle,
      outroSubtitle: expanded.outroSubtitle,
    };
  }
  return current;
}

/**
 * Builds the ordered RenderSlide timeline with automatic unlimited durations
 * for Hook, Body Scenes, and Outro.
 */
export function buildTimelineSlides(
  scenes: SceneItem[],
  hookOutro: HookOutroConfig,
  speechRate = 1.0
): RenderSlide[] {
  const slides: RenderSlide[] = [];
  let cursor = 0;

  if (hookOutro.enableHook && hookOutro.hookTitle.trim()) {
    const combinedHook = `${hookOutro.hookTitle} ${hookOutro.hookSubtitle || ''}`;
    const dur = calculateSmartDuration(combinedHook, speechRate);
    slides.push({
      id: 'slide-hook',
      kind: 'hook',
      indexLabel: 'HOOK',
      title: hookOutro.hookTitle,
      subtitle: hookOutro.hookSubtitle,
      duration: dur,
      keywords: extractKeywordsFromText(hookOutro.hookTitle),
      startTime: cursor,
      endTime: cursor + dur,
    });
    cursor += dur;
  }

  scenes.forEach((scene, i) => {
    const dur = calculateSmartDuration(scene.text, speechRate);
    slides.push({
      id: scene.id,
      kind: 'scene',
      indexLabel: String(i + 1).padStart(2, '0'),
      speaker: scene.speaker,
      title: scene.text,
      duration: dur,
      keywords: scene.keywords.length
        ? scene.keywords
        : extractKeywordsFromText(scene.text),
      startTime: cursor,
      endTime: cursor + dur,
    });
    cursor += dur;
  });

  if (hookOutro.enableOutro && hookOutro.outroTitle.trim()) {
    const combinedOutro = `${hookOutro.outroTitle} ${hookOutro.outroSubtitle || ''}`;
    const dur = calculateSmartDuration(combinedOutro, speechRate);
    slides.push({
      id: 'slide-outro',
      kind: 'outro',
      indexLabel: 'OUTRO',
      title: hookOutro.outroTitle,
      subtitle: hookOutro.outroSubtitle,
      duration: dur,
      keywords: extractKeywordsFromText(hookOutro.outroTitle),
      startTime: cursor,
      endTime: cursor + dur,
    });
  }

  return slides;
}
