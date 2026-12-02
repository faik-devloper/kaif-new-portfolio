export type IntroSoundStatus = 'pending' | 'active' | 'blocked' | 'muted';

export function resolveInitialIntroSoundStatus(params: {
  sessionMuted: boolean;
  autoplayRunning: boolean;
}): IntroSoundStatus {
  if (params.sessionMuted) return 'muted';
  return params.autoplayRunning ? 'active' : 'blocked';
}

export function resolveIntroSoundToggleAction(params: {
  currentStatus: IntroSoundStatus;
  currentlyActive: boolean;
}): 'enable' | 'mute' {
  if (params.currentlyActive && params.currentStatus === 'active') {
    return 'mute';
  }
  return 'enable';
}

export function shouldIgnoreIntroGestureTarget(target: Element | null): boolean {
  if (!target) return false;
  return Boolean(
    target.closest('[data-intro-skip], [data-intro-sound-toggle]'),
  );
}
