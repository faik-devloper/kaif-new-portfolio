import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { ExternalLink, Lock, AlertCircle, Play, Pause, Monitor, Video } from 'lucide-react';
import {
  FEATURED_PROJECTS,
  OTHER_PROJECTS,
  UPCOMING_PROJECTS,
  type OtherProject,
} from '../data/portfolioData';
import { resolvePublicAsset } from '../utils/assetUrl';

type ProjectFilter = 'All' | 'Game' | 'Prototype' | 'Application';

const APEX_VELOCITY_VIDEO_SRC = resolvePublicAsset(
  'assets/optimized/apex-velocity-web.mp4',
);
const APEX_VELOCITY_ORIGINAL_VIDEO_SRC = resolvePublicAsset(
  'assets/aistudio/Apex_Velocity___3D_Circuit_Car_Racing_2026-12-02_05-20-25_c68aec74.mp4',
);
const APEX_VELOCITY_POSTER_WEBP = resolvePublicAsset(
  'assets/optimized/apex-velocity-poster.webp',
);
const APEX_VELOCITY_POSTER_JPG = resolvePublicAsset(
  'assets/optimized/apex-velocity-poster.jpg',
);

const FEATURED_SCREENSHOTS: Record<
  'math' | 'archive',
  {
    src: string;
    webpSrcSet: string;
    alt: string;
    width: number;
    height: number;
  }
> = {
  math: {
    src: resolvePublicAsset('assets/aistudio/image_94acb4b9.png'),
    webpSrcSet: `${resolvePublicAsset('assets/optimized/smart-math-800w.webp')} 800w, ${resolvePublicAsset('assets/optimized/smart-math-1302w.webp')} 1302w`,
    alt: 'Smart Math Solver web interface screenshot showing Smart Solver, Direct Answer, Full Explanation, and Math Keyboard controls',
    width: 1302,
    height: 970,
  },
  archive: {
    src: resolvePublicAsset('assets/aistudio/image_a5034b34.png'),
    webpSrcSet: `${resolvePublicAsset('assets/optimized/previous-portfolio-800w.webp')} 800w, ${resolvePublicAsset('assets/optimized/previous-portfolio-1280w.webp')} 1280w`,
    alt: 'Kaif Ali previous portfolio website screenshot showing dark crimson theme, navigation, and Contact section',
    width: 1920,
    height: 1080,
  },
};

function SmartMathInteractiveWidget() {
  const [decimalInput, setDecimalInput] = useState('42');
  const parsed = useMemo(() => {
    const clean = decimalInput.replace(/[^0-9]/g, '');
    if (!clean) return null;
    const num = Number.parseInt(clean, 10);
    if (!Number.isSafeInteger(num) || num > 999999) return null;
    return {
      dec: num.toString(10),
      bin: num.toString(2),
      oct: num.toString(8),
      hex: num.toString(16).toUpperCase(),
    };
  }, [decimalInput]);

  return (
    <div className="bg-[#07080B] border border-white/10 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="math-preview-dec" className="text-xs font-medium text-zinc-300">
          Interactive Base Preview (Decimal Input)
        </label>
        <input
          id="math-preview-dec"
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={decimalInput}
          onChange={(e) => setDecimalInput(e.target.value)}
          className="w-24 px-2.5 py-1 text-right font-mono text-sm text-white bg-zinc-900 border border-white/15 focus:outline-none focus:border-red-600 tabular-nums"
        />
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
        <div className="bg-zinc-950 border border-white/8 p-2">
          <span className="block text-[10px] text-zinc-500">BIN</span>
          <span className="text-zinc-100 break-all">{parsed ? parsed.bin : '—'}</span>
        </div>
        <div className="bg-zinc-950 border border-white/8 p-2">
          <span className="block text-[10px] text-zinc-500">OCT</span>
          <span className="text-zinc-100">{parsed ? parsed.oct : '—'}</span>
        </div>
        <div className="bg-zinc-950 border border-white/8 p-2">
          <span className="block text-[10px] text-zinc-500">HEX</span>
          <span className="text-red-400">{parsed ? `0x${parsed.hex}` : '—'}</span>
        </div>
      </div>
    </div>
  );
}

function ApexVelocityMedia() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userPausedRef = useRef(false);
  const inViewRef = useRef(false);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [hasLoadedFrame, setHasLoadedFrame] = useState(false);
  const [videoSrc, setVideoSrc] = useState(APEX_VELOCITY_VIDEO_SRC);
  const [usedFallbackSrc, setUsedFallbackSrc] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [hasError, setHasError] = useState(false);

  const attemptPlay = () => {
    const video = videoRef.current;
    if (!video || userPausedRef.current || hasError) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    } else {
      setIsPlaying(!video.paused);
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting) {
            setShouldLoadVideo(true);
            const video = videoRef.current;
            if (video && !userPausedRef.current && video.paused) {
              attemptPlay();
            }
          } else {
            const video = videoRef.current;
            if (video && !video.paused) {
              video.pause();
            }
          }
        }
      },
      { rootMargin: '200px 0px', threshold: 0.08 },
    );
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!shouldLoadVideo || !video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    if (inViewRef.current && !userPausedRef.current && video.paused) {
      attemptPlay();
    }
  }, [shouldLoadVideo, videoSrc]);

  const handleTogglePlayback = (e: MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (!shouldLoadVideo) {
      userPausedRef.current = false;
      setShouldLoadVideo(true);
      window.requestAnimationFrame(() => {
        attemptPlay();
      });
      return;
    }

    if (video.paused) {
      userPausedRef.current = false;
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setAutoplayBlocked(false);
          })
          .catch(() => {
            setIsPlaying(false);
            setAutoplayBlocked(true);
          });
      } else {
        setIsPlaying(!video.paused);
      }
    } else {
      userPausedRef.current = true;
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleVideoError = () => {
    if (!usedFallbackSrc) {
      setUsedFallbackSrc(true);
      setVideoSrc(APEX_VELOCITY_ORIGINAL_VIDEO_SRC);
      return;
    }
    setHasError(true);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-[#07080B] border border-white/10 overflow-hidden"
    >
      {!hasError ? (
        <>
          {/* Lightweight lazy poster preview shown until video decodes its first frame */}
          <picture
            aria-hidden={hasLoadedFrame}
            className={`absolute inset-0 z-[11] pointer-events-none transition-opacity duration-300 ${
              hasLoadedFrame ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <source srcSet={APEX_VELOCITY_POSTER_WEBP} type="image/webp" />
            <img
              src={APEX_VELOCITY_POSTER_JPG}
              alt="Apex Velocity 3D circuit car racing gameplay preview by Kaif Ali"
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </picture>

          <video
            ref={videoRef}
            src={shouldLoadVideo ? videoSrc : undefined}
            muted
            loop
            playsInline
            preload={shouldLoadVideo ? 'metadata' : 'none'}
            aria-label="Apex Velocity real 3D circuit car racing gameplay preview"
            onClick={handleTogglePlayback}
            onLoadedData={() => {
              setHasLoadedFrame(true);
              if (inViewRef.current && !userPausedRef.current && videoRef.current?.paused) {
                attemptPlay();
              }
            }}
            onCanPlay={() => {
              setHasLoadedFrame(true);
              if (inViewRef.current && !userPausedRef.current && videoRef.current?.paused) {
                attemptPlay();
              }
            }}
            onPlaying={() => {
              setHasLoadedFrame(true);
              setIsPlaying(true);
              setAutoplayBlocked(false);
            }}
            onPause={() => setIsPlaying(false)}
            onError={handleVideoError}
            className="relative z-10 w-full h-full object-cover cursor-pointer transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />

          {/* Subtle cinematic vignette overlay that preserves gameplay visibility and pointer access */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/60 via-transparent to-black/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 ring-1 ring-inset ring-white/10"
          />

          {!isPlaying && autoplayBlocked && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <button
                type="button"
                data-magnetic
                data-sfx="control"
                onClick={handleTogglePlayback}
                aria-label="Play Apex Velocity gameplay video"
                className="neon-btn pointer-events-auto inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-black/85 backdrop-blur-md border border-red-500/70 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <Play className="w-4 h-4 text-red-400 fill-red-400" aria-hidden="true" />
                <span>Play Gameplay</span>
              </button>
            </div>
          )}

          <div className="absolute bottom-3.5 right-3.5 z-20">
            <button
              type="button"
              data-magnetic
              data-sfx="control"
              onClick={handleTogglePlayback}
              aria-label={
                isPlaying
                  ? 'Pause Apex Velocity gameplay video'
                  : 'Play Apex Velocity gameplay video'
              }
              aria-pressed={!isPlaying}
              className="neon-btn inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-zinc-100 bg-black/80 backdrop-blur-md border border-white/25 hover:border-red-500/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
              )}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-zinc-400 p-6">
          <Video className="w-5 h-5 text-red-500/80" aria-hidden="true" />
          <span>Gameplay preview unavailable</span>
        </div>
      )}
    </div>
  );
}

function FeaturedProjectBanner({ theme }: { theme: 'math' | 'archive' }) {
  const [hasError, setHasError] = useState(false);
  const media = FEATURED_SCREENSHOTS[theme];
  const aspectClass = theme === 'archive' ? 'aspect-video' : 'aspect-[16/10]';

  return (
    <div className={`mb-6 ${aspectClass} bg-[#07080B] border border-white/10 overflow-hidden relative`}>
      {!hasError ? (
        <>
          <picture>
            <source
              type="image/webp"
              srcSet={media.webpSrcSet}
              sizes="(max-width: 1024px) 92vw, 560px"
            />
            <img
              src={media.src}
              alt={media.alt}
              width={media.width}
              height={media.height}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHasError(true)}
              className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
          </picture>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
          />
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-zinc-400 p-4">
          <Monitor className="w-5 h-5 text-red-500/80" aria-hidden="true" />
          <span>Project screenshot unavailable</span>
        </div>
      )}
    </div>
  );
}

export function ProjectsSection() {
  const [filter, setFilter] = useState<ProjectFilter>('All');

  const apex = FEATURED_PROJECTS[0];
  const secondaryFeatured = FEATURED_PROJECTS.slice(1);

  const filteredOther = useMemo<OtherProject[]>(() => {
    if (filter === 'All') return OTHER_PROJECTS;
    return OTHER_PROJECTS.filter((p) => p.category === filter);
  }, [filter]);

  return (
    <div id="projects" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 space-y-24 py-16 scroll-mt-24">
      {/* 04. Featured Projects */}
      <section className="border-t border-white/10 pt-14">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">04. Featured Works</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Signature Creations
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-400">
            Selected flagship projects showcasing 3D game creation, computation tools, and my
            evolution as a developer.
          </p>
        </div>

        {/* Largest Featured Spotlight: Apex Velocity */}
        <article
          data-sfx="project"
          data-spotlight
          className="spotlight-surface neon-project-card group bg-[#0B0C10]/95 border border-white/12 p-6 sm:p-8 lg:p-10 mb-8"
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <ApexVelocityMedia />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs text-zinc-400">
                  <span>{apex.subtitle}</span>
                  <span aria-hidden="true" className="mx-2 text-red-500">·</span>
                  <span className="text-red-400">{apex.status}</span>
                </p>

                <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-extrabold text-white">
                  {apex.title}
                </h3>

                <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
                  {apex.summary}
                </p>

                <ul className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm text-zinc-400">
                  {apex.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2.5">
                      <span aria-hidden="true" className="w-1.5 h-1.5 bg-red-600 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <a
                  href={apex.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  data-sfx="cta"
                  className="neon-btn-cta group/btn inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-6 py-3.5 text-sm font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <span>Open Apex Velocity</span>
                  <ExternalLink className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* Secondary Featured Grid: Smart Math Solver + Previous Portfolio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {secondaryFeatured.map((proj, idx) => (
            <article
              key={proj.id}
              data-sfx="project"
              data-spotlight
              className={`${
                idx === 0 ? 'lg:col-span-7' : 'lg:col-span-5'
              } spotlight-surface neon-project-card group bg-[#0B0C10]/95 border border-white/10 p-6 sm:p-8 flex flex-col justify-between`}
            >
              <div className="relative z-10">
                {(proj.visualTheme === 'math' || proj.visualTheme === 'archive') && (
                  <FeaturedProjectBanner theme={proj.visualTheme} />
                )}

                <p className="text-xs text-zinc-400">
                  <span>{proj.subtitle}</span>
                  <span aria-hidden="true" className="mx-2 text-red-500">·</span>
                  <span>{proj.status}</span>
                </p>

                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                  {proj.title}
                </h3>

                <p className="mt-3 text-sm text-zinc-300 leading-relaxed">{proj.summary}</p>

                {proj.visualTheme === 'math' && (
                  <div className="mt-5">
                    <SmartMathInteractiveWidget />
                  </div>
                )}

                <ul className="mt-5 space-y-2 text-xs sm:text-sm text-zinc-400">
                  {proj.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5">
                      <span aria-hidden="true" className="mt-1.5 w-1.5 h-1.5 bg-red-600 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-7 pt-5 border-t border-white/10">
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  data-sfx="project"
                  className="neon-btn group/link inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white border border-white/15 bg-zinc-950/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <span>Visit Live Project</span>
                  <ExternalLink className="w-4 h-4 text-red-500 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 05. Interactive Project Archive */}
      <section className="border-t border-white/10 pt-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">05. Archive</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Other Builds &amp; Experiments
            </h2>
          </div>

          {/* Interactive filter controls */}
          <div
            role="group"
            aria-label="Filter projects by category"
            className="inline-flex items-center gap-1.5 p-1 bg-[#0D0E12] border border-white/10 self-start"
          >
            {(['All', 'Game', 'Prototype', 'Application'] as ProjectFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                data-magnetic
                data-sfx="control"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                  filter === cat
                    ? 'neon-btn-cta border border-red-600/50 bg-red-700 text-white'
                    : 'neon-btn border border-transparent text-zinc-300 hover:text-white'
                }`}
              >
                <span>{cat === 'All' ? 'All' : `${cat}s`}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
          {filteredOther.map((proj) => (
            <article
              key={proj.id}
              data-sfx="project"
              data-spotlight
              className={`${
                proj.size === 'wide' ? 'md:col-span-3' : 'md:col-span-2'
              } spotlight-surface neon-project-card bg-[#0B0C10]/90 border border-white/10 p-6 flex flex-col justify-between`}
            >
              <div className="relative z-10">
                <p className="text-xs text-zinc-400">
                  <span>{proj.category}</span>
                  <span aria-hidden="true" className="mx-2 text-red-500">·</span>
                  <span>{proj.status}</span>
                  {proj.association && (
                    <>
                      <span aria-hidden="true" className="mx-2 text-zinc-600">·</span>
                      <span className="text-zinc-300">{proj.association}</span>
                    </>
                  )}
                </p>

                <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-white">
                  {proj.title}
                </h3>

                <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">{proj.description}</p>

                {proj.disclaimer && (
                  <p className="mt-4 flex items-start gap-2 text-xs text-zinc-300 bg-zinc-950/90 border border-white/10 p-3">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{proj.disclaimer}</span>
                  </p>
                )}
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-white/10">
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  data-sfx="project"
                  className="neon-btn group/open inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-wide text-zinc-200 border border-white/12 bg-zinc-950/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <span>Open Project</span>
                  <ExternalLink className="w-3.5 h-3.5 text-red-500 transition-transform duration-200 group-hover/open:translate-x-0.5 group-hover/open:-translate-y-0.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 06. Upcoming & Early-Stage Projects */}
      <section className="border-t border-white/10 pt-14">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">06. Next Up</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Upcoming &amp; Early-Stage Projects
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-400">
            Concepts and works in progress — listed transparently without fabricated screenshots or
            premature links.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {UPCOMING_PROJECTS.map((item) => (
            <article
              key={item.id}
              className="bg-[#090A0D]/90 border border-white/10 p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-mono text-red-400">{item.stage}</p>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
                  <span>{item.title}</span>
                  {item.confidential && <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
                </h3>
                <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">{item.description}</p>
              </div>
              <p className="mt-5 pt-3 border-t border-white/8 text-[11px] font-mono text-zinc-500">
                {item.confidential ? 'Confidential Scope' : 'Public release pending'}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
