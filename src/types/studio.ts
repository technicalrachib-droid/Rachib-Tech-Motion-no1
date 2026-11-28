export type AspectRatio = '16:9' | '9:16' | '1:1';
export type ResolutionQuality = '720p' | '1080p';

export type MotionStyle =
  | 'bento-motion'
  | 'editorial-split'
  | 'neo-brutalist'
  | 'chalkboard-sketch'
  | 'tech-zoom'
  | 'typewriter-scan';

export type SceneVisualLayout =
  | 'auto'
  | 'stat-card'
  | 'chart-bars'
  | 'step-flow'
  | 'diagram-nodes'
  | 'kinetic-quote';

export type BackgroundMode =
  | 'cyber-grid'
  | 'starfield'
  | 'audio-waveform'
  | 'minimal-gradient';

export type ColorThemeId =
  | 'cyber-blue'
  | 'emerald-tech'
  | 'motivational-gold'
  | 'shadow-purple';

export type AmbientPreset =
  | 'dark-tech'
  | 'motivational-pulse'
  | 'minimal-pad'
  | 'off';

export type SfxPreset = 'whoosh' | 'cyber-click' | 'soft-chime' | 'off';

export type WatermarkPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export type SceneKind = 'hook' | 'scene' | 'outro';

export interface SceneItem {
  id: string;
  text: string;
  speaker?: string;
  visualLayout?: SceneVisualLayout;
  duration: number; // auto-calculated unlimited seconds
  keywords: string[]; // highlighted keywords
}

export interface RenderSlide {
  id: string;
  kind: SceneKind;
  indexLabel: string;
  sceneNumber: number;
  speaker?: string;
  visualLayout: Exclude<SceneVisualLayout, 'auto'>;
  statBadge?: string | null;
  title: string;
  subtitle?: string;
  duration: number;
  keywords: string[];
  startTime: number;
  endTime: number;
}

export interface HookOutroConfig {
  enableHook: boolean;
  hookTitle: string;
  hookSubtitle: string;
  enableOutro: boolean;
  outroTitle: string;
  outroSubtitle: string;
}

export interface VoiceConfig {
  enabled: boolean;
  voiceURI: string;
  rate: 0.85 | 0.95 | 1.0 | 1.1;
  pitch: number;
  recordedAudioName?: string | null;
  recordedAudioDuration?: number | null;
  recordedAudioVolume: number;
}

export interface AudioConfig {
  ambientPreset: AmbientPreset;
  ambientVolume: number; // 0 to 1
  sfxPreset: SfxPreset;
  sfxVolume: number; // 0 to 1
}

export interface WatermarkConfig {
  enabled: boolean;
  brandText: string;
  logoDataUrl: string | null;
  position: WatermarkPosition;
  opacity: number; // 0.15 to 1
  showProgressBar: boolean;
}

export interface StudioProjectState {
  id: string;
  name: string;
  updatedAt: number;
  scriptText: string;
  scenes: SceneItem[];
  autoMatchStyle: boolean;
  aspectRatio: AspectRatio;
  quality: ResolutionQuality;
  fps: 30 | 60;
  motionStyle: MotionStyle;
  backgroundMode: BackgroundMode;
  colorTheme: ColorThemeId;
  hookOutro: HookOutroConfig;
  voice: VoiceConfig;
  audio: AudioConfig;
  watermark: WatermarkConfig;
}

export interface ColorThemePalette {
  id: ColorThemeId;
  name: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  accentBright: string;
  accentSoft: string;
  gridColor: string;
  textPrimary: string;
  textMuted: string;
  swatchHex: string;
}

export interface ScriptTemplate {
  id: string;
  category: string;
  title: string;
  summary: string;
  recommendedAspect: AspectRatio;
  recommendedTheme: ColorThemeId;
  recommendedMotion: MotionStyle;
  hookTitle: string;
  hookSubtitle: string;
  outroTitle: string;
  outroSubtitle: string;
  script: string;
}
