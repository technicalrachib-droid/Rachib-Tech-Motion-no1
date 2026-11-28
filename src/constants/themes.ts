import {
  AspectRatio,
  BackgroundMode,
  ColorThemeId,
  ColorThemePalette,
  MotionStyle,
  ResolutionQuality,
  ScriptTemplate,
} from '../types/studio';

export const COLOR_THEMES: Record<ColorThemeId, ColorThemePalette> = {
  'cyber-blue': {
    id: 'cyber-blue',
    name: 'Cyber Blue',
    subtitle: 'ক্রিস্প ইলেকট্রিক সায়ান ও ডিপ নেভি',
    bgTop: '#040914',
    bgBottom: '#0A192F',
    accent: '#0EA5E9',
    accentBright: '#38BDF8',
    accentSoft: 'rgba(14, 165, 233, 0.22)',
    gridColor: 'rgba(56, 189, 248, 0.14)',
    textPrimary: '#F8FAFC',
    textMuted: '#94A3B8',
    swatchHex: '#0EA5E9',
  },
  'emerald-tech': {
    id: 'emerald-tech',
    name: 'Emerald Tech',
    subtitle: 'মডার্ন গ্রিন ম্যাট্রিক্স ও ডার্ক স্লেট',
    bgTop: '#030E0A',
    bgBottom: '#071F17',
    accent: '#10B981',
    accentBright: '#34D399',
    accentSoft: 'rgba(16, 185, 129, 0.22)',
    gridColor: 'rgba(52, 211, 153, 0.14)',
    textPrimary: '#F8FAFC',
    textMuted: '#94A3B8',
    swatchHex: '#10B981',
  },
  'motivational-gold': {
    id: 'motivational-gold',
    name: 'Motivational Gold',
    subtitle: 'ওয়ার্ম গোল্ডেন অ্যাম্বার ও ডিপ অবসিডিয়ান',
    bgTop: '#0D0A04',
    bgBottom: '#1C1407',
    accent: '#F59E0B',
    accentBright: '#FBBF24',
    accentSoft: 'rgba(245, 158, 11, 0.24)',
    gridColor: 'rgba(251, 191, 36, 0.13)',
    textPrimary: '#FFFBEB',
    textMuted: '#A8A29E',
    swatchHex: '#F59E0B',
  },
  'shadow-purple': {
    id: 'shadow-purple',
    name: 'Shadow Purple',
    subtitle: 'ভাইব্রেন্ট ভায়োলেট ও নাইট শেড',
    bgTop: '#080512',
    bgBottom: '#150B29',
    accent: '#A855F7',
    accentBright: '#C084FC',
    accentSoft: 'rgba(168, 85, 247, 0.24)',
    gridColor: 'rgba(192, 132, 252, 0.14)',
    textPrimary: '#FAF5FF',
    textMuted: '#A1A1AA',
    swatchHex: '#A855F7',
  },
};

export const MOTION_STYLES: Array<{
  id: MotionStyle;
  name: string;
  banglaHint: string;
  description: string;
}> = [
  {
    id: 'tech-zoom',
    name: 'Tech Zoom + Particle Grid',
    banglaHint: 'স্মুথ জুম ও ডাইনামিক গ্রিড',
    description: 'Smooth cinematic zoom-in with layered parallax tech depth.',
  },
  {
    id: 'kinetic-slide',
    name: 'Kinetic Slide + Neon Glow',
    banglaHint: 'স্লাইড মোশন ও নিয়ন গ্লো',
    description: 'High-energy directional word & line slide with crisp edge glow.',
  },
  {
    id: 'typewriter-scan',
    name: 'Typewriter + Cyber Scan',
    banglaHint: 'টাইপরাইটার ও স্ক্যানলাইন',
    description: 'Precision terminal typing reveal with sweeping horizontal scan beam.',
  },
  {
    id: 'focus-pulse',
    name: 'Focus Scale + Pulse Ring',
    banglaHint: 'ফোকাস স্কেল ও পালস রিং',
    description: 'Elastic center focus pop accompanied by concentric radial pulse.',
  },
];

export const BACKGROUND_MODES: Array<{
  id: BackgroundMode;
  name: string;
  banglaHint: string;
}> = [
  {
    id: 'cyber-grid',
    name: 'Moving Cyber Grid',
    banglaHint: 'থ্রিডি পার্সপেক্টিভ টেক গ্রিড',
  },
  {
    id: 'starfield',
    name: 'Floating Particles',
    banglaHint: 'ফ্লোটিং পার্টিকল ও স্টারফিল্ড',
  },
  {
    id: 'audio-waveform',
    name: 'Audio Waveform Bars',
    banglaHint: 'রিয়েল-টাইম সাউন্ড বার ভিজ্যুয়ালাইজার',
  },
  {
    id: 'minimal-gradient',
    name: 'Dark Shadow Gradient',
    banglaHint: 'মিনিমাল ডার্ক স্টুডিও শ্যাডো',
  },
];

export function getExportDimensions(
  aspectRatio: AspectRatio,
  quality: ResolutionQuality
): { width: number; height: number; label: string } {
  if (aspectRatio === '16:9') {
    return quality === '1080p'
      ? { width: 1920, height: 1080, label: '1920×1080 (Full HD)' }
      : { width: 1280, height: 720, label: '1280×720 (HD)' };
  }
  if (aspectRatio === '9:16') {
    return quality === '1080p'
      ? { width: 1080, height: 1920, label: '1080×1920 (Reels FHD)' }
      : { width: 720, height: 1280, label: '720×1280 (Shorts HD)' };
  }
  return quality === '1080p'
    ? { width: 1080, height: 1080, label: '1080×1080 (Square HD)' }
    : { width: 720, height: 720, label: '720×720 (Square)' };
}

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'tpl-tech-tips',
    category: 'টেক টিপস',
    title: 'ভবিষ্যতের ৫টি এআই স্কিল যা আপনার জানা উচিত',
    summary: 'শর্টস ও রিলস ফরম্যাটে দ্রুতগতির টেক টিপস স্ক্রিপ্ট।',
    recommendedAspect: '9:16',
    recommendedTheme: 'cyber-blue',
    recommendedMotion: 'tech-zoom',
    hookTitle: '২০২৬ সালে *সফল* হতে চান?',
    hookSubtitle: 'এই ৩টি ডিজিটাল স্কিল আজই শিখুন',
    outroTitle: 'ভিডিওটি সেভ করে রাখুন',
    outroSubtitle: 'আরও টেক টিপস পেতে Rachib Tech Motion ফলো করুন',
    script: `প্রযুক্তি প্রতিদিন *দ্রুত* বদলে যাচ্ছে। কিন্তু সঠিক *স্কিল* থাকলে আপনি সবার চেয়ে এগিয়ে থাকতে পারবেন।
প্রথমত, এআই *প্রম্পট* ইঞ্জিনিয়ারিং শিখুন যাতে কম সময়ে বেশি কাজ করা যায়।
দ্বিতীয়ত, *অটোমেশন* ও নো-কোড টুলস ব্যবহার করে নিজের আইডিয়াকে বাস্তবে রূপ দিন।
তৃতীয়ত, *ভিডিও* ও ডিজিটাল স্টোরিটেলিং শিখে নিজের ব্র্যান্ড তৈরি করুন।
আজ থেকেই প্রতিদিন মাত্র *৩০ মিনিট* নতুন কিছু শেখার পেছনে সময় দিন।`,
  },
  {
    id: 'tpl-motivational',
    category: 'মোটিভেশনাল',
    title: 'নীরব পরিশ্রমই একদিন বড় সাফল্য আনে',
    summary: 'হাই-ইমপ্যাক্ট মোটিভেশনাল টাইপোগ্রাফি ভিডিওর জন্য তৈরি।',
    recommendedAspect: '9:16',
    recommendedTheme: 'motivational-gold',
    recommendedMotion: 'focus-pulse',
    hookTitle: 'সবাই যখন *ঘুমাচ্ছে*, তুমি তৈরি হও',
    hookSubtitle: 'সফলতার কোনো শর্টকাট হয় না',
    outroTitle: 'হাল ছাড়বেন না',
    outroSubtitle: 'প্রতিদিন অনুপ্রেরণা পেতে সাবস্ক্রাইব করুন',
    script: `শুরুটা সবসময় *কঠিন* হয়, কিন্তু থেমে গেলে চলবে না।
কেউ আপনার *পরিশ্রম* দেখবে না, যতক্ষণ না আপনি সফল হচ্ছেন।
প্রতিদিন নিজেকে গতকালের চেয়ে *১ শতাংশ* উন্নত করার চেষ্টা করুন।
ব্যর্থতা মানে শেষ নয়! ব্যর্থতা মানে নতুন করে *শক্তিশালী* হয়ে ফিরে আসা।
নিজের ওপর *বিশ্বাস* রাখুন এবং আপনার লক্ষ্য পূরণ না হওয়া পর্যন্ত কাজ চালিয়ে যান।`,
  },
  {
    id: 'tpl-facts',
    category: 'অজানা ফ্যাক্টস',
    title: 'মানব মস্তিষ্ক সম্পর্কে অবাক করা ৩টি তথ্য',
    summary: 'দ্রুতগতির ইনফোটেইনমেন্ট ও ফ্যাক্টস ভিডিও স্ক্রিপ্ট।',
    recommendedAspect: '16:9',
    recommendedTheme: 'emerald-tech',
    recommendedMotion: 'typewriter-scan',
    hookTitle: 'আপনার *মস্তিষ্ক* কতটা শক্তিশালী?',
    hookSubtitle: 'জেনে নিন অবিশ্বাস্য ৩টি বৈজ্ঞানিক ফ্যাক্ট',
    outroTitle: 'কোন তথ্যটি সবচেয়ে অবাক করেছে?',
    outroSubtitle: 'কমেন্টে জানান এবং চ্যানেলটি সাবস্ক্রাইব করুন',
    script: `মানব মস্তিষ্ক প্রতি সেকেন্ডে প্রায় *১১ মিলিয়ন* বিট তথ্য গ্রহণ করতে পারে।
আমাদের মস্তিষ্কে প্রায় *৮৬ বিলিয়ন* নিউরন রয়েছে, যা বিশাল এক সুপারকম্পিউটারের মতো কাজ করে।
আপনি যখন নতুন কোনো *দক্ষতা* শেখেন, তখন মস্তিষ্কে নতুন নিউরাল পাথওয়ে তৈরি হয়।
প্রতিদিন পর্যাপ্ত *ঘুম* এবং পানি পান করলে মস্তিষ্কের কার্যক্ষমতা বহুগুণ বেড়ে যায়।`,
  },
  {
    id: 'tpl-storytelling',
    category: 'স্টোরিটেলিং',
    title: 'একটি সাধারণ ল্যাপটপ থেকে টেক ক্রিয়েটর হয়ে ওঠার গল্প',
    summary: 'রিলস বা ইউটিউব এক্সপ্লেনারের জন্য আবেগপূর্ণ স্টোরি স্ক্রিপ্ট।',
    recommendedAspect: '1:1',
    recommendedTheme: 'shadow-purple',
    recommendedMotion: 'kinetic-slide',
    hookTitle: 'শূন্য থেকে *শুরু* করার সাহস',
    hookSubtitle: 'বড় স্বপ্ন দেখতে বড় স্টুডিও লাগে না',
    outroTitle: 'আপনার গল্প আজই শুরু করুন',
    outroSubtitle: 'Rachib Tech Motion — Create Without Limits',
    script: `তিন বছর আগে আমার কাছে শুধু একটি পুরোনো *ল্যাপটপ* আর অদম্য ইচ্ছাশক্তি ছিল।
প্রথম দশটি ভিডিওতে তেমন কোনো *ভিউ* আসেনি, তবুও আমি থামিনি।
প্রতিটি ভুল থেকে শিখে আমি আমার *কনটেন্ট* ও ভয়েস আরও উন্নত করেছি।
আজ হাজার হাজার মানুষ প্রতিদিন আমার *কাজ* থেকে নতুন কিছু শিখছে।
মনে রাখবেন, সঠিক *ধারাবাহিকতা* যেকোনো সাধারণ মানুষকে অসাধারণ করে তোলে।`,
  },
];
