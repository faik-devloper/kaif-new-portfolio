import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveInitialIntroSoundStatus,
  resolveIntroSoundToggleAction,
  shouldIgnoreIntroGestureTarget,
} from './introAudioState';

test('resolveInitialIntroSoundStatus respects session mute and browser autoplay state', () => {
  assert.equal(
    resolveInitialIntroSoundStatus({ sessionMuted: true, autoplayRunning: true }),
    'muted',
  );
  assert.equal(
    resolveInitialIntroSoundStatus({ sessionMuted: false, autoplayRunning: true }),
    'active',
  );
  assert.equal(
    resolveInitialIntroSoundStatus({ sessionMuted: false, autoplayRunning: false }),
    'blocked',
  );
});

test('resolveIntroSoundToggleAction always enables on first click when blocked, pending, or muted', () => {
  assert.equal(
    resolveIntroSoundToggleAction({ currentStatus: 'blocked', currentlyActive: false }),
    'enable',
  );
  assert.equal(
    resolveIntroSoundToggleAction({ currentStatus: 'pending', currentlyActive: false }),
    'enable',
  );
  assert.equal(
    resolveIntroSoundToggleAction({ currentStatus: 'muted', currentlyActive: false }),
    'enable',
  );
  assert.equal(
    resolveIntroSoundToggleAction({ currentStatus: 'active', currentlyActive: true }),
    'mute',
  );
  // Stale render state while ref is false still resolves safely to enable
  assert.equal(
    resolveIntroSoundToggleAction({ currentStatus: 'active', currentlyActive: false }),
    'enable',
  );
});

test('shouldIgnoreIntroGestureTarget excludes skip and sound toggle controls from global gesture handler', () => {
  const mockMatch = (selectorMatch: boolean) =>
    ({
      closest: () => (selectorMatch ? ({} as Element) : null),
    }) as unknown as Element;

  assert.equal(shouldIgnoreIntroGestureTarget(null), false);
  assert.equal(shouldIgnoreIntroGestureTarget(mockMatch(false)), false);
  assert.equal(shouldIgnoreIntroGestureTarget(mockMatch(true)), true);
});
