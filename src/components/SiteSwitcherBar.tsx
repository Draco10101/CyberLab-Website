import type { SiteId } from '../utils/portalLogic';

interface SiteSwitcherBarProps {
  activeSite: SiteId;
  onSelectSite: (site: SiteId) => void;
  variant: 'light' | 'dark';
}

export function SiteSwitcherBar({ activeSite, onSelectSite, variant }: SiteSwitcherBarProps) {
  const isLight = variant === 'light';

  return (
    <div
      role="tablist"
      aria-label="Portal Site Switcher"
      className={`inline-flex flex-wrap items-center gap-1 rounded-lg border p-1 ${
        isLight
          ? 'border-slate-200 bg-slate-100'
          : 'border-slate-800 bg-slate-900'
      }`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeSite === 'rocks'}
        onClick={() => onSelectSite('rocks')}
        className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
          activeSite === 'rocks'
            ? isLight
              ? 'bg-white text-slate-900 shadow-xs focus-visible:outline-blue-700'
              : 'bg-sky-500 text-slate-950 focus-visible:outline-sky-400'
            : isLight
            ? 'text-slate-600 hover:text-slate-900 focus-visible:outline-blue-700'
            : 'text-slate-400 hover:text-slate-100 focus-visible:outline-sky-400'
        }`}
      >
        Site 1: Rocks Computers
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeSite === 'draco'}
        onClick={() => onSelectSite('draco')}
        className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
          activeSite === 'draco'
            ? isLight
              ? 'bg-slate-900 text-white shadow-xs focus-visible:outline-blue-700'
              : 'bg-sky-500 text-slate-950 focus-visible:outline-sky-400'
            : isLight
            ? 'text-slate-600 hover:text-slate-900 focus-visible:outline-blue-700'
            : 'text-slate-400 hover:text-slate-100 focus-visible:outline-sky-400'
        }`}
      >
        Site 2: Draco Cyber Lab
      </button>
    </div>
  );
}
