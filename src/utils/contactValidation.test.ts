import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMailtoHref, validateContactInput } from './contactValidation';

test('validateContactInput rejects empty required fields', () => {
  const result = validateContactInput({ name: '   ', email: '', message: '' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.message);
});

test('validateContactInput rejects malformed email and short message', () => {
  const result = validateContactInput({
    name: 'Aarav',
    email: 'not-an-email',
    message: 'Hey',
  });
  assert.equal(result.valid, false);
  assert.equal(result.errors.name, undefined);
  assert.ok(result.errors.email);
  assert.ok(result.errors.message);
});

test('validateContactInput accepts valid contact payload', () => {
  const result = validateContactInput({
    name: 'Riya Sharma',
    email: 'riya@example.com',
    message: 'Loved Apex Velocity and Smart Math Solver. Would like to collaborate!',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('buildMailtoHref encodes subject and message safely', () => {
  const href = buildMailtoHref('kaifomate@gmail.com', {
    name: 'Sam & Alex',
    email: 'sam@example.com',
    message: 'Hello Kaif!\nLet us talk.',
  });
  assert.ok(href.startsWith('mailto:kaifomate@gmail.com?subject='));
  assert.ok(href.includes('Sam%20%26%20Alex'));
  assert.ok(href.includes('sam%40example.com'));
});
