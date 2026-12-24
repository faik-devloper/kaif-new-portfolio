import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {resolvePagesBasePath} from './src/utils/assetUrl.ts';

export default defineConfig(() => {
  const base = resolvePagesBasePath(process.env);
  const rootDir = import.meta.dirname;

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and injects resolved base path into dist/404.html
      // for GitHub Pages subpath SPA redirects.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const dist404 = path.resolve(distDir, '404.html');
          const redirectTargetRaw = process.env.VITE_PAGES_REDIRECT_URL?.trim() ?? '';
          if (redirectTargetRaw) {
            const parsedTarget = new URL(redirectTargetRaw);
            if (parsedTarget.protocol !== 'https:' && parsedTarget.protocol !== 'http:') {
              throw new Error(`Invalid VITE_PAGES_REDIRECT_URL protocol: ${parsedTarget.protocol}`);
            }
            const normalizedTarget = parsedTarget.href.endsWith('/')
              ? parsedTarget.href
              : `${parsedTarget.href}/`;
            const escapeHtml = (value: string) =>
              value
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
            const safeTargetAttr = escapeHtml(normalizedTarget);
            const safeBaseAttr = escapeHtml(base);

            const buildRedirectHtml = (isNotFoundPage: boolean): string => {
              const robotsContent = isNotFoundPage ? 'noindex, nofollow' : 'index, follow';
              return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>KAIF — Moved to kaifmate.web.app</title>
    <meta name="robots" content="${robotsContent}" />
    <link rel="canonical" href="${safeTargetAttr}" />
    <meta http-equiv="refresh" content="0; url=${safeTargetAttr}" />
    <meta name="theme-color" content="#060608" />
    <link rel="icon" href="${safeBaseAttr}favicon.ico" sizes="16x16 32x32 48x48" />
    <link rel="icon" type="image/svg+xml" href="${safeBaseAttr}favicon.svg" />
    <script>
      (function () {
        var target = ${JSON.stringify(normalizedTarget)};
        var base = ${JSON.stringify(base)};
        if (!base.endsWith('/')) base = base + '/';
        var l = window.location;
        var rel = l.pathname.indexOf(base) === 0
          ? l.pathname.slice(base.length)
          : l.pathname.replace(/^\\/+/, '');
        rel = rel.replace(/^index\\.html$/i, '').replace(/^\\/+/, '');
        l.replace(target + rel + l.search + l.hash);
      })();
    </script>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#060608;color:#f4f4f6;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:2rem;">
    <main>
      <p style="font-size:0.75rem;letter-spacing:0.2em;text-transform:uppercase;color:#ef4444;margin:0 0 0.75rem;">Site Moved</p>
      <h1 style="font-size:1.5rem;margin:0 0 0.75rem;">KAIF — Beyond The Screen</h1>
      <p style="font-size:0.95rem;color:#a1a1aa;margin:0 0 1.25rem;">
        Redirecting to the primary portfolio at
        <a href="${safeTargetAttr}" style="color:#f87171;text-decoration:underline;">${safeTargetAttr}</a>.
      </p>
      <p style="margin:0;">
        <a href="${safeTargetAttr}" style="display:inline-block;padding:0.65rem 1.25rem;background:#b91c1c;color:#ffffff;text-decoration:none;font-weight:600;font-size:0.875rem;">Continue to Portfolio</a>
      </p>
    </main>
  </body>
</html>
`;
            };

            const distIndex = path.resolve(distDir, 'index.html');
            if (fs.existsSync(distDir)) {
              fs.writeFileSync(distIndex, buildRedirectHtml(false), 'utf8');
              fs.writeFileSync(dist404, buildRedirectHtml(true), 'utf8');
            }
            return;
          }

          if (fs.existsSync(dist404)) {
            const raw404 = fs.readFileSync(dist404, 'utf8');
            fs.writeFileSync(dist404, raw404.replace(/__APP_BASE__/g, base), 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'three',
        'three/addons/environments/RoomEnvironment.js',
        'lucide-react',
        'motion',
      ],
    },
    build: {
      outDir: 'dist',
      target: 'es2020',
      cssCodeSplit: true,
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) {
              return 'vendor-three';
            }
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
