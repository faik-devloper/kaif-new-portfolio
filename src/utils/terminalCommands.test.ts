import test from 'node:test';
import assert from 'node:assert/strict';
import { runTerminalCommand } from './terminalCommands';

test('help command returns available commands', () => {
  const res = runTerminalCommand('help');
  assert.ok(res.entries.length >= 5);
  assert.equal(res.action, undefined);
});

test('whoami command includes Kaif identity', () => {
  const res = runTerminalCommand('whoami');
  const joined = res.entries.map((e) => e.text).join('\n');
  assert.ok(joined.includes('KAIF'));
  assert.ok(joined.includes('English'));
});

test('goto command navigates to valid section and rejects unknown section', () => {
  const valid = runTerminalCommand('goto projects');
  assert.deepEqual(valid.action, { navigateSection: 'projects' });

  const invalid = runTerminalCommand('goto nowhere');
  assert.equal(invalid.action, undefined);
  assert.equal(invalid.entries[0]?.kind, 'error');
});

test('clear and exit commands emit expected actions', () => {
  assert.equal(runTerminalCommand('clear').action, 'clear');
  assert.equal(runTerminalCommand('exit').action, 'close');
});

test('socials and projects commands never expose personal contact details', () => {
  const combined = [
    ...runTerminalCommand('socials').entries,
    ...runTerminalCommand('projects').entries,
  ]
    .map((e) => e.text)
    .join('\n');

  assert.ok(!combined.includes('kaifomate'));
  assert.ok(!combined.includes('9504283875'));
  assert.ok(!combined.includes('kaifali68791'));
  assert.ok(!combined.includes('kaifa1i'));
});
