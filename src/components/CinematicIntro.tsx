import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { IntroCanvas3D } from './IntroCanvas3D';
import { audioEngine } from '../utils/audioEngine';
import {
  getIntroTimelineState,
  INTRO_DURATION_MS,
  type IntroTimelineState,
} from '../utils/introChoreography';
import {
  resolveInitialIntroSoundStatus,
  resolveIntroSoundToggleAction,
  shouldIgnoreIntroGestureTarget,
  type IntroSoundStatus,
} from '../utils/introAudioState';

interface CinematicIntroProps {
  onComplete: () => void;
}

export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [timeline, setTimeline] = useState<IntroTimelineState>(() =>
    getIntroTimelineState(0),
  );
  const [soundStatus, setSoundStatus] = useState<IntroSoundStatus>('pending');

  const timelineRef = useRef<IntroTimelineState>(timeline);
  const soundActiveRef = useRef(false);
  const completedRef = useRef(false);
  const removeGestureListenersRef = useRef<(() => void) | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const cuesPlayedRef = useRef({
    impactOpen: false,
    scan: false,
    logoImpact: false,
    exit: false,
  });

  const syncAudioCuesForState = useCallback((state: IntroTimelineState) => {
    if (!soundActiveRef.current) return;

    if (!cuesPlayedRef.current.impactOpen) {
      cuesPlayedRef.current.impactOpen = true;
      audioEngine.playIntroDeepImpact();
      audioEngine.startIntroDrone();
    }
    if (state.scanProgress > 0.05 && state.scanProgress < 0.95 && !cuesPlayedRef.current.scan) {
      cuesPlayedRef.current.scan = true;
      audioEngine.playScanWhoosh();
    }
    if (state.letterReveals[0] > 0.18 && !cuesPlayedRef.current.logoImpact) {
      cuesPlayedRef.current.logoImpact = true;
      audioEngine.playLogoMetallicImpact();
    }
    if (state.exiting && !cuesPlayedRef.current.exit) {
      cuesPlayedRef.current.exit = true;
      audioEngine.playEnterTransition();
    }
  }, []);

  const finishIntro = useCallback(
    (playTransitionSfx = true) => {
      if (completedRef.current) return;
      completedRef.current = true;
      if (playTransitionSfx) {
        void audioEngine.unlockContext().then((running) => {
          if (running && soundActiveRef.current) {
            audioEngine.playEnterTransition();
          } else {
            audioEngine.stopIntroDrone();
          }
        });
      } else {
        audioEngine.stopIntroDrone();
      }
      setTimeline((prev) => ({ ...prev, exiting: true }));
      window.setTimeout(() => {
        onCompleteRef.current();
      }, 620);
    },
    [],
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let mounted = true;
    let firstGestureAttached = false;

    const handleFirstUserGesture = (e: Event) => {
      if (!mounted || completedRef.current || soundActiveRef.current) return;
      const target = e.target instanceof Element ? e.target : null;
      if (shouldIgnoreIntroGestureTarget(target)) return;

      // Call unlock synchronously within click/touchend/keydown gesture
      const unlockTask = audioEngine.unlockContext();
      void unlockTask.then((unlocked) => {
        if (!mounted || completedRef.current || !unlocked || soundActiveRef.current) return;
        if (audioEngine.getSnapshot().muted) return;

        soundActiveRef.current = true;
        setSoundStatus('active');
        syncAudioCuesForState(timelineRef.current);
        removeGestureListeners();
      });
    };

    const removeGestureListeners = () => {
      if (!firstGestureAttached) return;
      firstGestureAttached = false;
      window.removeEventListener('click', handleFirstUserGesture, true);
      window.removeEventListener('touchend', handleFirstUserGesture, true);
      window.removeEventListener('keydown', handleFirstUserGesture, true);
    };
    removeGestureListenersRef.current = removeGestureListeners;

    const attachGestureListeners = () => {
      if (firstGestureAttached) return;
      firstGestureAttached = true;
      window.addEventListener('click', handleFirstUserGesture, { capture: true, passive: true });
      window.addEventListener('touchend', handleFirstUserGesture, { capture: true, passive: true });
      window.addEventListener('keydown', handleFirstUserGesture, { capture: true, passive: true });
    };

    // Attempt autoplay once on intro mount without breaking visuals if blocked
    void audioEngine.tryAutoplayContext().then((running) => {
      if (!mounted || completedRef.current) return;
      const initialStatus = resolveInitialIntroSoundStatus({
        sessionMuted: audioEngine.getSnapshot().muted,
        autoplayRunning: running,
      });
      setSoundStatus(initialStatus);

      if (initialStatus === 'active') {
        soundActiveRef.current = true;
        syncAudioCuesForState(timelineRef.current);
      } else if (initialStatus === 'blocked') {
        attachGestureListeners();
      }
    });

    if (prefersReduced) {
      const staticState = getIntroTimelineState(5600);
      timelineRef.current = staticState;
      setTimeline(staticState);
      const t = window.setTimeout(() => finishIntro(false), 700);
      return () => {
        mounted = false;
        removeGestureListeners();
        window.clearTimeout(t);
      };
    }

    const start = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - start;
      const next = getIntroTimelineState(elapsed);
      timelineRef.current = next;
      setTimeline(next);

      if (soundActiveRef.current) {
        syncAudioCuesForState(next);
      }

      if (elapsed >= INTRO_DURATION_MS) {
        finishIntro(false);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      mounted = false;
      removeGestureListeners();
      removeGestureListenersRef.current = null;
      cancelAnimationFrame(rafId);
      audioEngine.stopIntroDrone();
    };
  }, [finishIntro, syncAudioCuesForState]);

  const handleToggleSound = () => {
    const action = resolveIntroSoundToggleAction({
      currentStatus: soundStatus,
      currentlyActive: soundActiveRef.current,
    });

    if (action === 'mute') {
      soundActiveRef.current = false;
      setSoundStatus('muted');
      audioEngine.setMuted(true);
      audioEngine.stopIntroDrone();
      return;
    }

    removeGestureListenersRef.current?.();
    audioEngine.setMuted(false);

    // Kick Web Audio unlock synchronously in this click stack before awaiting
    const unlockTask = audioEngine.unlockContext();
    void unlockTask.then((unlocked) => {
      if (completedRef.current) return;
      if (unlocked) {
        soundActiveRef.current = true;
        setSoundStatus('active');
        syncAudioCuesForState(timelineRef.current);
      } else {
        setSoundStatus('blocked');
      }
    });
  };

  return (
    <div
      data-testid="cinematic-intro"
      data-intro-sound={soundStatus}
      className={`fixed inset-0 z-50 overflow-hidden bg-[#030305] text-zinc-100 transition-opacity duration-600 ${
        timeline.exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* 3D Metallic Chrome KAIF + Reflective Floor + Scanning Beam */}
      <IntroCanvas3D timelineRef={timelineRef} />

      {/* Subtle widescreen atmospheric vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 25%, rgba(3,3,5,0.55) 75%, rgba(3,3,5,0.92) 100%)',
        }}
      />

      {/* Synchronized crimson scanning light sweep overlay */}
      {timeline.scanProgress > 0 && timeline.scanProgress < 1 && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 w-40 pointer-events-none"
          style={{
            left: `${timeline.scanProgress * 100}%`,
            transform: 'translateX(-50%)',
            background:
              'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.18) 45%, rgba(248,113,113,0.48) 50%, rgba(220,38,38,0.18) 55%, transparent 100%)',
          }}
        />
      )}

      {/* White-crimson exit transition flash sweep */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
          timeline.exiting ? 'opacity-30' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(220,38,38,0.45) 0%, rgba(6,6,8,0.9) 70%)',
        }}
      />

      {/* Top controls: Autoplay / Fallback Enable Sound + Skip Intro */}
      <div className="relative z-20 max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          data-intro-sound-toggle
          data-magnetic
          data-sfx="control"
          onClick={handleToggleSound}
          aria-pressed={soundStatus === 'active'}
          aria-label={
            soundStatus === 'active'
              ? 'Intro Sound On — click to mute'
              : soundStatus === 'muted'
                ? 'Sound Muted — click to unmute'
                : 'Enable Sound'
          }
          className={`neon-btn group inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium tracking-wide border whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
            soundStatus === 'blocked'
              ? 'text-white border-red-600 bg-red-950/75 shadow-[0_0_24px_rgba(220,38,38,0.34)]'
              : 'text-zinc-200 border-white/15 bg-[#08090C]/90 hover:text-white'
          }`}
        >
          {soundStatus === 'active' ? (
            <Volume2 className="w-4 h-4 text-red-500 transition-transform duration-200 group-hover:scale-110" />
          ) : (
            <VolumeX className="w-4 h-4 text-zinc-300 transition-transform duration-200 group-hover:scale-110 group-hover:text-red-400" />
          )}
          <span>
            {soundStatus === 'active'
              ? 'Intro Sound On'
              : soundStatus === 'muted'
                ? 'Sound Muted · Unmute'
                : 'Enable Sound'}
          </span>
        </button>

        <button
          type="button"
          data-intro-skip
          data-magnetic
          data-sfx="cta"
          onClick={() => finishIntro(true)}
          className="neon-btn-cta group inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-xs font-semibold tracking-wider text-white border border-white/20 bg-[#08090C]/90 hover:bg-red-950/65 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          <span>Skip Intro</span>
          <ArrowRight className="w-4 h-4 text-red-500 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>

      {/* Bottom-centered editorial tagline & sleek horizon hairline */}
      <div className="absolute inset-x-0 bottom-12 sm:bottom-16 z-20 px-6 flex flex-col items-center text-center pointer-events-none">
        <p
          className={`font-[family-name:var(--font-display)] text-xs sm:text-sm font-semibold tracking-[0.24em] text-zinc-200 max-w-xl leading-relaxed transition-all duration-700 ${
            timeline.taglineVisible
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3'
          }`}
        >
          DON&apos;T JUST SHOW WHAT I KNOW. EXPERIENCE WHAT I CAN CREATE.
        </p>

        <div className="mt-6 w-56 sm:w-72">
          <div className="h-[2px] w-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-900 via-red-500 to-zinc-200 transition-[width] duration-75"
              style={{ width: `${timeline.progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
