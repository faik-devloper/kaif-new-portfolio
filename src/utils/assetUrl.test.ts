import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isStaticHostingEnvironment,
  normalizeBasePath,
  resolveApiUrl,
  resolvePagesBasePath,
  resolvePublicAsset,
} from './assetUrl';

test('normalizeBasePath normalizes empty, root, relative, and subpath strings', () => {
  assert.equal(normalizeBasePath(undefined), '/');
  assert.equal(normalizeBasePath(''), '/');
  assert.equal(normalizeBasePath('/'), '/');
  assert.equal(normalizeBasePath('./'), './');
  assert.equal(normalizeBasePath('kaif-portfolio'), '/kaif-portfolio/');
  assert.equal(normalizeBasePath('/kaif-portfolio'), '/kaif-portfolio/');
  assert.equal(normalizeBasePath('/kaif-portfolio/'), '/kaif-portfolio/');
});

test('resolvePagesBasePath prioritizes explicit VITE_BASE_PATH then GitHub repository type', () => {
  assert.equal(
    resolvePagesBasePath({
      VITE_BASE_PATH: '/custom-path/',
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'kaifali68791-creator/ignored-repo',
    }),
    '/custom-path/',
  );

  assert.equal(
    resolvePagesBasePath({
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'kaifali68791-creator/kaif-beyond-the-screen',
    }),
    '/kaif-beyond-the-screen/',
  );

  assert.equal(
    resolvePagesBasePath({
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'kaifali68791-creator/kaifali68791-creator.github.io',
    }),
    '/',
  );

  assert.equal(resolvePagesBasePath({}), '/');
});

test('resolvePublicAsset joins asset paths cleanly across root and subpath bases', () => {
  assert.equal(
    resolvePublicAsset('/assets/aistudio/kaif_ali___26502dfe.png', '/'),
    '/assets/aistudio/kaif_ali___26502dfe.png',
  );
  assert.equal(
    resolvePublicAsset('/assets/aistudio/kaif_ali___26502dfe.png', '/kaif-portfolio/'),
    '/kaif-portfolio/assets/aistudio/kaif_ali___26502dfe.png',
  );
  assert.equal(
    resolvePublicAsset('assets/aistudio/image_a913dd8e.png', '/kaif-portfolio'),
    '/kaif-portfolio/assets/aistudio/image_a913dd8e.png',
  );
  assert.equal(
    resolvePublicAsset('/assets/aistudio/image_a913dd8e.png', './'),
    './assets/aistudio/image_a913dd8e.png',
  );
});

test('resolveApiUrl supports same-origin Express routes and external hosted API URLs', () => {
  assert.equal(resolveApiUrl('/api/contact', ''), '/api/contact');
  assert.equal(
    resolveApiUrl('/api/contact', 'https://kaif-contact-api.onrender.com/'),
    'https://kaif-contact-api.onrender.com/api/contact',
  );
  assert.equal(
    resolveApiUrl('api/contact/status', 'https://kaif-contact-api.onrender.com'),
    'https://kaif-contact-api.onrender.com/api/contact/status',
  );
});

test('isStaticHostingEnvironment detects static Pages hosts only when no external API is set', () => {
  assert.equal(
    isStaticHostingEnvironment({ staticEnv: 'true', apiBaseUrl: '' }),
    true,
  );
  assert.equal(
    isStaticHostingEnvironment({
      staticEnv: 'true',
      apiBaseUrl: 'https://kaif-api.onrender.com',
    }),
    false,
  );
  assert.equal(
    isStaticHostingEnvironment({
      hostname: 'kaifali68791-creator.github.io',
      apiBaseUrl: '',
    }),
    true,
  );
  assert.equal(
    isStaticHostingEnvironment({
      hostname: 'localhost',
      apiBaseUrl: '',
    }),
    false,
  );
});
