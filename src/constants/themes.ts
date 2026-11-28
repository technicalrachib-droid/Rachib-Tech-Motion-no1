import {
  AspectRatio,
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
    id: 'bento-motion',
    name: 'Bento Grid + Visual Cards',
    banglaHint: 'প্রো বেনটো গ্রিড ও ইনফোগ্রাফিক কার্ড',
    description: 'Spring-animated bento cards with dynamic stat badges and vector diagrams.',
  },
  {
    id: 'editorial-split',
    name: 'Editorial Split + Data Motion',
    banglaHint: 'স্প্লিট লেআউট ও অ্যানিমেটেড চার্ট',
    description: 'Clean split-screen kinetic typography paired with live animated charts.',
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist Pro Cards',
    banglaHint: 'বোল্ড শ্যাডো ও হাই-কনট্রাস্ট কার্ড',
    description: 'Sharp offset-shadow editorial cards with punchy stamp-in motion.',
  },
  {
    id: 'chalkboard-sketch',
    name: 'Chalkboard Explainer',
    banglaHint: 'চকবোর্ড স্টাইল ও হ্যান্ড-ড্রন ডায়াগ্রাম',
    description: 'Matte chalkboard aesthetic with chalk outlines, arrows, and sketches.',
  },
  {
    id: 'tech-zoom',
    name: 'Cyber Tech + HUD Zoom',
    banglaHint: 'স্মুথ জুম ও ফিউচারিস্টিক হাড গ্রিড',
    description: 'Smooth cinematic zoom-in with layered tech reticle and diagram nodes.',
  },
  {
    id: 'typewriter-scan',
    name: 'Terminal Typewriter + Scan',
    banglaHint: 'টাইপরাইটার ও সাইবার স্ক্যানলাইন',
    description: 'Precision terminal typing reveal with sweeping horizontal scan beam.',
  },
];

export const BACKGROUND_MODES: Array<{
  id: 'cyber-grid' | 'starfield' | 'audio-waveform' | 'minimal-gradient';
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
    category: 'টেক এক্সপ্লেনার',
    title: 'ভবিষ্যতের ৩টি এআই স্কিল যা আপনার আয় ৫ গুণ বাড়িয়ে দেবে',
    summary: 'বেনটো কার্ড, অ্যানিমেটেড গ্রাফ ও স্মার্ট টেক এক্সপ্লেনার ফরম্যাট।',
    recommendedAspect: '16:9',
    recommendedTheme: 'cyber-blue',
    recommendedMotion: 'bento-motion',
    hookTitle: '২০২৬ সালে *আয় ৫ গুণ* করতে চান?',
    hookSubtitle: 'এই ৩টি এআই স্কিল আজই শিখুন',
    outroTitle: 'ভিডিওটি সেভ করে রাখুন',
    outroSubtitle: 'আরও প্রো টেক গাইড পেতে Rachib Tech Motion সাবস্ক্রাইব করুন',
    script: `প্রযুক্তি এখন *১০ গুণ* দ্রুত বদলে যাচ্ছে। কিন্তু সঠিক *স্কিল* থাকলে আপনি সবার চেয়ে এগিয়ে থাকবেন।
প্রথমত, এআই *প্রম্পট* ইঞ্জিনিয়ারিং শিখুন যাতে মাত্র ১০ মিনিটে ২ ঘণ্টার কাজ শেষ হয়।
দ্বিতীয়ত, *অটোমেশন* ও নো-কোড ওয়ার্কফ্লো ব্যবহার করে নিজের ডিজিটাল প্রোডাক্ট তৈরি করুন।
তৃতীয়ত, *মোশন ভিডিও* ও ভিজ্যুয়াল স্টোরিটেলিং দিয়ে নিজের ব্র্যান্ডকে সবার সামনে তুলে ধরুন।
প্রতিদিন মাত্র *৩০ মিনিট* অনুশীলনই আপনাকে আগামী ৯০ দিনে দক্ষ করে তুলবে।`,
  },
  {
    id: 'tpl-motivational',
    category: 'মোটিভেশনাল',
    title: 'প্রতিদিন ১% উন্নতি কিভাবে আপনাকে অপ্রতিরোধ্য করে তোলে',
    summary: 'শক্তিশালী ভিজ্যুয়াল চার্ট ও গোল্ডেন নিও-ব্রুটালিস্ট মোশন।',
    recommendedAspect: '9:16',
    recommendedTheme: 'motivational-gold',
    recommendedMotion: 'editorial-split',
    hookTitle: 'সবাই যখন *ঘুমাচ্ছে*, তুমি তৈরি হও',
    hookSubtitle: 'সফলতার আসল সূত্র মাত্র ১ শতাংশের নিয়ম',
    outroTitle: 'আজ থেকেই *শুরু* করুন',
    outroSubtitle: 'প্রতিদিন অনুপ্রেরণা পেতে ফলো ও সাবস্ক্রাইব করুন',
    script: `শুরুটা সবসময় *কঠিন* হয়, কারণ প্রথম ১০০ দিন কেউ আপনার পরিশ্রম দেখবে না।
যদি প্রতিদিন নিজেকে মাত্র *১ শতাংশ* উন্নত করেন, তবে ১ বছরে আপনি ৩৭ গুণ এগিয়ে যাবেন।
ব্যর্থতা মানে *শেষ* নয়! প্রতিটি ভুল মানে নতুন করে আরও শক্তিশালী হয়ে ফিরে আসা।
নিজের ওপর *বিশ্বাস* রাখুন এবং প্রতিদিন অন্তত ১ ঘণ্টা নিজের লক্ষ্যের পেছনে ব্যয় করুন।`,
  },
  {
    id: 'tpl-facts',
    category: 'চকবোর্ড সায়েন্স',
    title: 'মানব মস্তিষ্ক সম্পর্কে অবাক করা ৩টি বৈজ্ঞানিক তথ্য',
    summary: 'চকবোর্ড এক্সপ্লেনার স্টাইলে এডুকেশনাল ও ফ্যাক্টস ভিডিও।',
    recommendedAspect: '16:9',
    recommendedTheme: 'emerald-tech',
    recommendedMotion: 'chalkboard-sketch',
    hookTitle: 'আপনার *মস্তিষ্ক* কতটা শক্তিশালী?',
    hookSubtitle: 'জেনে নিন অবিশ্বাস্য ৩টি বৈজ্ঞানিক প্রমাণ',
    outroTitle: 'কোন তথ্যটি সবচেয়ে অবাক করেছে?',
    outroSubtitle: 'কমেন্টে জানান এবং চ্যানেলটি সাবস্ক্রাইব করুন',
    script: `মানব মস্তিষ্ক প্রতি সেকেন্ডে প্রায় *১১ মিলিয়ন* বিট তথ্য বিশ্লেষণ করতে পারে।
আমাদের মস্তিষ্কে প্রায় *৮৬ বিলিয়ন* নিউরন রয়েছে, যা বিশ্বের যেকোনো সুপারকম্পিউটারের চেয়ে জটিল।
আপনি যখন নতুন কোনো *দক্ষতা* শেখেন, তখন মস্তিষ্কে নতুন নিউরাল নেটওয়ার্ক তৈরি হয়।
প্রতিদিন *৭ ঘণ্টা* ঘুম ও পর্যাপ্ত পানি মস্তিষ্কের কর্মক্ষমতা ৪০ শতাংশ পর্যন্ত বাড়িয়ে দেয়।`,
  },
  {
    id: 'tpl-storytelling',
    category: 'ক্রিয়েটর স্টোরি',
    title: 'একটি সাধারণ ফোন থেকে প্রো ভিডিও ক্রিয়েটর হয়ে ওঠার গল্প',
    summary: 'নিও-ব্রুটালিস্ট ও সাইবার ভিজ্যুয়ালে ডায়লগ ও স্টোরিটেলিং।',
    recommendedAspect: '1:1',
    recommendedTheme: 'shadow-purple',
    recommendedMotion: 'neo-brutalist',
    hookTitle: 'শূন্য থেকে *শুরু* করার সাহস',
    hookSubtitle: 'বড় স্বপ্ন দেখতে বড় স্টুডিও লাগে না',
    outroTitle: 'আপনার গল্প *আজই* শুরু করুন',
    outroSubtitle: 'Rachib Tech Motion — Create Pro Videos Free',
    script: `রাকিব: তিন বছর আগে আমার কাছে শুধু একটি *পুরোনো* ফোন আর অদম্য ইচ্ছাশক্তি ছিল।
রাকিব: প্রথম ১০টি ভিডিওতে তেমন কোনো *ভিউ* আসেনি, তবুও আমি থামিনি।
রাকিব: প্রতিটি ভুল থেকে শিখে আমি আমার *ভয়েসওভার* ও মোশন গ্রাফিক্স আরও উন্নত করেছি।
রাকিব: আজ হাজার হাজার মানুষ প্রতিদিন আমার *কনটেন্ট* থেকে নতুন কিছু শিখছে।
মনে রাখবেন, সঠিক *ধারাবাহিকতা* সাধারণ মানুষকেও অসাধারণ করে তোলে।`,
  },
];
