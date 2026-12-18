import { useCallback, useEffect, useRef, useState } from 'react';
import { UniverseCanvas3D } from './components/UniverseCanvas3D';
import { CinematicIntro } from './components/CinematicIntro';
import { TopNav } from './components/TopNav';
import { CustomCursor } from './components/CustomCursor';
import { HeroSection } from './components/HeroSection';
import { AboutAndJourney } from './components/AboutAndJourney';
import { SkillsSection } from './components/SkillsSection';
import { ProjectsSection } from './components/ProjectsSection';
import { CertificatesSection } from './components/CertificatesSection';
import { ContactSection } from './components/ContactSection';
import { FaiknexusSection } from './components/FaiknexusSection';
import { UtilityDock } from './components/UtilityDock';
import { SecretTerminal } from './components/SecretTerminal';
import { InteractionEffectsController } from './components/InteractionEffectsController';
import { PERSONAL_PROFILE } from './data/portfolioData';
import { resolvePublicAsset } from './utils/assetUrl';
import { audioEngine, type AudioStateSnapshot } from './utils/audioEngine';

export default function App() {
  const [introDone, setIntroDone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });
  const [scrollPercent, setScrollPercent] = useState(0);
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [audioState, setAudioState] = useState<AudioStateSnapshot>(() =>
    audioEngine.getSnapshot(),
  );

  const scrollProgressRef = useRef(0);
  const pulse3dRef = useRef(0);

  const trigger3dPulse = useCallback(() => {
    pulse3dRef.current = 1;
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const handleCloseTerminal = useCallback(() => {
    setTerminalOpen(false);
  }, []);

  useEffect(() => {
    const unsubscribe = audioEngine.subscribe(setAudioState);
    return () => {
      unsubscribe();
      audioEngine.stopAmbientMusic();
      audioEngine.stopIntroDrone();
    };
  }, []);

  const handleToggleMusic = () => {
    if (audioState.playing) {
      audioEngine.stopAmbientMusic();
    } else {
      void audioEngine.startAmbientMusic();
    }
  };

  const handleToggleMute = () => {
    audioEngine.setMuted(!audioState.muted);
  };

  const handleVolumeChange = (nextVolume: number) => {
    audioEngine.setVolume(nextVolume);
  };

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? window.scrollY / docHeight : 0;
      const clamped = Math.min(1, Math.max(0, ratio));
      scrollProgressRef.current = clamped;
      setScrollPercent(Math.round(clamped * 100));
      setShowFloatingDock(window.scrollY > 420);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isInput) return;

      if (e.key === '`' || e.key === '~') {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div
      data-state={introDone ? 'ready' : 'intro'}
      className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-red-700 selection:text-white"
    >
      <InteractionEffectsController />
      <UniverseCanvas3D scrollProgressRef={scrollProgressRef} pulse3dRef={pulse3dRef} />

      {!introDone && <CinematicIntro onComplete={handleIntroComplete} />}

      <TopNav scrollPercent={scrollPercent} />

      <main className="relative z-10">
        <HeroSection
          musicPlaying={audioState.playing}
          muted={audioState.muted}
          volume={audioState.volume}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onOpenTerminal={() => setTerminalOpen(true)}
          onPulse3d={trigger3dPulse}
        />
        <AboutAndJourney />
        <SkillsSection />
        <ProjectsSection />
        <CertificatesSection />
        <FaiknexusSection />
        <ContactSection />
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-[#050507]/95">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-zinc-500">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div>
              <p className="font-[family-name:var(--font-display)] text-sm font-bold tracking-[0.14em] text-zinc-200">
                {PERSONAL_PROFILE.title}
              </p>
              <p className="mt-1">
                Crafted with creativity, experimentation, and code.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <img
                src={resolvePublicAsset('assets/aistudio/faiknexus-emblem.png')}
                alt="FAIKNEXUS Logo"
                width={32}
                height={32}
                loading="lazy"
                decoding="async"
                className="w-8 h-8 object-contain shrink-0"
              />
              <span className="text-xs font-medium text-zinc-300 tracking-wide">
                Created by Kaif <span className="text-red-500 mx-1">|</span> A FAIKNEXUS Initiative
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-zinc-400">
            <a href="#hero" data-sfx="nav" className="neon-nav-link py-1 hover:text-white">
              Top
            </a>
            <a href="#projects" data-sfx="nav" className="neon-nav-link py-1 hover:text-white">
              Projects
            </a>
            <a href="#contact" data-sfx="nav" className="neon-nav-link py-1 hover:text-white">
              Contact
            </a>
            <button
              type="button"
              data-magnetic
              data-sfx="control"
              onClick={() => setTerminalOpen(true)}
              className="neon-btn px-3 py-1.5 font-mono text-zinc-300 border border-white/12 bg-zinc-950/90 hover:text-white"
            >
              <span>Terminal (~)</span>
            </button>
          </div>
        </div>
      </footer>

      <UtilityDock
        visible={showFloatingDock}
        musicPlaying={audioState.playing}
        muted={audioState.muted}
        volume={audioState.volume}
        onToggleMusic={handleToggleMusic}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onOpenTerminal={() => setTerminalOpen(true)}
      />

      <SecretTerminal
        open={terminalOpen}
        onClose={handleCloseTerminal}
      />

      <CustomCursor />
    </div>
  );
}
