import { ArrowRight, X } from 'lucide-react';
import { COLOR_THEMES, SCRIPT_TEMPLATES } from '../constants/themes';
import { ScriptTemplate } from '../types/studio';

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (template: ScriptTemplate) => void;
}

export function TemplatesModal({
  open,
  onClose,
  onApplyTemplate,
}: TemplatesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-800 bg-[#0E1422] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2
              id="templates-modal-title"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Script Template Library
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              রেডিমেড বাংলা ও টেক স্ক্রিপ্ট বেছে নিয়ে সাথে সাথে অটো সিন তৈরি করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
            aria-label="Close templates"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid max-h-[72vh] grid-cols-1 gap-4 overflow-y-auto p-6 md:grid-cols-2">
          {SCRIPT_TEMPLATES.map((tpl) => {
            const palette = COLOR_THEMES[tpl.recommendedTheme];
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#12192A] p-4 hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span
                      className="font-medium"
                      style={{ color: palette.accentBright }}
                    >
                      {tpl.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {tpl.recommendedAspect}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{palette.name}</span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-semibold text-slate-100">
                    {tpl.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {tpl.summary}
                  </p>

                  <div className="mt-3 rounded-md border border-slate-800/80 bg-[#0A0F1A] p-2.5 text-xs leading-relaxed text-slate-300 line-clamp-3">
                    {tpl.script}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(tpl);
                    onClose();
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-sky-500 hover:text-slate-950 transition-colors cursor-pointer"
                >
                  <span>Load Template & Generate Scenes</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
