import { ArrowUpRight, Compass, Cpu, Gamepad2, Globe, Layers, Sparkles } from 'lucide-react';
import { resolvePublicAsset } from '../utils/assetUrl';

const FAIKNEXUS_WEBSITE_URL = 'https://faiknexus.web.app';

const FOCUS_AREAS = [
  {
    label: 'Digital Projects',
    description: 'End-to-end builds crafted from concept to launch.',
    icon: Layers,
  },
  {
    label: 'Web Applications',
    description: 'Responsive, modern software built for everyday use.',
    icon: Globe,
  },
  {
    label: 'Games',
    description: 'Interactive experiences blending physics, visuals, and play.',
    icon: Gamepad2,
  },
  {
    label: 'Innovative Solutions',
    description: 'Practical technology addressing real-world challenges.',
    icon: Sparkles,
  },
  {
    label: 'Future Tech Initiatives',
    description: 'Exploration across emerging tools and digital ecosystems.',
    icon: Cpu,
  },
];

export function FaiknexusSection() {
  return (
    <section
      id="faiknexus"
      aria-labelledby="faiknexus-heading"
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-16 scroll-mt-24 border-t border-white/10"
    >
      <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">08. Venture</p>
          <h2
            id="faiknexus-heading"
            className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]"
          >
            FAIKNEXUS
          </h2>
          <p className="mt-2 text-sm sm:text-base font-medium tracking-wide text-zinc-300">
            &ldquo;Where Ideas Connect&rdquo;
          </p>
        </div>

        <p className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 text-xs font-mono tracking-wider uppercase text-zinc-300 border border-white/12 bg-[#0B0C10]/90">
          <Compass className="w-3.5 h-3.5 text-red-500 shrink-0" aria-hidden="true" />
          <span>Founded by Kaif Ali</span>
        </p>
      </div>

      <div
        data-spotlight
        className="spotlight-surface relative bg-[#0B0C10]/95 border border-white/12 p-6 sm:p-8 lg:p-10"
      >
        {/* Subtle corner brackets matching the portfolio's existing technical frame style */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-zinc-400/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-zinc-400/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b border-l border-red-500/55"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-red-500/55"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Brand Emblem Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-6 sm:py-8 px-4 border border-white/10 bg-[#06070B]/90">
            <div className="relative w-full max-w-[260px] sm:max-w-[300px] aspect-square flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-sky-500/12 via-violet-500/10 to-red-500/10 blur-2xl"
              />
              <img
                src={resolvePublicAsset('assets/aistudio/faiknexus-emblem.png')}
                alt="FAIKNEXUS official emblem — Where Ideas Connect"
                width={1254}
                height={1254}
                loading="lazy"
                decoding="async"
                className="relative z-10 w-full h-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
              />
            </div>
            <p className="mt-2 text-xs font-mono tracking-[0.18em] uppercase text-zinc-400 text-center">
              faiknexus.web.app
            </p>
          </div>

          {/* Brand Story, Vision & CTA */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                A Technology Ecosystem for Meaningful Digital Products
              </h3>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                FAIKNEXUS is a technology-focused brand founded by Kaif Ali, dedicated to turning
                creative concepts into purposeful software, interactive games, and modern web
                experiences.
              </p>
              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-mono tracking-[0.18em] uppercase text-red-400">
                  Vision
                </p>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  To build a technology ecosystem where creative ideas connect with technology and
                  evolve into meaningful digital products — spanning digital projects, web
                  applications, games, innovative solutions, and future technology initiatives.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={FAIKNEXUS_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                data-sfx="cta"
                className="neon-btn-cta group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <span>Visit Official Website</span>
                <ArrowUpRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <span className="text-xs text-zinc-500">
                Opens in a new tab · Founded by Kaif Ali
              </span>
            </div>
          </div>
        </div>

        {/* Core Focus Areas */}
        <div className="relative z-10 mt-8 pt-8 border-t border-white/10">
          <p className="text-xs font-mono tracking-[0.18em] uppercase text-zinc-400 mb-5">
            Core Focus Areas
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {FOCUS_AREAS.map((area) => {
              const Icon = area.icon;
              return (
                <li
                  key={area.label}
                  className="border border-white/10 bg-[#07080B]/85 p-4 flex flex-col gap-2.5 transition-colors duration-200 hover:border-red-500/45"
                >
                  <Icon className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
                  <div>
                    <h4 className="font-[family-name:var(--font-display)] text-sm font-semibold text-zinc-100">
                      {area.label}
                    </h4>
                    <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                      {area.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
