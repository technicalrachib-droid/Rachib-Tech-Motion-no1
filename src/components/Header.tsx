import { Film } from 'lucide-react';

export type ActiveModal = 'none' | 'templates' | 'projects' | 'guide' | 'install';

interface HeaderProps {
  onOpenModal: (modal: ActiveModal) => void;
  onTriggerExport: () => void;
  isExporting: boolean;
}

export function Header({
  onOpenModal,
  onTriggerExport,
  isExporting,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#080C14]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-5 py-3.5">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            onOpenModal('none');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-sky-400 transition-colors"
        >
          Rachib Tech Motion
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-4 md:gap-7 overflow-x-auto text-xs md:text-sm font-medium text-slate-400">
          <button
            type="button"
            onClick={() => onOpenModal('none')}
            className="text-slate-100 hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('templates')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('projects')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Saved Projects
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('guide')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            User Guide
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('install')}
            className="hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Install App
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onTriggerExport}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExporting ? 'Rendering...' : 'Export Video'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
