import {
  AmbientPreset,
  BackgroundMode,
  ColorThemeId,
  HookOutroConfig,
  MotionStyle,
  RenderSlide,
  SceneItem,
  SceneVisualLayout,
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
 */
export function calculateSmartDuration(text: string, speechRate = 1.0): number {
  const clean = text.replace(/[*[\]]/g, '').trim();
  const words = countWords(clean);
  if (words === 0) return 2.4;

  const chars = clean.replace(/\s+/g, '').length;
  const pauseCount = (clean.match(/[।.,!?—–-]/g) || []).length;

  const rawSeconds = 1.3 + words * 0.43 + chars * 0.016 + pauseCount * 0.25;
  const rateAdjusted = rawSeconds / Math.max(0.75, Math.min(1.25, speechRate));
  return Number(Math.max(2.2, rateAdjusted).toFixed(1));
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

/**
 * Extracts a short numeric/KPI stat highlight (e.g. "৩০ মিনিট", "৮৬ বিলিয়ন", "95%", "10x")
 * for rendering animated KPI callouts and data charts inside the scene.
 */
export function extractStatHighlight(text: string): string | null {
  const clean = text.replace(/[*[\]]/g, '');
  const banglaStat = clean.match(
    /([০-৯0-9]+(?:\.[০-৯0-9]+)?\s*(?:%|শতাংশ|গুণ|মিনিট|ঘণ্টা|দিন|বছর|বিট|টি|বিলিয়ন|মিলিয়ন|হাজার|লাখ|কোটি|x|X|k|K|M|B)?)/
  );
  if (banglaStat && banglaStat[1]) {
    const val = banglaStat[1].trim();
    if (val.length <= 16) return val;
  }
  return null;
}

/**
 * Automatically selects the richest procedural visual layout for each scene
 * so consecutive scenes look visually diverse and professional.
 */
export function detectSceneVisualLayout(
  text: string,
  index: number,
  preferred?: SceneVisualLayout
): Exclude<SceneVisualLayout, 'auto'> {
  if (preferred && preferred !== 'auto') return preferred;

  const stat = extractStatHighlight(text);
  const lower = text.toLowerCase();

  if (
    /(চার্ট|বৃদ্ধি|বাড়ে|আয়|প্রবৃদ্ধি|তথ্য|ফ্যাক্ট|শতাংশ|%|growth|increase|data|chart|percent)/.test(
      lower
    )
  ) {
    return index % 2 === 0 ? 'chart-bars' : 'stat-card';
  }
  if (
    /(প্রথম|দ্বিতীয়|তৃতীয়|ধাপ|সূত্র|নিয়ম|পদ্ধতি|step|first|second|third|process|plan)/.test(
      lower
    )
  ) {
    return 'step-flow';
  }
  if (
    /(এআই|প্রযুক্তি|নিউরাল|নেটওয়ার্ক|অটোমেশন|সিস্টেম|কোড|ai|tech|network|system|future|brain|মস্তিষ্ক)/.test(
      lower
    )
  ) {
    return 'diagram-nodes';
  }
  if (stat) {
    return index % 2 === 0 ? 'stat-card' : 'chart-bars';
  }

  const cycle: Array<Exclude<SceneVisualLayout, 'auto'>> = [
    'diagram-nodes',
    'step-flow',
    'kinetic-quote',
    'chart-bars',
  ];
  return cycle[index % cycle.length];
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

function parseLineSpeaker(line: string): { speaker?: string; body: string } {
  const match = line.match(/^([^\n:]{1,26}):\s+(.+)$/);
  if (!match) return { body: line };

  const prefix = match[1].trim();
  const body = match[2].trim();

  if (/^(scene|সিন|দৃশ্য)\s*\d*$/i.test(prefix)) {
    return { body };
  }
  return { speaker: prefix, body };
}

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
      `আজকের ভিডিওতে আমরা সহজভাবে জানব *${cleanTopic}* কীভাবে কাজ করে।`,
      `গবেষণায় দেখা গেছে, সঠিক পদ্ধতি জানলে আপনার কাজের গতি *৩ গুণ* পর্যন্ত বেড়ে যায়।`,
      `প্রথম ধাপে আপনার মূল *লক্ষ্য* ঠিক করুন এবং অপ্রয়োজনীয় বিভ্রান্তি দূর করুন।`,
      `দ্বিতীয় ধাপে আধুনিক *টুলস* ও স্মার্ট সিস্টেম ব্যবহার করে প্রতিদিন ৩০ মিনিট অনুশীলন করুন।`,
      `তৃতীয় ধাপে ছোট ছোট *ফলাফল* বিশ্লেষণ করে নিজের কৌশল আরও উন্নত করুন।`,
      `সঠিক ধারাবাহিকতা বজায় রাখলে আগামী ৯০ দিনেই *${cleanTopic}* আপনাকে নতুন উচ্চতায় নিয়ে যাবে।`,
    ].join('\n');

    return {
      expandedScript: expanded,
      hookTitle: `*${cleanTopic}*`,
      hookSubtitle: '৩টি কার্যকর ধাপ ও প্রো ভিজ্যুয়াল গাইড',
      outroTitle: 'ভিডিওটি ভালো লাগলে *সাবস্ক্রাইব* করুন',
      outroSubtitle: 'আরও প্রো ভিডিও পেতে Rachib Tech Motion-এর সাথে থাকুন',
    };
  }

  const expanded = [
    `Today we break down *${cleanTopic}* into clear, actionable visual steps.`,
    `Studies show that applying the right *system* can boost your daily output by 3x.`,
    `Step one: focus on the single *highest-impact* habit instead of trying everything at once.`,
    `Step two: practice for just *30 minutes* daily using smart tools and structured feedback.`,
    `Step three: measure your weekly *growth* and refine your workflow consistently.`,
    `Start today and let *${cleanTopic}* transform your results over the next 90 days.`,
  ].join('\n');

  return {
    expandedScript: expanded,
    hookTitle: `*${cleanTopic}*`,
    hookSubtitle: 'Complete visual breakdown in 3 clear steps',
    outroTitle: 'Save & *Subscribe* for More',
    outroSubtitle: 'Produced with Rachib Tech Motion',
  };
}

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

  const eduScore = (
    lower.match(
      /(বিজ্ঞান|মস্তিষ্ক|তথ্য|ফ্যাক্ট|গবেষণা|মহাকাশ|পৃথিবী|বিস্ময়|শেখা|শিক্ষা|গাইড|science|brain|fact|data|research|learn|explain|guide|study)/g
    ) || []
  ).length;

  const storyScore = (
    lower.match(
      /(গল্প|কাহিনি|অভিজ্ঞতা|একদিন|রাত|কষ্ট|বন্ধু|যাত্রা|story|journey|night|memory|feel|life|dialogue)/g
    ) || []
  ).length;

  if (
    eduScore > techScore &&
    eduScore >= motivationalScore &&
    eduScore >= storyScore &&
    eduScore > 0
  ) {
    return {
      colorTheme: 'emerald-tech',
      motionStyle: 'chalkboard-sketch',
      backgroundMode: 'minimal-gradient',
      ambientPreset: 'minimal-pad',
    };
  }

  if (
    motivationalScore >= techScore &&
    motivationalScore >= storyScore &&
    motivationalScore > 0
  ) {
    return {
      colorTheme: 'motivational-gold',
      motionStyle: 'editorial-split',
      backgroundMode: 'starfield',
      ambientPreset: 'motivational-pulse',
    };
  }

  if (storyScore > techScore && storyScore > 0) {
    return {
      colorTheme: 'shadow-purple',
      motionStyle: 'neo-brutalist',
      backgroundMode: 'starfield',
      ambientPreset: 'minimal-pad',
    };
  }

  return {
    colorTheme: 'cyber-blue',
    motionStyle: 'bento-motion',
    backgroundMode: 'cyber-grid',
    ambientPreset: 'dark-tech',
  };
}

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
    visualLayout: 'auto',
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

export function buildTimelineSlides(
  scenes: SceneItem[],
  hookOutro: HookOutroConfig,
  speechRate = 1.0,
  overrideTotalDuration?: number | null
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
      sceneNumber: 0,
      visualLayout: 'diagram-nodes',
      statBadge: extractStatHighlight(hookOutro.hookTitle),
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
      sceneNumber: i + 1,
      speaker: scene.speaker,
      visualLayout: detectSceneVisualLayout(
        scene.text,
        i,
        scene.visualLayout
      ),
      statBadge: extractStatHighlight(scene.text),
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
      sceneNumber: scenes.length + 1,
      visualLayout: 'kinetic-quote',
      statBadge: null,
      title: hookOutro.outroTitle,
      subtitle: hookOutro.outroSubtitle,
      duration: dur,
      keywords: extractKeywordsFromText(hookOutro.outroTitle),
      startTime: cursor,
      endTime: cursor + dur,
    });
    cursor += dur;
  }

  // If user recorded/uploaded a custom voiceover audio track and wants auto-fit to audio duration
  if (overrideTotalDuration && overrideTotalDuration > 1 && cursor > 0) {
    const scale = overrideTotalDuration / cursor;
    let scaledCursor = 0;
    return slides.map((s) => {
      const scaledDur = Number((s.duration * scale).toFixed(2));
      const updated = {
        ...s,
        duration: scaledDur,
        startTime: scaledCursor,
        endTime: scaledCursor + scaledDur,
      };
      scaledCursor += scaledDur;
      return updated;
    });
  }

  return slides;
}
