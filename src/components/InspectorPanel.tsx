import {
  Check,
  Download,
  Film,
  ImagePlus,
  Mic,
  Play,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { ChangeEvent } from 'react';
import {
  BACKGROUND_MODES,
  COLOR_THEMES,
  MOTION_STYLES,
  getExportDimensions,
} from '../constants/themes';
import { ExportProgress, ExportResult } from '../engine/videoExporter';
import {
  AmbientPreset,
  AudioConfig,
  BackgroundMode,
  ColorThemeId,
  MotionStyle,
  ResolutionQuality,
  SfxPreset,
  StudioProjectState,
  VoiceConfig,
  WatermarkConfig,
  WatermarkPosition,
} from '../types/studio';

export type InspectorTab = 'visuals' | 'audio' | 'export';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  project: StudioProjectState;
  onUpdateProject: (patch: Partial<StudioProjectState>) => void;
  onUpdateVoice: (patch: Partial<VoiceConfig>) => void;
  onUpdateAudio: (patch: Partial<AudioConfig>) => void;
  onUpdateWatermark: (patch: Partial<WatermarkConfig>) => void;
  availableVoices: SpeechSynthesisVoice[];
  onTestVoice: () => void;
  onTestSfx: () => void;
  onToggleAmbientPreview: () => void;
  isAmbientPreviewing: boolean;
  isExporting: boolean;
  exportProgress: ExportProgress | null;
  exportResult: ExportResult | null;
  exportError: string | null;
  speakDuringExport: boolean;
  onChangeSpeakDuringExport: (v: boolean) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  isRecordingVoiceover: boolean;
  onToggleRecordVoiceover: () => void;
  onUploadVoiceoverFile: (file: File) => void;
  onClearVoiceoverFile: () => void;
  syncToVoiceoverAudio: boolean;
  onToggleSyncToVoiceoverAudio: (v: boolean) => void;
}

export function InspectorPanel({
  activeTab,
  onChangeTab,
  project,
  onUpdateProject,
  onUpdateVoice,
  onUpdateAudio,
  onUpdateWatermark,
  availableVoices,
  onTestVoice,
  onTestSfx,
  onToggleAmbientPreview,
  isAmbientPreviewing,
  isExporting,
  exportProgress,
  exportResult,
  exportError,
  speakDuringExport,
  onChangeSpeakDuringExport,
  onStartExport,
  onCancelExport,
  isRecordingVoiceover,
  onToggleRecordVoiceover,
  onUploadVoiceoverFile,
  onClearVoiceoverFile,
  syncToVoiceoverAudio,
  onToggleSyncToVoiceoverAudio,
}: InspectorPanelProps) {
  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateWatermark({ logoDataUrl: reader.result, enabled: true });
      }
    };
    reader.readAsDataURL(file);
  };

  const dims = getExportDimensions(project.aspectRatio, project.quality);

  return (
    <aside className="flex h-full flex-col border-t border-slate-800/90 bg-[#0C111D] lg:border-t-0 lg:border-l">
      {/* Segmented Inspector Tabs */}
      <div className="border-b border-slate-800/80 px-4 py-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#080C14] p-1">
          {(
            [
              { id: 'visuals', label: 'Visuals', icon: Sparkles },
              { id: 'audio', label: 'Audio & TTS', icon: Volume2 },
              { id: 'export', label: 'Brand & Export', icon: Film },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeTab === 'visuals' && (
          <>
            {/* 4 Motion Graphics Styles */}
            <section>
              <h3 className="text-xs font-semibold text-slate-200">
                Motion Graphics Style
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                ৪টি মোশন টাইপোগ্রাফি স্টাইল থেকে বেছে নিন
              </p>
              <div className="mt-2.5 space-y-2">
                {MOTION_STYLES.map((style) => {
                  const selected = project.motionStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject({
                          motionStyle: style.id as MotionStyle,
                        })
                      }
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-sky-500/70 bg-sky-500/10'
                          : 'border-slate-800 bg-[#080C14] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-100">
                          {style.name}
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {style.banglaHint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* 4 Background Visual Modes */}
            <section>
              <h3 className="text-xs font-semibold text-slate-200">
                Background Visual Mode
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {BACKGROUND_MODES.map((bg) => {
                  const selected = project.backgroundMode === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject({
                          backgroundMode: bg.id as BackgroundMode,
                        })
                      }
                      className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-sky-500/70 bg-sky-500/10'
                          : 'border-slate-800 bg-[#080C14] hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-100">
                        {bg.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                        {bg.banglaHint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* 4 Color Themes */}
            <section>
              <h3 className="text-xs font-semibold text-slate-200">
                Color Theme Customization
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map(
                  (themeId) => {
                    const t = COLOR_THEMES[themeId];
                    const selected = project.colorTheme === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        onClick={() => onUpdateProject({ colorTheme: themeId })}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-sky-500/70 bg-sky-500/10'
                            : 'border-slate-800 bg-[#080C14] hover:border-slate-700'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-sm shrink-0 border border-white/20"
                          style={{ backgroundColor: t.swatchHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium text-slate-100">
                          {t.name}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            </section>
          </>
        )}

        {activeTab === 'audio' && (
          <>
            {/* Embedded Voiceover Track (Record or Upload MP3/WAV into Exported Video) */}
            <section className="space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-200">
                  Embedded Voiceover Track (Video Audio)
                </h3>
                <p className="text-[11px] text-slate-400">
                  ভয়েস রেকর্ড বা অডিও আপলোড করলে সেটি সরাসরি এক্সপোর্ট করা ভিডিওতে যুক্ত হবে
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleRecordVoiceover}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isRecordingVoiceover
                      ? 'border-red-500/70 bg-red-500/20 text-red-300'
                      : 'border-sky-500/50 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  }`}
                >
                  {isRecordingVoiceover ? (
                    <>
                      <Square className="h-3.5 w-3.5" />
                      <span>Stop Mic</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      <span>Record Voice</span>
                    </>
                  )}
                </button>

                <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-sky-400" />
                  <span>Upload Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadVoiceoverFile(f);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {project.voice.recordedAudioName && (
                <div className="space-y-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-emerald-300">
                      {project.voice.recordedAudioName}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {project.voice.recordedAudioDuration && (
                        <span className="text-[11px] font-mono-tabular text-slate-300">
                          {project.voice.recordedAudioDuration.toFixed(1)}s
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={onClearVoiceoverFile}
                        className="rounded p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                        aria-label="Clear voiceover audio"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-300 shrink-0">
                      Voice Gain
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1.4}
                      step={0.05}
                      value={project.voice.recordedAudioVolume}
                      onChange={(e) =>
                        onUpdateVoice({
                          recordedAudioVolume: Number(e.target.value),
                        })
                      }
                      className="h-1.5 flex-1 accent-emerald-400 cursor-pointer"
                      aria-label="Voiceover Audio Volume"
                    />
                  </div>

                  <label className="flex items-center justify-between text-[11px] text-slate-200 cursor-pointer">
                    <span>অডিওর দৈর্ঘ্য অনুযায়ী ভিডিও টাইমলাইন ম্যাচ করুন</span>
                    <input
                      type="checkbox"
                      checked={syncToVoiceoverAudio}
                      onChange={(e) =>
                        onToggleSyncToVoiceoverAudio(e.target.checked)
                      }
                      className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-emerald-500"
                    />
                  </label>
                </div>
              )}
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* Free Voiceover (Web Speech API) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Free Voiceover (SpeechSynthesis)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    ব্রাউজারের ফ্রি টেক্সট-টু-স্পিচ ভয়েস
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={project.voice.enabled}
                  onChange={(e) =>
                    onUpdateVoice({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500 cursor-pointer"
                  aria-label="Enable Voiceover"
                />
              </div>

              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="voice-select"
                    className="block text-[11px] font-medium text-slate-400"
                  >
                    Voice Selection ({availableVoices.length} available)
                  </label>
                  <select
                    id="voice-select"
                    value={project.voice.voiceURI}
                    onChange={(e) =>
                      onUpdateVoice({ voiceURI: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-[#080C14] px-2.5 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="">Auto Detect (Bangla / English)</option>
                    {availableVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-slate-400">
                    Voice Speed
                  </span>
                  <div className="mt-1 grid grid-cols-4 gap-1 rounded-lg bg-[#080C14] p-1 border border-slate-800">
                    {([0.85, 0.95, 1.0, 1.1] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => onUpdateVoice({ rate })}
                        className={`rounded-md py-1.5 text-xs font-mono-tabular transition-colors cursor-pointer ${
                          project.voice.rate === rate
                            ? 'bg-sky-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400 shrink-0">
                    Pitch
                  </span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.05}
                    value={project.voice.pitch}
                    onChange={(e) =>
                      onUpdateVoice({ pitch: Number(e.target.value) })
                    }
                    className="h-1.5 flex-1 accent-sky-500 cursor-pointer"
                    aria-label="Voice Pitch"
                  />
                  <span className="w-9 text-right text-[11px] text-slate-300 font-mono-tabular">
                    {project.voice.pitch.toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onTestVoice}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 text-sky-400" />
                  <span>Test Selected Voice</span>
                </button>
              </div>
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* Background Ambient Sound (Web Audio API) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Background Ambience (Web Audio)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    ভিডিও এক্সপোর্টে স্বয়ংক্রিয়ভাবে যুক্ত হবে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAmbientPreview}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isAmbientPreviewing
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isAmbientPreviewing ? 'Stop Sound' : 'Preview'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'dark-tech', label: 'Dark Tech Drone' },
                    { id: 'motivational-pulse', label: 'Motivational Pulse' },
                    { id: 'minimal-pad', label: 'Minimal Deep Pad' },
                    { id: 'off', label: 'Mute Ambience' },
                  ] as Array<{ id: AmbientPreset; label: string }>
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateAudio({ ambientPreset: preset.id })
                    }
                    className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      project.audio.ambientPreset === preset.id
                        ? 'border-sky-500/70 bg-sky-500/10 text-slate-100 font-medium'
                        : 'border-slate-800 bg-[#080C14] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-400 shrink-0">
                  Volume
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.02}
                  value={project.audio.ambientVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ambientVolume: Number(e.target.value) })
                  }
                  className="h-1.5 flex-1 accent-sky-500 cursor-pointer"
                  aria-label="Ambient Volume"
                />
                <span className="w-9 text-right text-[11px] text-slate-300 font-mono-tabular">
                  {Math.round((project.audio.ambientVolume / 0.8) * 100)}%
                </span>
              </div>
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* Scene Transition SFX */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Scene Transition SFX
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    প্রতিটি নতুন সিনের শুরুতে হালকা সাউন্ড ইফেক্ট
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onTestSfx}
                  className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Test SFX
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'whoosh', label: 'Soft Whoosh' },
                    { id: 'cyber-click', label: 'Cyber Click' },
                    { id: 'soft-chime', label: 'Soft Chime' },
                    { id: 'off', label: 'No SFX' },
                  ] as Array<{ id: SfxPreset; label: string }>
                ).map((sfx) => (
                  <button
                    key={sfx.id}
                    type="button"
                    onClick={() => onUpdateAudio({ sfxPreset: sfx.id })}
                    className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      project.audio.sfxPreset === sfx.id
                        ? 'border-sky-500/70 bg-sky-500/10 text-slate-100 font-medium'
                        : 'border-slate-800 bg-[#080C14] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sfx.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-400 shrink-0">
                  SFX Level
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.audio.sfxVolume}
                  onChange={(e) =>
                    onUpdateAudio({ sfxVolume: Number(e.target.value) })
                  }
                  className="h-1.5 flex-1 accent-sky-500 cursor-pointer"
                  aria-label="SFX Volume"
                />
                <span className="w-9 text-right text-[11px] text-slate-300 font-mono-tabular">
                  {Math.round(project.audio.sfxVolume * 100)}%
                </span>
              </div>
            </section>
          </>
        )}

        {activeTab === 'export' && (
          <>
            {/* Custom Logo / Watermark Control */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Custom Logo & Watermark
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    নিজের চ্যানেলের নাম বা লোগো ওয়াটারমার্ক বসান
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={project.watermark.enabled}
                  onChange={(e) =>
                    onUpdateWatermark({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500 cursor-pointer"
                  aria-label="Enable Watermark"
                />
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  value={project.watermark.brandText}
                  onChange={(e) =>
                    onUpdateWatermark({ brandText: e.target.value })
                  }
                  placeholder="Rachib Tech Motion"
                  className="w-full rounded-lg border border-slate-800 bg-[#080C14] px-3 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <label className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5 text-sky-400" />
                    <span>
                      {project.watermark.logoDataUrl
                        ? 'Change Logo Image'
                        : 'Upload PNG/SVG Logo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {project.watermark.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateWatermark({ logoDataUrl: null })}
                      className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-400 hover:text-red-400 cursor-pointer"
                      aria-label="Remove uploaded logo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-slate-400">
                    Position
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'top-left', label: 'Top Left' },
                        { id: 'top-right', label: 'Top Right' },
                        { id: 'bottom-left', label: 'Bottom Left' },
                        { id: 'bottom-right', label: 'Bottom Right' },
                      ] as Array<{ id: WatermarkPosition; label: string }>
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          onUpdateWatermark({ position: pos.id })
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          project.watermark.position === pos.id
                            ? 'border-sky-500/70 bg-sky-500/10 text-slate-100'
                            : 'border-slate-800 bg-[#080C14] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400 shrink-0">
                    Opacity
                  </span>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={project.watermark.opacity}
                    onChange={(e) =>
                      onUpdateWatermark({ opacity: Number(e.target.value) })
                    }
                    className="h-1.5 flex-1 accent-sky-500 cursor-pointer"
                    aria-label="Watermark Opacity"
                  />
                  <span className="w-9 text-right text-[11px] text-slate-300 font-mono-tabular">
                    {Math.round(project.watermark.opacity * 100)}%
                  </span>
                </div>

                <label className="flex items-center justify-between pt-1 text-xs text-slate-300 cursor-pointer">
                  <span>Show bottom progress bar in video</span>
                  <input
                    type="checkbox"
                    checked={project.watermark.showProgressBar}
                    onChange={(e) =>
                      onUpdateWatermark({
                        showProgressBar: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500"
                  />
                </label>
              </div>
            </section>

            <div className="h-px bg-slate-800/80" />

            {/* Export Settings & Render Controls */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                <h3 className="text-xs font-semibold text-slate-200">
                  Video Export Settings
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[11px] text-slate-400">
                    Resolution
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#080C14] p-1 border border-slate-800">
                    {(['720p', '1080p'] as ResolutionQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onUpdateProject({ quality: q })}
                        className={`rounded-md py-1.5 text-xs font-mono-tabular transition-colors cursor-pointer ${
                          project.quality === q
                            ? 'bg-slate-800 text-slate-100 font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-400">
                    Frame Rate
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#080C14] p-1 border border-slate-800">
                    {([30, 60] as const).map((fpsVal) => (
                      <button
                        key={fpsVal}
                        type="button"
                        onClick={() => onUpdateProject({ fps: fpsVal })}
                        className={`rounded-md py-1.5 text-xs font-mono-tabular transition-colors cursor-pointer ${
                          project.fps === fpsVal
                            ? 'bg-slate-800 text-slate-100 font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {fpsVal} FPS
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 font-mono-tabular">
                Output: {dims.label} · {project.fps} FPS · WebM/VP9 + Web Audio
              </p>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Play TTS voiceover during export</span>
                <input
                  type="checkbox"
                  checked={speakDuringExport}
                  onChange={(e) => onChangeSpeakDuringExport(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500"
                />
              </label>

              {!isExporting ? (
                <button
                  type="button"
                  onClick={onStartExport}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <Film className="h-4 w-4" />
                  <span>Generate & Download Video</span>
                </button>
              ) : (
                <div className="space-y-2.5 rounded-lg border border-sky-500/40 bg-sky-500/10 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-sky-300">
                      Rendering Slide {exportProgress?.currentSlideLabel || '...'}
                    </span>
                    <span className="font-mono-tabular text-slate-200">
                      {exportProgress?.percent ?? 0}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-sky-400 transition-all duration-150"
                      style={{ width: `${exportProgress?.percent ?? 0}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onCancelExport}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Cancel Render</span>
                  </button>
                </div>
              )}

              {exportError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                  {exportError}
                </div>
              )}

              {exportResult && !isExporting && (
                <div className="space-y-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-300">
                      Video Ready for Download
                    </span>
                    <span className="text-[11px] font-mono-tabular text-slate-300">
                      {(exportResult.blob.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                  <video
                    src={exportResult.url}
                    controls
                    className="w-full max-h-40 rounded-md bg-black"
                  />
                  <a
                    href={exportResult.url}
                    download={exportResult.filename}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download {exportResult.extension.toUpperCase()}</span>
                  </a>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
