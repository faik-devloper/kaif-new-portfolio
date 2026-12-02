import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CERT_ZOOM_STEP,
  MAX_CERT_ZOOM,
  MIN_CERT_ZOOM,
  clampCertZoom,
  stepCertZoom,
  wrapCertificateIndex,
} from './certificateGallery';

test('clampCertZoom keeps zoom within 1x to 3x bounds and handles invalid inputs', () => {
  assert.equal(clampCertZoom(0.2), MIN_CERT_ZOOM);
  assert.equal(clampCertZoom(4.5), MAX_CERT_ZOOM);
  assert.equal(clampCertZoom(1.5), 1.5);
  assert.equal(clampCertZoom(Number.NaN), MIN_CERT_ZOOM);
});

test('stepCertZoom increments and decrements cleanly without exceeding bounds', () => {
  assert.equal(stepCertZoom(1, 'in'), 1 + CERT_ZOOM_STEP);
  assert.equal(stepCertZoom(1, 'out'), MIN_CERT_ZOOM);
  assert.equal(stepCertZoom(3, 'in'), MAX_CERT_ZOOM);
  assert.equal(stepCertZoom(1.75, 'out'), 1.5);
});

test('wrapCertificateIndex wraps circularly across 4 certificates and guards empty lists', () => {
  assert.equal(wrapCertificateIndex(0, 'prev', 4), 3);
  assert.equal(wrapCertificateIndex(3, 'next', 4), 0);
  assert.equal(wrapCertificateIndex(1, 'next', 4), 2);
  assert.equal(wrapCertificateIndex(2, 'prev', 4), 1);
  assert.equal(wrapCertificateIndex(0, 'next', 0), -1);
});
