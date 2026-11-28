import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Highlighter,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  HookOutroConfig,
  SceneItem,
  SceneVisualLayout,
} from '../types/studio';
import {
  calculateSmartDuration,
  countWords,
  extractKeywordsFromText,
  stripHighlightMarkers,
} from '../utils/sceneParser';

interface ScriptScenePanelProps {
  projectName: string;
  onChangeProjectName: (name: string) => void;
  scriptText: string;
  onChangeScriptText: (text: string) => void;
  autoMatchStyle: boolean;
  onChangeAutoMatchStyle: (enabled: boolean) => void;
  onGenerateVideoFromPrompt: () => void;
  scenes: SceneItem[];
  speechRate: number;
  totalDurationSeconds: number;
  onUpdateScene: (id: string, patch: Partial<SceneItem>) => void;
  onDeleteScene: (id: string) => void;
  onMoveScene: (index: number, direction: -1 | 1) => void;
  onAddScene: () => void;
  hookOutro: HookOutroConfig;
  onChangeHookOutro: (patch: Partial<HookOutroConfig>) => void;
  activeSlideId: string;
  onJumpToSlide: (slideId: string) => void;
  onOpenTemplates: () => void;
  onQuickSave: () => void;
  savedNotice: boolean;
}

function formatTotalLength(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function ScriptScenePanel({
  projectName,
  onChangeProjectName,
  scriptText,
  onChangeScriptText,
  autoMatchStyle,
  onChangeAutoMatchStyle,
  onGenerateVideoFromPrompt,
  scenes,
  speechRate,
  totalDurationSeconds,
  onUpdateScene,
  onDeleteScene,
  onMoveScene,
  onAddScene,
  hookOutro,
  onChangeHookOutro,
  activeSlideId,
  onJumpToSlide,
  onOpenTemplates,
  onQuickSave,
  savedNotice,
}: ScriptScenePanelProps) {
  const [sectionTab, setSectionTab] = useState<'prompt' | 'hook-outro'>(
    'prompt'
  );
  const [expandedKeywordScene, setExpandedKeywordScene] = useState<
    string | null
  >(null);

  const toggleWordHighlight = (scene: SceneItem, wordIndex: number) => {
    const rawWords = scene.text.split(/\s+/).filter(Boolean);
    const updated = rawWords.map((w, idx) => {
      if (idx !== wordIndex) return w;
      if (w.startsWith('*') && w.endsWith('*') && w.length > 2) {
        return w.slice(1, -1);
      }
      return `*${w.replace(/[*[\]]/g, '')}*`;
    });
    const nextText = updated.join(' ');
    onUpdateScene(scene.id, {
      text: nextText,
      keywords: extractKeywordsFromText(nextText),
      duration: calculateSmartDuration(nextText, speechRate),
    });
  };

  return (
    <aside className="flex h-full flex-col border-b border-slate-800/90 bg-[#0C111D] lg:border-b-0 lg:border-r">
      {/* Project Header Row */}
      <div className="border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={projectName}
            onChange={(e) => onChangeProjectName(e.target.value)}
            placeholder="প্রজেক্টের নাম..."
            className="min-w-0 flex-1 rounded-md border border-slate-800 bg-[#080C14] px-2.5 py-1.5 text-sm font-semibold text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            aria-label="Project Name"
          />
          <button
            type="button"
            onClick={onQuickSave}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Save project to browser LocalStorage"
          >
            <Save className="h-3.5 w-3.5 text-sky-400" />
            <span>{savedNotice ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            <span>Templates</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation: Prompt/Dialogue vs Hook/Outro */}
      <div className="border-b border-slate-800/80 px-4 py-2">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#080C14] p-1">
          <button
            type="button"
            onClick={() => setSectionTab('prompt')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'prompt'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Prompt / Dialogue
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('hook-outro')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'hook-outro'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Hook & Outro Cards
          </button>
        </div>
      </div>

      {sectionTab === 'prompt' ? (
        <div className="border-b border-slate-800/80 p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="script-editor"
              className="text-xs font-semibold text-slate-200"
            >
              প্রম্পট, ডায়লগ বা সিন লিখুন (সময় অটো সেট হবে)
            </label>
            <span className="text-[11px] text-slate-400 font-mono-tabular">
              No Time Limit
            </span>
          </div>
          <textarea
            id="script-editor"
            value={scriptText}
            onChange={(e) => onChangeScriptText(e.target.value)}
            rows={5}
            placeholder={`যেকোনো দৈর্ঘ্যের প্রম্পট, ডায়লগ বা সিন লিখুন...\nউদাহরণ:\n১) একটি ছোট প্রম্পট লিখুন যেমন: "সময়ের সঠিক ব্যবহার ও সাফল্য"\n২) অথবা ডায়লগ লিখুন: "রাকিব: শুরুটা কঠিন হলেও থেমে থাকলে চলবে না।"`}
            className="mt-2 w-full resize-y rounded-lg border border-slate-800 bg-[#080C14] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />

          <label className="mt-2.5 flex items-center justify-between text-xs text-slate-300 cursor-pointer">
            <span>প্রম্পট/ডায়লগের ধরন অনুযায়ী অটো থিম ও মোশন সেট করুন</span>
            <input
              type="checkbox"
              checked={autoMatchStyle}
              onChange={(e) => onChangeAutoMatchStyle(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500"
            />
          </label>

          <button
            type="button"
            onClick={onGenerateVideoFromPrompt}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-3.5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Build Unlimited Video from Prompt</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4 border-b border-slate-800/80 p-4">
          {/* Hook Slide Config (Auto-timed) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hookOutro.enableHook}
                  onChange={(e) =>
                    onChangeHookOutro({ enableHook: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500 focus:ring-sky-500"
                />
                <span>Intro Hook Card (Auto Timed)</span>
              </label>
              {hookOutro.enableHook && (
                <button
                  type="button"
                  onClick={() => onJumpToSlide('slide-hook')}
                  className="text-[11px] font-medium text-sky-400 hover:underline cursor-pointer"
                >
                  Preview Hook
                </button>
              )}
            </div>
            {hookOutro.enableHook && (
              <div className="space-y-2 pl-6">
                <input
                  type="text"
                  value={hookOutro.hookTitle}
                  onChange={(e) =>
                    onChangeHookOutro({ hookTitle: e.target.value })
                  }
                  placeholder="হুক টাইটেল..."
                  className="w-full rounded-md border border-slate-800 bg-[#080C14] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={hookOutro.hookSubtitle}
                  onChange={(e) =>
                    onChangeHookOutro({ hookSubtitle: e.target.value })
                  }
                  placeholder="সাবটাইটেল..."
                  className="w-full rounded-md border border-slate-800 bg-[#080C14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="h-px bg-slate-800/80" />

          {/* Outro Slide Config (Auto-timed) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hookOutro.enableOutro}
                  onChange={(e) =>
                    onChangeHookOutro({ enableOutro: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500 focus:ring-sky-500"
                />
                <span>Outro / Subscribe CTA Card (Auto Timed)</span>
              </label>
              {hookOutro.enableOutro && (
                <button
                  type="button"
                  onClick={() => onJumpToSlide('slide-outro')}
                  className="text-[11px] font-medium text-sky-400 hover:underline cursor-pointer"
                >
                  Preview Outro
                </button>
              )}
            </div>
            {hookOutro.enableOutro && (
              <div className="space-y-2 pl-6">
                <input
                  type="text"
                  value={hookOutro.outroTitle}
                  onChange={(e) =>
                    onChangeHookOutro({ outroTitle: e.target.value })
                  }
                  placeholder="আউটট্রো মেসেজ..."
                  className="w-full rounded-md border border-slate-800 bg-[#080C14] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={hookOutro.outroSubtitle}
                  onChange={(e) =>
                    onChangeHookOutro({ outroSubtitle: e.target.value })
                  }
                  placeholder="চ্যানেল হ্যান্ডেল / কল-টু-অ্যাকশন..."
                  className="w-full rounded-md border border-slate-800 bg-[#080C14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scene List Header with Unlimited Auto-Duration Readout */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-200">Auto Scenes</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{scenes.length} scenes</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-sky-400">
            {formatTotalLength(totalDurationSeconds)}
          </span>
        </div>
        <button
          type="button"
          onClick={onAddScene}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-sky-400" />
          <span>Add Scene</span>
        </button>
      </div>

      {/* Scrollable Live Scene List (Auto-timed, no manual duration sliders) */}
      <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
        {scenes.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-300">কোনো সিন পাওয়া যায়নি।</p>
            <p className="mt-1 text-xs text-slate-500">
              উপরে প্রম্পট বা ডায়লগ লিখে "Build Unlimited Video from Prompt" বাটনে ক্লিক করুন।
            </p>
          </div>
        ) : (
          scenes.map((scene, idx) => {
            const isActive = activeSlideId === scene.id;
            const wordsCount = countWords(scene.text);
            const wordsList = scene.text.split(/\s+/).filter(Boolean);
            const showHighlightEditor = expandedKeywordScene === scene.id;
            const autoDur = calculateSmartDuration(scene.text, speechRate);

            return (
              <div
                key={scene.id}
                className={`p-3.5 transition-colors ${
                  isActive ? 'bg-sky-500/10' : 'hover:bg-slate-900/50'
                }`}
              >
                {/* Row top metadata + controls */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToSlide(scene.id)}
                    className="flex min-w-0 items-center gap-2 text-left text-xs cursor-pointer"
                  >
                    <span
                      className={`font-mono-tabular font-semibold ${
                        isActive ? 'text-sky-400' : 'text-slate-300'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {scene.speaker && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="truncate max-w-[110px] font-medium text-amber-300">
                          {scene.speaker}
                        </span>
                      </>
                    )}
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 font-mono-tabular">
                      {wordsCount}w
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-sky-400 font-mono-tabular">
                      Auto {autoDur.toFixed(1)}s
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKeywordScene(
                          showHighlightEditor ? null : scene.id
                        )
                      }
                      className={`rounded p-1 transition-colors cursor-pointer ${
                        showHighlightEditor
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                      title="শব্দ হাইলাইট করুন"
                      aria-label="Highlight keywords"
                    >
                      <Highlighter className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveScene(idx, -1)}
                      disabled={idx === 0}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                      aria-label="Move scene up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveScene(idx, 1)}
                      disabled={idx === scenes.length - 1}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                      aria-label="Move scene down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteScene(scene.id)}
                      disabled={scenes.length <= 1}
                      className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400 disabled:opacity-30 cursor-pointer"
                      aria-label="Delete scene"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline editable text */}
                <textarea
                  rows={2}
                  value={scene.text}
                  onFocus={() => onJumpToSlide(scene.id)}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    onUpdateScene(scene.id, {
                      text: nextText,
                      keywords: extractKeywordsFromText(nextText),
                      duration: calculateSmartDuration(nextText, speechRate),
                    });
                  }}
                  className="mt-2 w-full resize-none rounded-md border border-slate-800/90 bg-[#080C14] px-2.5 py-2 text-xs leading-relaxed text-slate-100 focus:border-sky-500 focus:outline-none"
                />

                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Visual Graphic</span>
                  <select
                    value={scene.visualLayout || 'auto'}
                    onChange={(e) =>
                      onUpdateScene(scene.id, {
                        visualLayout: e.target.value as SceneVisualLayout,
                      })
                    }
                    className="rounded border border-slate-800 bg-[#080C14] px-2 py-1 text-[11px] text-slate-200 focus:border-sky-500 focus:outline-none"
                    aria-label={`Scene ${idx + 1} visual graphic`}
                  >
                    <option value="auto">Auto Smart Visual</option>
                    <option value="stat-card">KPI Stat Ring</option>
                    <option value="chart-bars">Animated Bar Chart</option>
                    <option value="step-flow">Step Workflow</option>
                    <option value="diagram-nodes">Tech Neural Hub</option>
                    <option value="kinetic-quote">Editorial Quote</option>
                  </select>
                </div>

                {/* Optional quick word-highlight toggle row */}
                {showHighlightEditor && (
                  <div className="mt-2 rounded-md border border-slate-800 bg-[#080C14] p-2">
                    <p className="mb-1.5 text-[11px] text-slate-400">
                      যে শব্দগুলো হাইলাইট করতে চান সেগুলোতে ক্লিক করুন:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {wordsList.map((w, wIdx) => {
                        const isMarked =
                          w.startsWith('*') && w.endsWith('*') && w.length > 2;
                        const clean = stripHighlightMarkers(w);
                        return (
                          <button
                            key={`${scene.id}-w-${wIdx}`}
                            type="button"
                            onClick={() => toggleWordHighlight(scene, wIdx)}
                            className={`rounded px-2 py-0.5 text-xs transition-colors cursor-pointer ${
                              isMarked
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {clean}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
