import { useState } from 'react';
import { HardDrive, Menu, X } from 'lucide-react';
import type { SiteId } from '../utils/portalLogic';

interface NavLinkItem {
  label: string;
  href: string;
}

interface PortalHeaderProps {
  activeSite: SiteId;
  onSelectSite: (site: SiteId) => void;
  onOpenDrive: () => void;
}

const ROCKS_LINKS: NavLinkItem[] = [
  { label: 'Identity', href: '#rc-identity' },
  { label: 'Services', href: '#rc-services' },
  { label: 'Hardware', href: '#rc-hardware' },
  { label: 'Contact', href: '#rc-contact' },
];

const DRACO_LINKS: NavLinkItem[] = [
  { label: 'Repositories', href: '#draco-repos' },
  { label: 'Metrics', href: '#draco-metrics' },
  { label: 'Inspector', href: '#draco-inspector' },
  { label: 'CLI Builder', href: '#draco-cli' },
];

export function PortalHeader({ activeSite, onSelectSite, onOpenDrive }: PortalHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDraco = activeSite === 'draco';
  const navLinks = isDraco ? DRACO_LINKS : ROCKS_LINKS;
  const brandTitle = isDraco ? 'Draco Cyber Lab' : 'Rocks Computers';

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        isDraco
          ? 'border-slate-800 bg-slate-950/95 text-slate-100 backdrop-blur-sm'
          : 'border-slate-200 bg-white/95 text-slate-900 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="whitespace-nowrap shrink-0 font-[var(--font-display)] text-base font-bold tracking-tight sm:text-lg"
        >
          {brandTitle}
        </a>

        {/* Zone 2: 4 concise single-line nav links + quick alternate-site link */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {navLinks.map((link) => {
            const isExternal = link.href.startsWith('http');
            return (
              <a
                key={link.label}
                href={link.href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 hover:underline underline-offset-4 ${
                  isDraco
                    ? 'text-slate-300 hover:text-sky-400'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectSite(isDraco ? 'rocks' : 'draco')}
            className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 hover:underline underline-offset-4 ${
              isDraco
                ? 'text-sky-400 hover:text-sky-300'
                : 'text-blue-700 hover:text-blue-900'
            }`}
          >
            {isDraco ? 'Rocks Computers' : 'Draco Cyber Lab'}
          </button>
        </nav>

        {/* Zone 3: Google Drive access + primary action + mobile menu button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDrive}
            className={`hidden sm:inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
              isDraco
                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500 hover:text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            Google Drive
          </button>

          {isDraco ? (
            <a
              href="#draco-cli"
              className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors duration-150 hover:bg-sky-400"
            >
              Clone Repositories
            </a>
          ) : (
            <a
              href="#rc-contact"
              className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-800"
            >
              Request Support
            </a>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border md:hidden ${
              isDraco
                ? 'border-slate-800 text-slate-200 hover:bg-slate-900'
                : 'border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className={`border-t px-4 py-4 md:hidden ${
            isDraco
              ? 'border-slate-800 bg-slate-950 text-slate-200'
              : 'border-slate-200 bg-white text-slate-800'
          }`}
        >
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => {
              const isExternal = link.href.startsWith('http');
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  onClick={handleNavClick}
                  className="py-1.5 text-sm font-medium"
                >
                  {link.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onSelectSite(isDraco ? 'rocks' : 'draco');
                setMobileMenuOpen(false);
              }}
              className={`py-1.5 text-left text-sm font-semibold ${
                isDraco ? 'text-sky-400' : 'text-blue-700'
              }`}
            >
              Switch to {isDraco ? 'Rocks Computers' : 'Draco Cyber Lab'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDrive();
              }}
              className={`mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold ${
                isDraco
                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                  : 'border-slate-300 bg-slate-50 text-slate-900'
              }`}
            >
              <HardDrive className="h-4 w-4" aria-hidden="true" />
              Google Drive Workspace
            </button>
            <a
              href={isDraco ? '#draco-cli' : '#rc-contact'}
              onClick={handleNavClick}
              className={`mt-1 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold ${
                isDraco ? 'bg-sky-500 text-slate-950' : 'bg-blue-700 text-white'
              }`}
            >
              {isDraco ? 'Clone Repositories' : 'Request Support'}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
