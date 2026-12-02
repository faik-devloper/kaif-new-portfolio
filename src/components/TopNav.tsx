import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface TopNavProps {
  scrollPercent: number;
}

const NAV_ITEMS = [
  { label: 'About', href: '#about' },
  { label: 'Journey', href: '#journey' },
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
  { label: 'Certificates', href: '#certificates' },
];

export function TopNav({ scrollPercent }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#060608]/95 border-b border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#hero"
          data-sfx="nav"
          className="neon-nav-link font-[family-name:var(--font-display)] text-lg font-extrabold tracking-[0.16em] chrome-wordmark whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          KAIF
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-sfx="nav"
              className="neon-nav-link text-sm font-medium text-zinc-400 py-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contact"
            data-magnetic
            data-sfx="cta"
            className="neon-btn-cta hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide text-white border border-red-600/50 bg-red-700 hover:bg-red-600 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <span>Contact Me</span>
          </a>

          <button
            type="button"
            data-sfx="control"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="neon-btn md:hidden inline-flex items-center justify-center w-11 h-11 text-zinc-200 border border-white/15 bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Scroll progress indicator hairline */}
      <div className="h-[2px] w-full bg-white/5" aria-hidden="true">
        <div
          className="h-full bg-red-600 transition-[width] duration-75"
          style={{ width: `${Math.min(100, Math.max(0, scrollPercent))}%` }}
        />
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-white/10 bg-[#08090C] px-5 py-4 flex flex-col gap-2"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-sfx="nav"
              onClick={() => setMobileOpen(false)}
              className="neon-nav-link py-3 px-2 text-sm font-medium text-zinc-300 hover:text-white active:bg-red-950/35 border-b border-white/5 last:border-b-0 transition-colors"
            >
              {item.label}
            </a>
          ))}
          <a
            href="#contact"
            data-sfx="cta"
            onClick={() => setMobileOpen(false)}
            className="neon-btn-cta mt-2 inline-flex items-center justify-center py-3 px-4 text-sm font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600"
          >
            <span>Contact Me</span>
          </a>
        </nav>
      )}
    </header>
  );
}
