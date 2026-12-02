export const MIN_CERT_ZOOM = 1;
export const MAX_CERT_ZOOM = 3;
export const CERT_ZOOM_STEP = 0.25;

export function clampCertZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_CERT_ZOOM;
  const clamped = Math.min(MAX_CERT_ZOOM, Math.max(MIN_CERT_ZOOM, zoom));
  return Math.round(clamped * 100) / 100;
}

export function stepCertZoom(currentZoom: number, direction: 'in' | 'out'): number {
  const delta = direction === 'in' ? CERT_ZOOM_STEP : -CERT_ZOOM_STEP;
  return clampCertZoom(currentZoom + delta);
}

export function wrapCertificateIndex(
  currentIndex: number,
  direction: 'prev' | 'next',
  totalCount: number,
): number {
  if (totalCount <= 0) return -1;
  const safeCurrent = ((Math.trunc(currentIndex) % totalCount) + totalCount) % totalCount;
  return direction === 'next'
    ? (safeCurrent + 1) % totalCount
    : (safeCurrent - 1 + totalCount) % totalCount;
}
