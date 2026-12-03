import { useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  Music,
  Pause,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PERSONAL_PROFILE } from '../data/portfolioData';
import { resolvePublicAsset } from '../utils/assetUrl';
import { computePortraitTilt } from '../utils/interactiveUi';

interface HeroSectionProps {
  musicPlaying: boolean;
  muted: boolean;
  volume: number;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onOpenTerminal: () => void;
  onPulse3d?: () => void;
}

const PRIMARY_PORTRAIT_SRC = resolvePublicAsset('assets/aistudio/kaif_ali___26502dfe.png');
const PORTRAIT_WEBP_800 = resolvePublicAsset('assets/optimized/kaif-portrait-800w.webp');
const PORTRAIT_WEBP_1365 = resolvePublicAsset('assets/optimized/kaif-portrait-1365w.webp');

const PERIMETER_MOTES = [
  { top: '22%', left: '4.5%', delay: '0s', crimson: true },
  { top: '26%', right: '4.5%', delay: '0.8s', crimson: false },
  { top: '52%', left: '3.5%', delay: '1.5s', crimson: false },
  { top: '58%', right: '4%', delay: '2.1s', crimson: true },
  { bottom: '20%', left: '5%', delay: '1.1s', crimson: true },
  { bottom: '22%', right: '5.5%', delay: '0.4s', crimson: false },
];

export function HeroSection({
  musicPlaying,
  muted,
  volume,
  onToggleMusic,
  onToggleMute,
  onVolumeChange,
  onOpenTerminal,
  onPulse3d,
}: HeroSectionProps) {
  const [portraitFailed, setPortraitFailed] = useState<boolean>(false);
  const [portraitHovered, setPortraitHovered] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleImageError = () => {
    setPortraitFailed(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const stage = stageRef.current;
    if (!stage) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = document.documentElement.dataset.input === 'touch';

    const rect = stage.getBoundingClientRect();
    const nx = rect.width > 0 ? (e.clientX - rect.left) / rect.width - 0.5 : 0;
    const ny = rect.height > 0 ? (e.clientY - rect.top) / rect.height - 0.5 : 0;
    const next = computePortraitTilt({ nx, ny, reducedMotion, isTouch });

    stage.style.setProperty('--rx', `${next.rx}deg`);
    stage.style.setProperty('--ry', `${next.ry}deg`);
    stage.style.setProperty('--aura-x', `${next.auraX}%`);
    stage.style.setProperty('--aura-y', `${next.auraY}%`);
    if (!portraitHovered) setPortraitHovered(true);
  };

  const handlePointerLeave = () => {
    const stage = stageRef.current;
    if (stage) {
      stage.style.setProperty('--rx', '0deg');
      stage.style.setProperty('--ry', '0deg');
      stage.style.setProperty('--aura-x', '50%');
      stage.style.setProperty('--aura-y', '44%');
    }
    setPortraitHovered(false);
  };

  return (
    <section
      id="hero"
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
        {/* Left column: Typographic focal hierarchy */}
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.11em] sm:tracking-[0.13em] uppercase text-zinc-400">
              <span>{PERSONAL_PROFILE.brand}</span>
              <span aria-hidden="true" className="mx-2 text-red-600">
                /
              </span>
              <span>{PERSONAL_PROFILE.role}</span>
            </p>

            <h1 className="mt-6 font-[family-name:var(--font-display)] text-[clamp(2.2rem,4.1vw,3.65rem)] font-extrabold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
              Building ideas.{' '}
              <span className="text-zinc-300">Creating experiences.</span>{' '}
              <span className="text-red-500">Beyond the screen.</span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
              {PERSONAL_PROFILE.intro}
            </p>

            <p className="mt-4 text-sm font-medium text-zinc-400 italic">
              “{PERSONAL_PROFILE.tagline}”
            </p>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#projects"
              data-magnetic
              data-sfx="cta"
              className="neon-btn-cta group inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <span>Explore My Work</span>
              <ArrowDownRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>

            <a
              href="#contact"
              data-magnetic
              data-sfx="control"
              className="neon-btn group inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-zinc-100 border border-white/20 bg-zinc-950/90 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <span>Contact Me</span>
              <ArrowRight className="w-4 h-4 text-red-500 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
          </div>
        </div>

        {/* Right column: Futuristic Multi-Layer 3D Portrait Showcase */}
        <div className="lg:col-span-6 flex flex-col">
          <div
            ref={stageRef}
            className="neon-3d-stage relative w-full py-2 sm:px-2"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {/* Ambient crimson energy halo behind frame (pointer-reactive on desktop) */}
            <div
              aria-hidden="true"
              className="absolute -inset-4 pointer-events-none transition-opacity duration-300"
              style={{
                opacity: portraitHovered ? 0.95 : 0.65,
                background:
                  'radial-gradient(320px circle at var(--aura-x) var(--aura-y), rgba(220, 38, 38, 0.34), rgba(153, 27, 27, 0.14) 44%, transparent 74%)',
              }}
            />

            {/* Interactive 3D Frame Assembly */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Kaif Ali 3D portrait showcase — click to pulse background scene"
              onClick={() => onPulse3d?.()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPulse3d?.();
                }
              }}
              data-sfx="3d"
              data-spotlight
              data-testid="hero-portrait-showcase"
              className="neon-3d-frame group relative w-full aspect-[4/3.7] sm:aspect-[16/12] lg:aspect-[11/9.6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              {/* Layer 0 (Rear depth): Asymmetric offset brushed-graphite stabilizer plate */}
              <div
                aria-hidden="true"
                className="portrait-chamfer-chassis hidden sm:block absolute inset-0 translate-x-2.5 translate-y-2.5 pointer-events-none border border-white/15 bg-gradient-to-br from-zinc-700/25 via-zinc-900/60 to-red-950/35 transition-transform duration-300 group-hover:translate-x-3.5 group-hover:translate-y-3.5"
                style={{ transform: 'translateZ(-24px)' }}
              />

              {/* Layer 1 (Primary chassis): Metallic chrome edge housing the chamfered portrait viewport */}
              <div
                className="portrait-chamfer-chassis relative w-full h-full p-[1.5px] transition-all duration-300"
                style={{
                  background: portraitHovered
                    ? 'linear-gradient(135deg, rgba(244,244,246,0.72) 0%, rgba(161,161,170,0.28) 38%, rgba(220,38,38,0.85) 100%)'
                    : 'linear-gradient(135deg, rgba(244,244,246,0.42) 0%, rgba(113,113,122,0.18) 44%, rgba(185,28,28,0.52) 100%)',
                }}
              >
                <div className="spotlight-surface portrait-chamfer-inner relative w-full h-full bg-[#040406] overflow-hidden">
                  {/* Reactive crimson backlit aura behind Kaif (keeps natural face clarity) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                    style={{
                      background:
                        'radial-gradient(280px circle at var(--aura-x) var(--aura-y), rgba(220, 38, 38, 0.3), rgba(24, 10, 14, 0.32) 48%, rgba(4, 4, 6, 0.96) 86%)',
                    }}
                  />

                  {/* Subtle architectural grid strictly in outer dark space */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none opacity-25"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
                      backgroundSize: '44px 44px',
                      maskImage:
                        'radial-gradient(ellipse 64% 66% at 50% 42%, transparent 45%, black 100%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 64% 66% at 50% 42%, transparent 45%, black 100%)',
                    }}
                  />

                  {!portraitFailed ? (
                    <>
                      <picture className="relative z-10 block w-full h-full">
                        <source
                          type="image/webp"
                          srcSet={`${PORTRAIT_WEBP_800} 800w, ${PORTRAIT_WEBP_1365} 1365w`}
                          sizes="(max-width: 1024px) 92vw, 540px"
                        />
                        <img
                          src={PRIMARY_PORTRAIT_SRC}
                          alt="Kaif Ali — Student and AI-Assisted Web & App Developer"
                          title="Kaif Ali — Student | AI-Assisted Web & App Development"
                          width={1365}
                          height={768}
                          decoding="async"
                          fetchPriority="high"
                          referrerPolicy="no-referrer"
                          onError={handleImageError}
                          className="w-full h-full object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </picture>
                      {/* Edge-only obsidian vignette leaving Kaif's face 100% clear */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 z-20 pointer-events-none"
                        style={{
                          background:
                            'radial-gradient(ellipse 80% 84% at 50% 41%, transparent 60%, rgba(4,4,6,0.68) 87%, rgba(4,4,6,0.98) 100%)',
                        }}
                      />
                      {/* Subtle crimson rim sweep along outer edges */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-20 z-20 pointer-events-none bg-gradient-to-r from-red-900/35 to-transparent"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-20 z-20 pointer-events-none bg-gradient-to-t from-[#040406]/90 via-[#040406]/35 to-transparent"
                      />
                    </>
                  ) : (
                    <div
                      data-testid="portrait-monolith-fallback"
                      className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center"
                    >
                      <div className="w-24 h-24 border border-white/20 bg-zinc-950 flex items-center justify-center mb-5 relative">
                        <span className="font-[family-name:var(--font-display)] text-4xl font-extrabold chrome-wordmark">
                          K
                        </span>
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-px inset-x-4 h-[2px] bg-red-600"
                        />
                      </div>
                      <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                        KAIF
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">Creative Developer</p>
                    </div>
                  )}

                  {/* Light sweep shimmer across showcase surface on hover */}
                  <div
                    aria-hidden="true"
                    className="portrait-sheen-sweep absolute inset-0 z-20 pointer-events-none"
                  />

                  {/* Hair-thin futuristic ambient scan line */}
                  <div
                    aria-hidden="true"
                    className="portrait-scan-line absolute inset-x-0 top-0 h-[1px] z-20 pointer-events-none bg-gradient-to-r from-transparent via-red-500/45 to-transparent"
                  />

                  {/* Subtle perimeter particles strictly outside the center portrait face */}
                  {PERIMETER_MOTES.map((mote, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={`perimeter-mote absolute w-1 h-1 z-20 pointer-events-none ${
                        mote.crimson
                          ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]'
                          : 'bg-zinc-300/80 shadow-[0_0_6px_rgba(244,244,246,0.5)]'
                      }`}
                      style={{
                        top: mote.top,
                        bottom: mote.bottom,
                        left: mote.left,
                        right: mote.right,
                        animationDelay: mote.delay,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Layer 2 (Foreground 3D HUD Framing): Precision crimson brackets, metallic ticks & KAIF mark */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 pointer-events-none z-30"
                style={{ transform: 'translateZ(24px)' }}
              >
                {/* Illuminated blood-red asymmetric brackets */}
                <span className="absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-red-500/85 shadow-[-2px_-2px_10px_rgba(220,38,38,0.35)] transition-all duration-200 group-hover:w-6 group-hover:h-6 group-hover:border-red-400" />
                <span className="absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-red-500/85 shadow-[2px_2px_10px_rgba(220,38,38,0.35)] transition-all duration-200 group-hover:w-6 group-hover:h-6 group-hover:border-red-400" />

                {/* Metallic chrome secondary corners */}
                <span className="absolute top-3 right-3 w-4 h-4 border-t border-r border-zinc-300/55 transition-colors duration-200 group-hover:border-white" />
                <span className="absolute bottom-3 left-3 w-4 h-4 border-b border-l border-zinc-300/55 transition-colors duration-200 group-hover:border-white" />

                {/* Thin edge measurement hairlines */}
                <span className="absolute top-1/2 -left-1.5 w-3 h-px bg-red-600/75" />
                <span className="absolute top-1/2 -right-1.5 w-3 h-px bg-zinc-400/55" />
              </div>

              {/* Mobile-clean foreground corner accents without extra 3D transform overhead */}
              <div aria-hidden="true" className="sm:hidden absolute inset-0 pointer-events-none z-30">
                <span className="absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-red-500/85" />
                <span className="absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-red-500/85" />
                <span className="absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-zinc-300/50" />
                <span className="absolute bottom-3 left-3 w-3.5 h-3.5 border-b border-l border-zinc-300/50" />
              </div>

              {/* Minimal lower-corner identity strip (completely clear of face) */}
              <div
                aria-hidden="true"
                className="absolute bottom-4 left-5 z-30 pointer-events-none flex items-center gap-2.5"
              >
                <span className="w-4 h-[2px] bg-red-600" />
                <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-[0.26em] chrome-wordmark">
                  KAIF
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width orientation & sound control bar below the hero split */}
      <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center text-xs text-zinc-400">
        <div className="lg:col-span-3">
          <span className="block text-zinc-200 font-semibold">Education Track</span>
          <span className="mt-1 block">Diploma in CME · Audisankara</span>
        </div>
        <div className="lg:col-span-3">
          <span className="block text-zinc-200 font-semibold">Spoken Languages</span>
          <span className="mt-1 block">English · Hindi · Urdu</span>
        </div>
        <div className="lg:col-span-6 flex flex-wrap lg:justify-end items-center gap-2.5">
          <button
            type="button"
            data-magnetic
            data-sfx="control"
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Pause ambient music' : 'Play ambient music'}
            aria-pressed={musicPlaying}
            className={`neon-btn group inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium border whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
              musicPlaying
                ? 'text-white border-red-600 bg-red-950/40'
                : 'text-zinc-200 border-white/15 bg-[#0B0C10] hover:text-white'
            }`}
          >
            {musicPlaying ? (
              <Pause className="w-3.5 h-3.5 text-red-400 transition-transform duration-200 group-hover:scale-110" />
            ) : (
              <Music className="w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 group-hover:scale-110 group-hover:text-red-400" />
            )}
            <span>{musicPlaying ? 'Audio Enabled · Pause' : 'Enable Ambient Audio'}</span>
          </button>

          <button
            type="button"
            data-magnetic
            data-sfx="control"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            className="neon-btn group inline-flex items-center justify-center w-10 h-10 text-zinc-300 border border-white/15 bg-[#0B0C10] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-red-400 transition-transform duration-200 group-hover:scale-110" />
            ) : (
              <Volume2 className="w-4 h-4 text-zinc-200 transition-transform duration-200 group-hover:scale-110 group-hover:text-red-400" />
            )}
          </button>

          <label className="neon-control-pill inline-flex items-center gap-2 px-3 py-2 min-h-[40px] border border-white/15 bg-[#0B0C10] text-zinc-400">
            <span className="text-[11px] font-mono tabular-nums w-8 text-right text-zinc-300">
              {muted ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Ambient audio volume"
              className="w-20 accent-red-600 cursor-pointer"
            />
          </label>

          <button
            type="button"
            data-magnetic
            data-sfx="control"
            onClick={onOpenTerminal}
            aria-label="Open developer terminal"
            className="neon-btn group inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-mono text-zinc-200 border border-white/15 bg-[#0B0C10] hover:text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <Terminal className="w-3.5 h-3.5 text-red-500 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
            <span>CLI</span>
          </button>
        </div>
      </div>
    </section>
  );
}
