import type { SfxKind } from './audioEngine';

export type InputModality = 'mouse' | 'touch';

export interface InputCapabilityProbe {
  anyHoverNone: boolean;
  hoverNone: boolean;
  anyPointerFine: boolean;
}

export function resolveInitialInputMode(caps: InputCapabilityProbe): InputModality {
  if (caps.anyHoverNone || (caps.hoverNone && !caps.anyPointerFine)) {
    return 'touch';
  }
  return 'mouse';
}

export function resolveInputModeFromPointer(
  pointerType: string | undefined | null,
): InputModality | null {
  if (!pointerType) return null;
  if (pointerType === 'touch') return 'touch';
  if (pointerType === 'mouse' || pointerType === 'pen') return 'mouse';
  return 'mouse';
}

export interface PortraitTiltInput {
  nx: number; // -0.5 to 0.5
  ny: number; // -0.5 to 0.5
  reducedMotion: boolean;
  isTouch: boolean;
  maxRx?: number;
  maxRy?: number;
}

export interface PortraitTiltOutput {
  rx: number;
  ry: number;
  auraX: number;
  auraY: number;
}

export function computePortraitTilt(input: PortraitTiltInput): PortraitTiltOutput {
  if (input.reducedMotion || input.isTouch) {
    return { rx: 0, ry: 0, auraX: 50, auraY: 42 };
  }
  const maxRx = input.maxRx ?? 7.5;
  const maxRy = input.maxRy ?? 9.5;
  const cx = Math.max(-0.5, Math.min(0.5, input.nx));
  const cy = Math.max(-0.5, Math.min(0.5, input.ny));
  return {
    rx: Number((-cy * 2 * maxRx).toFixed(2)),
    ry: Number((cx * 2 * maxRy).toFixed(2)),
    auraX: Number((50 + cx * 36).toFixed(1)),
    auraY: Number((45 + cy * 32).toFixed(1)),
  };
}

export interface InteractionTargetDescriptor {
  dataSfx?: string | null;
  tagName: string;
  role?: string | null;
  inNav?: boolean;
  isSubmit?: boolean;
}

export function classifyInteractionKind(desc: InteractionTargetDescriptor): SfxKind {
  if (desc.dataSfx === 'cta' || desc.isSubmit) return 'cta';
  if (desc.dataSfx === 'project' || desc.dataSfx === 'card') return 'project';
  if (desc.dataSfx === 'social') return 'social';
  if (desc.dataSfx === '3d') return '3d';
  if (desc.dataSfx === 'nav' || desc.inNav) return 'nav';
  return 'control';
}

export interface ClickSfxGateInput {
  nowMs: number;
  lastTriggeredMs: number;
  cooldownMs: number;
  muted: boolean;
  volume: number;
  isSilent?: boolean;
}

export function shouldTriggerClickSfx(input: ClickSfxGateInput): boolean {
  if (input.muted || input.volume <= 0 || input.isSilent) return false;
  if (input.nowMs - input.lastTriggeredMs < input.cooldownMs) return false;
  return true;
}

export interface MagneticOffsetInput {
  left: number;
  top: number;
  width: number;
  height: number;
  clientX: number;
  clientY: number;
  strength?: number;
  maxPx?: number;
}

export function computeMagneticOffset(input: MagneticOffsetInput): { x: number; y: number } {
  const { left, top, width, height, clientX, clientY, strength = 0.22, maxPx = 7 } = input;
  if (width <= 0 || height <= 0) return { x: 0, y: 0 };
  const cx = left + width / 2;
  const cy = top + height / 2;
  const dx = (clientX - cx) * strength;
  const dy = (clientY - cy) * strength;
  return {
    x: Number(Math.max(-maxPx, Math.min(maxPx, dx)).toFixed(2)),
    y: Number(Math.max(-maxPx, Math.min(maxPx, dy)).toFixed(2)),
  };
}

export function findInteractiveElement(start: EventTarget | null): HTMLElement | null {
  if (!(start instanceof Element)) return null;
  if (start.closest('input:not([type="range"]), textarea, select')) {
    return null;
  }
  return start.closest<HTMLElement>(
    '[data-sfx], a[href], button:not(:disabled), [role="button"], input[type="range"]',
  );
}

export function getElementSfxKind(el: HTMLElement): SfxKind {
  const dataSfx = el.getAttribute('data-sfx');
  const tagName = el.tagName.toLowerCase();
  const isSubmit = tagName === 'button' && (el as HTMLButtonElement).type === 'submit';
  const inNav = Boolean(el.closest('nav, header'));
  return classifyInteractionKind({
    dataSfx,
    tagName,
    role: el.getAttribute('role'),
    inNav,
    isSubmit,
  });
}
