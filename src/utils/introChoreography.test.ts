import test from 'node:test';
import assert from 'node:assert/strict';
import { getIntroTimelineState, INTRO_DURATION_MS } from './introChoreography';

test('intro starts in void stage at 0ms', () => {
  const state = getIntroTimelineState(0);
  assert.equal(state.stage, 'void');
  assert.equal(state.progress, 0);
  assert.equal(state.taglineVisible, false);
  assert.equal(state.exiting, false);
  assert.deepEqual(state.letterReveals, [0, 0, 0, 0]);
});

test('intro reaches scan, staggered letter-by-letter logo, tagline, and transition in sequence', () => {
  assert.equal(getIntroTimelineState(700).stage, 'particles');
  assert.equal(getIntroTimelineState(2000).stage, 'scan');

  const earlyLogo = getIntroTimelineState(3200);
  assert.equal(earlyLogo.stage, 'logo');
  assert.ok(earlyLogo.letterReveals[0] > earlyLogo.letterReveals[1]);
  assert.ok(earlyLogo.letterReveals[1] > earlyLogo.letterReveals[2]);
  assert.equal(earlyLogo.letterReveals[3], 0);

  const taglineState = getIntroTimelineState(5300);
  assert.equal(taglineState.stage, 'tagline');
  assert.equal(taglineState.taglineVisible, true);
  assert.deepEqual(taglineState.letterReveals, [1, 1, 1, 1]);
  assert.ok(taglineState.sweepProgress > 0 && taglineState.sweepProgress < 1);

  const endState = getIntroTimelineState(INTRO_DURATION_MS);
  assert.equal(endState.stage, 'transition');
  assert.equal(endState.progress, 100);
  assert.equal(endState.exiting, true);
});
