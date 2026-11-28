import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RefObject } from 'react';
import { getExportDimensions } from '../constants/themes';
import {
  AspectRatio,
  RenderSlide,
  ResolutionQuality,
} from '../types/studio';

interface PreviewStageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  aspectRatio: AspectRatio;
  quality: ResolutionQuality;
  fps: 30 | 60;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  slides: RenderSlide[];
  activeSlideIndex: number;
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onSeek: (time: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
}

function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function PreviewStage({
  canvasRef,
  aspectRatio,
  quality,
  fps,
  onChangeAspectRatio,
  slides,
  activeSlideIndex,
  currentTime,
  totalDuration,
  isPlaying,
  onTogglePlay,
  onRestart,
  onPrevScene,
  onNextScene,
  onSeek,
  voiceEnabled,
  onToggleVoice,
  ambientEnabled,
  onToggleAmbient,
}: PreviewStageProps) {
  const dims = getExportDimensions(aspectRatio, quality);
  const activeSlide = slides[activeSlideIndex] || null;

  // Preview canvas bounding proportions
  const previewContainerClass =
    aspectRatio === '16:9'
      ? 'w-full max-w-[780px] aspect-video'
      : aspectRatio === '9:16'
        ? 'h-[430px] sm:h-[490px] aspect-[9/16]'
        : 'h-[390px] sm:h-[440px] aspect-square';

  return (
    <main className="flex h-full flex-col bg-[#080C14]">
      {/* Stage Top Toolbar: Aspect Ratio Switcher & Clean Tabular Spec Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-3">
        <div
          className="flex items-center gap-1 rounded-lg bg-[#0E1422] p-1 border border-slate-800/80"
          role="group"
          aria-label="Aspect Ratio Selector"
        >
          {(
            [
              { id: '16:9', label: '16:9 YouTube' },
              { id: '9:16', label: '9:16 Shorts/Reels' },
              { id: '1:1', label: '1:1 Square' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeAspectRatio(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aspectRatio === item.id
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Clean Unboxed Metadata */}
        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
          <Maximize2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{dims.label}</span>
          <span aria-hidden="true">·</span>
          <span>{fps} FPS</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-200">{formatTimecode(totalDuration)}</span>
        </div>
      </div>

      {/* Live Canvas Stage */}
      <div className="flex flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#111827_0%,#060911_80%)] p-5">
        <div
          className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-black shadow-2xl transition-all duration-200 ${previewContainerClass}`}
        >
          <canvas
            ref={canvasRef}
            className="h-full w-full block"
            aria-label="Live Motion Graphics Preview Canvas"
          />
        </div>
      </div>

      {/* Transport & Scrubber Timeline */}
      <div className="border-t border-slate-800/90 bg-[#0B101B] px-5 py-3.5">
        {/* Proportional Scene Blocks Timeline */}
        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-mono-tabular">
              {activeSlide
                ? `Active: ${activeSlide.kind === 'hook' ? 'HOOK' : activeSlide.kind === 'outro' ? 'OUTRO' : `Scene ${activeSlide.indexLabel}`}`
                : 'No active slide'}
            </span>
            <span className="font-mono-tabular text-slate-200">
              {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
            </span>
          </div>

          {/* Clickable scene track */}
          <div className="relative flex h-7 w-full gap-0.5 overflow-hidden rounded-md bg-[#070A12] p-0.5 border border-slate-800/90">
            {slides.map((slide, idx) => {
              const widthPct =
                totalDuration > 0 ? (slide.duration / totalDuration) * 100 : 0;
              const isCurrent = idx === activeSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => onSeek(slide.startTime + 0.01)}
                  style={{ width: `${widthPct}%` }}
                  title={`${slide.indexLabel}: ${slide.duration.toFixed(1)}s`}
                  className={`flex h-full items-center justify-center truncate rounded-sm px-1 text-[10px] font-mono-tabular transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-sky-500/25 text-sky-300 border border-sky-500/60'
                      : 'bg-slate-800/70 text-slate-400 hover:bg-slate-700/80 hover:text-slate-200'
                  }`}
                >
                  {slide.indexLabel}
                </button>
              );
            })}
          </div>

          {/* Fine Scrub Slider */}
          <input
            type="range"
            min={0}
            max={Math.max(0.1, totalDuration)}
            step={0.05}
            value={Math.min(currentTime, totalDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="mt-2 h-1.5 w-full accent-sky-500 cursor-pointer"
            aria-label="Timeline Scrubber"
          />
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
              title="Restart from beginning"
              aria-label="Restart"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPrevScene}
              className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
              title="Previous scene"
              aria-label="Previous scene"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Play Preview</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNextScene}
              className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
              title="Next scene"
              aria-label="Next scene"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                voiceEnabled
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>TTS Voice</span>
            </button>

            <button
              type="button"
              onClick={onToggleAmbient}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                ambientEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {ambientEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Ambience</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
