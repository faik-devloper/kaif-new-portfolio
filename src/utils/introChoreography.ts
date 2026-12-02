export type IntroStage =
  | 'void'
  | 'particles'
  | 'scan'
  | 'logo'
  | 'tagline'
  | 'transition';

export interface IntroTimelineState {
  stage: IntroStage;
  progress: number;
  scanProgress: number;
  logoReveal: number;
  letterReveals: [number, number, number, number];
  sweepProgress: number;
  taglineVisible: boolean;
  exiting: boolean;
}

export const INTRO_DURATION_MS = 7600;

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

export function getIntroTimelineState(elapsedMs: number): IntroTimelineState {
  const clamped = Math.max(0, Math.min(elapsedMs, INTRO_DURATION_MS));
  const progress = Math.round((clamped / INTRO_DURATION_MS) * 100);

  let stage: IntroStage = 'void';
  if (clamped >= 6600) {
    stage = 'transition';
  } else if (clamped >= 5000) {
    stage = 'tagline';
  } else if (clamped >= 2700) {
    stage = 'logo';
  } else if (clamped >= 1450) {
    stage = 'scan';
  } else if (clamped >= 420) {
    stage = 'particles';
  }

  // Scan beam sweeps across viewport between 1.45s and 3.15s
  const scanProgress = Math.max(0, Math.min(1, (clamped - 1450) / 1700));

  // Staggered letter-by-letter metallic chrome K -> A -> I -> F emergence
  const letterStarts = [2700, 3020, 3340, 3660];
  const letterReveals: [number, number, number, number] = [
    easeOutCubic((clamped - letterStarts[0]) / 780),
    easeOutCubic((clamped - letterStarts[1]) / 780),
    easeOutCubic((clamped - letterStarts[2]) / 780),
    easeOutCubic((clamped - letterStarts[3]) / 780),
  ];

  // Overall logo presence progress (2.7s -> 4.5s)
  const logoReveal = easeOutCubic((clamped - 2700) / 1800);

  // Dedicated crimson + silver specular light sweep across the assembled KAIF chrome
  const sweepProgress = Math.max(0, Math.min(1, (clamped - 4350) / 1450));

  return {
    stage,
    progress,
    scanProgress,
    logoReveal,
    letterReveals,
    sweepProgress,
    taglineVisible: clamped >= 4900,
    exiting: clamped >= 6750,
  };
}
