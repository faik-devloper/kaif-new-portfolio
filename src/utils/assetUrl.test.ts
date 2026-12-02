import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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

test('all optimized media and original certificates exist and resolve under /kaif-new-portfolio/', () => {
  const publicDir = path.resolve(import.meta.dirname, '../../public');
  const requiredAssets = [
    'assets/optimized/apex-velocity-web.mp4',
    'assets/optimized/apex-velocity-poster.webp',
    'assets/optimized/apex-velocity-poster.jpg',
    'assets/optimized/kaif-portrait-800w.webp',
    'assets/optimized/kaif-portrait-1365w.webp',
    'assets/optimized/smart-math-800w.webp',
    'assets/optimized/smart-math-1302w.webp',
    'assets/optimized/previous-portfolio-800w.webp',
    'assets/optimized/previous-portfolio-1280w.webp',
    'assets/thumbnails/cert-sih-2026-480w.webp',
    'assets/thumbnails/cert-sih-2026-800w.webp',
    'assets/thumbnails/cert-sih-2026-thumb.jpg',
    'assets/thumbnails/cert-codesprint-2026-480w.webp',
    'assets/thumbnails/cert-codesprint-2026-800w.webp',
    'assets/thumbnails/cert-codesprint-2026-thumb.jpg',
    'assets/thumbnails/cert-bseb-2024-480w.webp',
    'assets/thumbnails/cert-bseb-2024-800w.webp',
    'assets/thumbnails/cert-bseb-2024-thumb.jpg',
    'assets/thumbnails/cert-bseb-provisional-2024-480w.webp',
    'assets/thumbnails/cert-bseb-provisional-2024-800w.webp',
    'assets/thumbnails/cert-bseb-provisional-2024-thumb.jpg',
    'assets/aistudio/Apex_Velocity___3D_Circuit_Car_Racing_2026-12-02_05-20-25_c68aec74.mp4',
    'assets/aistudio/image_a913dd8e.png',
    'assets/aistudio/image_c1ba6700.png',
    'assets/aistudio/image_2fb88016.png',
    'assets/aistudio/image_0d4c3cc2.png',
  ];

  for (const rel of requiredAssets) {
    assert.equal(fs.existsSync(path.join(publicDir, rel)), true, `Missing asset: ${rel}`);
    assert.equal(
      resolvePublicAsset(rel, '/kaif-new-portfolio/'),
      `/kaif-new-portfolio/${rel}`,
    );
  }
});
