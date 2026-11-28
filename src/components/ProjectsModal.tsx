import { FolderOpen, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { StudioProjectState } from '../types/studio';

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  currentProject: StudioProjectState;
  savedProjects: StudioProjectState[];
  onSaveCurrent: (name: string) => void;
  onLoadProject: (project: StudioProjectState) => void;
  onDeleteProject: (id: string) => void;
  onCreateNew: () => void;
}

export function ProjectsModal({
  open,
  onClose,
  currentProject,
  savedProjects,
  onSaveCurrent,
  onLoadProject,
  onDeleteProject,
  onCreateNew,
}: ProjectsModalProps) {
  const [saveName, setSaveName] = useState(currentProject.name);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-[#0E1422] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2
              id="projects-modal-title"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Saved Projects (LocalStorage)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              ব্রাউজারেই স্ক্রিপ্ট ও সব সেটিংস সেভ করে রাখুন, সম্পূর্ণ ফ্রিতে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
            aria-label="Close saved projects"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Save current project form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveCurrent(saveName || currentProject.name);
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="প্রজেক্টের নাম লিখুন..."
              className="flex-1 rounded-lg border border-slate-700 bg-[#090D16] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Project</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onCreateNew();
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Blank</span>
            </button>
          </form>

          {/* Saved list */}
          <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
            {savedProjects.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 py-10 text-center">
                <p className="text-sm text-slate-300">
                  এখনো কোনো প্রজেক্ট সেভ করা হয়নি।
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  উপরের বক্সে নাম দিয়ে "Save Project" বাটনে ক্লিক করুন।
                </p>
              </div>
            ) : (
              savedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#12192A] px-4 py-3 hover:border-slate-700 transition-colors"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-100">
                      {proj.name}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                      <span>{proj.aspectRatio}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.scenes.length} scenes</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProject(proj);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-sky-500 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>Load</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors cursor-pointer"
                      aria-label={`Delete ${proj.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
