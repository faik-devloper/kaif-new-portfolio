export interface BasePathEnv {
  VITE_BASE_PATH?: string;
  GITHUB_ACTIONS?: string;
  GITHUB_REPOSITORY?: string;
}

export interface StaticHostCheckOptions {
  staticEnv?: string;
  apiBaseUrl?: string;
  hostname?: string;
}

/**
 * Normalizes a deployment base path so Vite and asset helpers consistently
 * receive '/' , './', or '/<subpath>/'.
 */
export function normalizeBasePath(basePath?: string): string {
  const trimmed = basePath?.trim() ?? '';
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  if (trimmed === '.' || trimmed === './') {
    return './';
  }
  const withoutEdgeSlashes = trimmed.replace(/^\/+|\/+$/g, '');
  if (!withoutEdgeSlashes) {
    return '/';
  }
  return `/${withoutEdgeSlashes}/`;
}

/**
 * Resolves Vite's `base` option for local development, root custom domains,
 * or GitHub Pages project subpaths (`https://<user>.github.io/<repo>/`).
 */
export function resolvePagesBasePath(env: BasePathEnv): string {
  if (env.VITE_BASE_PATH && env.VITE_BASE_PATH.trim().length > 0) {
    return normalizeBasePath(env.VITE_BASE_PATH);
  }

  if (env.GITHUB_ACTIONS === 'true' && env.GITHUB_REPOSITORY) {
    const [owner = '', repo = ''] = env.GITHUB_REPOSITORY.split('/');
    if (!repo) {
      return '/';
    }
    if (owner && repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      return '/';
    }
    return normalizeBasePath(repo);
  }

  return '/';
}

function readRuntimeBaseUrl(): string {
  const metaEnv = (import.meta as { env?: { BASE_URL?: string } }).env;
  return metaEnv?.BASE_URL ?? '/';
}

function readRuntimeApiBaseUrl(): string {
  const metaEnv = (import.meta as { env?: { VITE_API_BASE_URL?: string } }).env;
  return metaEnv?.VITE_API_BASE_URL ?? '';
}

function readRuntimeStaticEnv(): string | undefined {
  const metaEnv = (import.meta as { env?: { VITE_STATIC_HOST?: string } }).env;
  return metaEnv?.VITE_STATIC_HOST;
}

/**
 * Resolves a file inside `/public` against Vite's configured `BASE_URL`
 * so images and videos load cleanly on both `/` and `/<repo>/` subpaths.
 */
export function resolvePublicAsset(assetPath: string, baseUrl?: string): string {
  const rawBase = baseUrl ?? readRuntimeBaseUrl();
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanAsset = assetPath.replace(/^\/+/, '');
  return `${base}${cleanAsset}`;
}

/**
 * Resolves backend API routes against an optional `VITE_API_BASE_URL`
 * when the Express backend is hosted separately from static GitHub Pages.
 */
export function resolveApiUrl(endpointPath: string, apiBaseUrl?: string): string {
  const rawApiBase = (apiBaseUrl ?? readRuntimeApiBaseUrl()).trim().replace(/\/+$/, '');
  const cleanEndpoint = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  return `${rawApiBase}${cleanEndpoint}`;
}

/**
 * Detects whether the frontend is running on static hosting (such as GitHub Pages)
 * with no separate backend API URL configured, avoiding pointless 404/405 API calls.
 */
export function isStaticHostingEnvironment(opts?: StaticHostCheckOptions): boolean {
  const apiBase = (opts?.apiBaseUrl ?? readRuntimeApiBaseUrl()).trim();
  if (apiBase.length > 0) {
    return false;
  }

  const staticEnv = opts?.staticEnv ?? readRuntimeStaticEnv();
  if (staticEnv === 'true') {
    return true;
  }

  const hostname =
    opts?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  return hostname.toLowerCase().endsWith('.github.io');
}
