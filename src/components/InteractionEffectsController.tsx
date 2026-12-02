import { useEffect, useRef } from 'react';
import { audioEngine } from '../utils/audioEngine';
import {
  computeMagneticOffset,
  findInteractiveElement,
  getElementSfxKind,
  resolveInitialInputMode,
  resolveInputModeFromPointer,
  shouldTriggerClickSfx,
} from '../utils/interactiveUi';

export function InteractionEffectsController() {
  const activeMagneticElRef = useRef<HTMLElement | null>(null);
  const lastClickAtRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const initialMode = resolveInitialInputMode({
      anyHoverNone: window.matchMedia('(any-hover: none)').matches,
      hoverNone: window.matchMedia('(hover: none)').matches,
      anyPointerFine: window.matchMedia('(any-pointer: fine)').matches,
    });
    document.documentElement.dataset.input = initialMode;

    const syncInputMode = (pointerType: string | undefined) => {
      const next = resolveInputModeFromPointer(pointerType);
      if (next && document.documentElement.dataset.input !== next) {
        document.documentElement.dataset.input = next;
      }
    };

    const resetMagnetic = (el: HTMLElement | null) => {
      if (el) {
        el.style.translate = '';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      syncInputMode(e.pointerType);
      if (e.pointerType === 'touch') {
        resetMagnetic(activeMagneticElRef.current);
        activeMagneticElRef.current = null;
      }
    };

    const onPointerOut = (e: PointerEvent) => {
      const magEl =
        e.target instanceof Element ? e.target.closest<HTMLElement>('[data-magnetic]') : null;
      if (
        magEl &&
        (!e.relatedTarget || !(e.relatedTarget instanceof Node) || !magEl.contains(e.relatedTarget))
      ) {
        resetMagnetic(magEl);
        if (activeMagneticElRef.current === magEl) {
          activeMagneticElRef.current = null;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      syncInputMode(e.pointerType);
      if (reducedMotion || e.pointerType === 'touch') return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const magEl = target.closest<HTMLElement>('[data-magnetic]');
      if (activeMagneticElRef.current && activeMagneticElRef.current !== magEl) {
        resetMagnetic(activeMagneticElRef.current);
      }
      activeMagneticElRef.current = magEl;
      if (magEl) {
        const rect = magEl.getBoundingClientRect();
        const offset = computeMagneticOffset({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          clientX: e.clientX,
          clientY: e.clientY,
          strength: 0.2,
          maxPx: 6,
        });
        magEl.style.translate = `${offset.x}px ${offset.y}px`;
      }

      const spotEl = target.closest<HTMLElement>('[data-spotlight]');
      if (spotEl) {
        const rect = spotEl.getBoundingClientRect();
        spotEl.style.setProperty('--spot-x', `${Math.round(e.clientX - rect.left)}px`);
        spotEl.style.setProperty('--spot-y', `${Math.round(e.clientY - rect.top)}px`);
      }
    };

    const onClick = (e: MouseEvent) => {
      const targetEl = findInteractiveElement(e.target);
      if (!targetEl) return;

      // Visual click flash (works cleanly on both desktop and touch)
      targetEl.classList.add('is-clicked');
      window.setTimeout(() => {
        targetEl.classList.remove('is-clicked');
      }, 220);

      const snap = audioEngine.getSnapshot();
      const now = performance.now();
      const allowed = shouldTriggerClickSfx({
        nowMs: now,
        lastTriggeredMs: lastClickAtRef.current,
        cooldownMs: 75,
        muted: snap.muted,
        volume: snap.volume,
        isSilent: targetEl.getAttribute('data-sfx') === 'silent',
      });
      if (!allowed) return;

      lastClickAtRef.current = now;
      audioEngine.playClickSfx(getElementSfxKind(targetEl));
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('click', onClick);
      resetMagnetic(activeMagneticElRef.current);
    };
  }, []);

  return null;
}
