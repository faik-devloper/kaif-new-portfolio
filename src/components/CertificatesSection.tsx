import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Eye,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CERTIFICATES, type CertificateItem } from '../data/portfolioData';
import {
  MAX_CERT_ZOOM,
  MIN_CERT_ZOOM,
  stepCertZoom,
  wrapCertificateIndex,
} from '../utils/certificateGallery';

function CertificateThumbnail({ cert }: { cert: CertificateItem }) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="relative h-52 sm:h-60 w-full bg-[#050608] border border-white/12 p-3 overflow-hidden flex items-center justify-center">
      {/* Subtle metallic chrome corner brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-zinc-400/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-zinc-400/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-red-500/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-red-500/60"
      />

      {!hasError ? (
        <picture className="relative z-10 flex items-center justify-center w-full h-full">
          <source
            type="image/webp"
            srcSet={`${cert.thumbWebp480} 480w, ${cert.thumbWebp800} 800w`}
            sizes="(max-width: 768px) 90vw, 460px"
          />
          <img
            src={cert.thumbFallbackSrc}
            alt={cert.imageAlt}
            width={cert.width}
            height={cert.height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="max-h-full max-w-full w-auto h-auto object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </picture>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 text-xs text-zinc-400">
          <Award className="w-6 h-6 text-red-500/80" aria-hidden="true" />
          <span>Certificate preview unavailable</span>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/15"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 z-20 inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono tracking-wider uppercase text-zinc-200 bg-black/75 border border-white/15"
      >
        <Maximize2 className="w-3 h-3 text-red-400" />
        <span>{cert.year}</span>
      </span>
    </div>
  );
}

export function CertificatesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpenedIndexRef = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const [inView, setInView] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(MIN_CERT_ZOOM);
  const [fullResLoaded, setFullResLoaded] = useState<boolean>(false);

  const activeCert = activeIndex !== null ? CERTIFICATES[activeIndex] ?? null : null;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  const openModal = useCallback((index: number) => {
    lastOpenedIndexRef.current = index;
    setFullResLoaded(false);
    setActiveIndex(index);
    setZoom(MIN_CERT_ZOOM);
  }, []);

  const closeModal = useCallback(() => {
    setActiveIndex(null);
    setFullResLoaded(false);
    setZoom(MIN_CERT_ZOOM);
    const restoreIdx = lastOpenedIndexRef.current;
    if (restoreIdx !== null) {
      window.requestAnimationFrame(() => {
        triggerRefs.current[restoreIdx]?.focus();
      });
    }
  }, []);

  const navigateCert = useCallback(
    (direction: 'prev' | 'next') => {
      setFullResLoaded(false);
      setActiveIndex((prev) => {
        if (prev === null) return null;
        return wrapCertificateIndex(prev, direction, CERTIFICATES.length);
      });
      setZoom(MIN_CERT_ZOOM);
    },
    [],
  );

  // Lock body scroll and handle keyboard shortcuts while lightbox is open
  useEffect(() => {
    if (activeIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Preload adjacent certificates for seamless navigation
    const prevIdx = wrapCertificateIndex(activeIndex, 'prev', CERTIFICATES.length);
    const nextIdx = wrapCertificateIndex(activeIndex, 'next', CERTIFICATES.length);
    [prevIdx, nextIdx].forEach((idx) => {
      const item = CERTIFICATES[idx];
      if (item) {
        const img = new Image();
        img.src = item.imageSrc;
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateCert('prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateCert('next');
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => stepCertZoom(z, 'in'));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom((z) => stepCertZoom(z, 'out'));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(MIN_CERT_ZOOM);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, closeModal, navigateCert]);

  // Reset image pan scroll when switching certificates or resetting zoom to 100%
  useEffect(() => {
    if (viewportRef.current && zoom === MIN_CERT_ZOOM) {
      viewportRef.current.scrollTo({ top: 0, left: 0 });
    }
  }, [activeIndex, zoom]);

  const zoomPercent = Math.round(zoom * 100);

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-16 scroll-mt-24 border-t border-white/10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">07. Credentials</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Achievements &amp; Certificates
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-400">
            Verified academic credentials and hackathon participation records — select any
            certificate to inspect it in full detail.
          </p>
        </div>

        <p className="text-xs font-mono tracking-wider uppercase text-zinc-400 shrink-0">
          <span className="text-red-400">04</span> Verified Records
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CERTIFICATES.map((cert, index) => (
          <button
            key={cert.id}
            ref={(el) => {
              triggerRefs.current[index] = el;
            }}
            type="button"
            data-spotlight
            data-sfx="project"
            onClick={() => openModal(index)}
            aria-label={`View certificate: ${cert.title} issued by ${cert.issuer}`}
            style={{
              transitionDelay: inView ? `${index * 70}ms` : '0ms',
            }}
            className={`spotlight-surface neon-cert-card group text-left w-full bg-[#0B0C10]/95 border border-white/12 p-5 sm:p-6 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition-[opacity,transform] duration-500 ease-out ${
              inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="relative z-10 w-full">
              <CertificateThumbnail cert={cert} />

              <div className="mt-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-red-400 tabular-nums">{cert.issuedDate}</p>
                  <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold text-white leading-snug">
                    {cert.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-zinc-300 leading-relaxed">
                    {cert.issuer}
                  </p>
                </div>
                <div className="w-9 h-9 border border-white/12 bg-zinc-950 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4 text-red-500" aria-hidden="true" />
                </div>
              </div>

              <p className="mt-3.5 text-sm text-zinc-400 leading-relaxed">{cert.detail}</p>
            </div>

            <div className="relative z-10 w-full mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 transition-colors duration-200 group-hover:text-red-400">
                <Eye className="w-4 h-4 text-red-500" aria-hidden="true" />
                <span>View Certificate</span>
              </span>
              <span className="text-[11px] font-mono text-zinc-500 group-hover:text-zinc-300 tabular-nums">
                0{index + 1} / 0{CERTIFICATES.length}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Interactive Certificate Lightbox */}
      {activeCert &&
        activeIndex !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Certificate preview: ${activeCert.title}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeModal();
              }
            }}
            className="cert-modal-backdrop fixed inset-0 z-[90] bg-black/90 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-6"
          >
            <div className="cert-modal-panel relative w-full max-w-5xl max-h-[94vh] bg-[#090A0E] border border-white/18 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_36px_rgba(185,28,28,0.22)] flex flex-col overflow-hidden">
              {/* Top Control Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 px-4 sm:px-6 py-3 sm:py-3.5 border-b border-white/12 bg-[#06070A]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-red-400">
                    <span className="whitespace-nowrap">
                      0{activeIndex + 1} / 0{CERTIFICATES.length}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-zinc-300 truncate">{activeCert.issuedDate}</span>
                  </div>
                  <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-sm sm:text-lg font-bold text-white truncate">
                    {activeCert.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-zinc-400 truncate">{activeCert.issuer}</p>
                </div>

                {/* Zoom & Close Controls */}
                <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    data-sfx="control"
                    onClick={() => setZoom((z) => stepCertZoom(z, 'out'))}
                    disabled={zoom <= MIN_CERT_ZOOM}
                    aria-label="Zoom out"
                    className="neon-btn inline-flex items-center justify-center w-9 h-9 border border-white/15 bg-zinc-950 text-zinc-200 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <ZoomOut className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    data-sfx="control"
                    onClick={() => setZoom(MIN_CERT_ZOOM)}
                    aria-label={`Reset zoom, current zoom ${zoomPercent}%`}
                    className="neon-btn inline-flex items-center justify-center gap-1 min-w-[62px] h-9 px-2.5 font-mono text-xs text-zinc-200 border border-white/15 bg-zinc-950 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    {zoom > MIN_CERT_ZOOM && (
                      <RotateCcw className="w-3 h-3 text-red-400" aria-hidden="true" />
                    )}
                    <span>{zoomPercent}%</span>
                  </button>

                  <button
                    type="button"
                    data-sfx="control"
                    onClick={() => setZoom((z) => stepCertZoom(z, 'in'))}
                    disabled={zoom >= MAX_CERT_ZOOM}
                    aria-label="Zoom in"
                    className="neon-btn inline-flex items-center justify-center w-9 h-9 border border-white/15 bg-zinc-950 text-zinc-200 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    ref={closeBtnRef}
                    type="button"
                    data-sfx="control"
                    onClick={closeModal}
                    aria-label="Close certificate preview"
                    className="neon-btn-cta ml-1 inline-flex items-center justify-center w-9 h-9 border border-red-600/60 bg-red-700 text-white hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Scrollable Certificate Viewport */}
              <div
                ref={viewportRef}
                className="relative flex-1 min-h-[260px] bg-[#040507] overflow-auto p-3 sm:p-5 flex"
              >
                {!fullResLoaded && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 sm:inset-5 flex items-center justify-center"
                  >
                    <img
                      src={activeCert.thumbWebp800}
                      alt=""
                      width={activeCert.width}
                      height={activeCert.height}
                      className="max-h-[60vh] sm:max-h-[68vh] w-auto max-w-full object-contain opacity-45 blur-[1px]"
                    />
                  </div>
                )}

                <img
                  key={activeCert.id}
                  ref={(el) => {
                    if (el && el.complete && el.naturalWidth > 0 && !fullResLoaded) {
                      setFullResLoaded(true);
                    }
                  }}
                  src={activeCert.imageSrc}
                  alt={activeCert.imageAlt}
                  width={activeCert.width}
                  height={activeCert.height}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setFullResLoaded(true)}
                  onDoubleClick={() =>
                    setZoom((z) => (z > MIN_CERT_ZOOM ? MIN_CERT_ZOOM : 1.75))
                  }
                  style={
                    zoom > MIN_CERT_ZOOM
                      ? { width: `${zoomPercent}%`, maxWidth: 'none', height: 'auto' }
                      : undefined
                  }
                  className={`relative z-10 m-auto select-none shadow-[0_12px_40px_rgba(0,0,0,0.85)] border border-white/10 transition-[width,opacity] duration-200 ease-out ${
                    zoom === MIN_CERT_ZOOM
                      ? 'max-h-[60vh] sm:max-h-[68vh] w-auto max-w-full object-contain cursor-zoom-in'
                      : 'object-contain cursor-zoom-out'
                  } ${fullResLoaded ? 'opacity-100' : 'opacity-0'}`}
                />
              </div>

              {/* Bottom Navigation & Authentic Metadata Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-white/12 bg-[#06070A]">
                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                  {activeCert.detail}
                </p>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    data-sfx="nav"
                    onClick={() => navigateCert('prev')}
                    aria-label="Previous certificate"
                    className="neon-btn inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-zinc-100 border border-white/15 bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <ChevronLeft className="w-4 h-4 text-red-400" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    data-sfx="nav"
                    onClick={() => navigateCert('next')}
                    aria-label="Next certificate"
                    className="neon-btn inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-zinc-100 border border-white/15 bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4 text-red-400" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
