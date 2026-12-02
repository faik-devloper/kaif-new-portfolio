import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyInteractionKind,
  computeMagneticOffset,
  computePortraitTilt,
  resolveInitialInputMode,
  resolveInputModeFromPointer,
  shouldTriggerClickSfx,
} from './interactiveUi';

test('resolveInitialInputMode allows mouse hover on hybrid laptops while disabling pure touch devices', () => {
  // Desktop or hybrid touchscreen laptop with fine trackpad/mouse
  assert.equal(
    resolveInitialInputMode({ anyHoverNone: false, hoverNone: true, anyPointerFine: true }),
    'mouse',
  );
  assert.equal(
    resolveInitialInputMode({ anyHoverNone: false, hoverNone: false, anyPointerFine: true }),
    'mouse',
  );
  // Mobile / tablet with no hover pointer at all
  assert.equal(
    resolveInitialInputMode({ anyHoverNone: true, hoverNone: true, anyPointerFine: false }),
    'touch',
  );
});

test('resolveInputModeFromPointer switches dynamically between touch and mouse', () => {
  assert.equal(resolveInputModeFromPointer('touch'), 'touch');
  assert.equal(resolveInputModeFromPointer('mouse'), 'mouse');
  assert.equal(resolveInputModeFromPointer('pen'), 'mouse');
  assert.equal(resolveInputModeFromPointer(''), null);
});

test('computePortraitTilt computes reactive desktop tilt and aura coordinates while clamping bounds', () => {
  const tilted = computePortraitTilt({
    nx: 0.5,
    ny: -0.5,
    reducedMotion: false,
    isTouch: false,
  });
  assert.equal(tilted.rx, 7.5);
  assert.equal(tilted.ry, 9.5);
  assert.equal(tilted.auraX, 68);
  assert.equal(tilted.auraY, 29);

  // Disabled on touch or reduced motion
  assert.deepEqual(
    computePortraitTilt({ nx: 0.4, ny: 0.4, reducedMotion: false, isTouch: true }),
    { rx: 0, ry: 0, auraX: 50, auraY: 42 },
  );
  assert.deepEqual(
    computePortraitTilt({ nx: 0.4, ny: 0.4, reducedMotion: true, isTouch: false }),
    { rx: 0, ry: 0, auraX: 50, auraY: 42 },
  );
});

test('classifyInteractionKind maps click-only audio hierarchy cleanly', () => {
  assert.equal(classifyInteractionKind({ tagName: 'button', isSubmit: true }), 'cta');
  assert.equal(classifyInteractionKind({ tagName: 'a', dataSfx: 'cta' }), 'cta');
  assert.equal(classifyInteractionKind({ tagName: 'a', dataSfx: 'project' }), 'project');
  assert.equal(classifyInteractionKind({ tagName: 'article', dataSfx: 'card' }), 'project');
  assert.equal(classifyInteractionKind({ tagName: 'a', dataSfx: 'social' }), 'social');
  assert.equal(classifyInteractionKind({ tagName: 'div', dataSfx: '3d' }), '3d');
  assert.equal(classifyInteractionKind({ tagName: 'a', inNav: true }), 'nav');
  assert.equal(classifyInteractionKind({ tagName: 'button' }), 'control');
});

test('shouldTriggerClickSfx enforces mute, zero volume, silent opt-out, and anti-overlap cooldown', () => {
  assert.equal(
    shouldTriggerClickSfx({
      nowMs: 500,
      lastTriggeredMs: 100,
      cooldownMs: 75,
      muted: false,
      volume: 0.78,
    }),
    true,
  );
  assert.equal(
    shouldTriggerClickSfx({
      nowMs: 500,
      lastTriggeredMs: 100,
      cooldownMs: 75,
      muted: true,
      volume: 0.78,
    }),
    false,
  );
  assert.equal(
    shouldTriggerClickSfx({
      nowMs: 500,
      lastTriggeredMs: 100,
      cooldownMs: 75,
      muted: false,
      volume: 0,
    }),
    false,
  );
  assert.equal(
    shouldTriggerClickSfx({
      nowMs: 500,
      lastTriggeredMs: 100,
      cooldownMs: 75,
      muted: false,
      volume: 0.8,
      isSilent: true,
    }),
    false,
  );
  assert.equal(
    shouldTriggerClickSfx({
      nowMs: 140,
      lastTriggeredMs: 100,
      cooldownMs: 75,
      muted: false,
      volume: 0.8,
    }),
    false,
  );
});

test('computeMagneticOffset clamps pointer displacement cleanly', () => {
  const centered = computeMagneticOffset({
    left: 100,
    top: 100,
    width: 100,
    height: 40,
    clientX: 150,
    clientY: 120,
  });
  assert.deepEqual(centered, { x: 0, y: 0 });

  const clamped = computeMagneticOffset({
    left: 0,
    top: 0,
    width: 100,
    height: 40,
    clientX: 200,
    clientY: -100,
    strength: 0.5,
    maxPx: 6,
  });
  assert.deepEqual(clamped, { x: 6, y: -6 });
});
