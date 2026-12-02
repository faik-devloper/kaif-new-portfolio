import { useEffect, useRef, useState } from 'react';
import { findInteractiveElement, getElementSfxKind } from '../utils/interactiveUi';

type CursorMode = 'default' | 'cta' | 'project' | 'nav' | 'social' | '3d' | 'control';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<CursorMode>('default');
  const pressedRef = useRef(false);
  const visibleRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const anyFine =
      window.matchMedia('(any-pointer: fine)').matches ||
      window.matchMedia('(pointer: fine)').matches;
    if (anyFine) {
      setEnabled(true);
    }

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        visibleRef.current = false;
        return;
      }
      setEnabled(true);
      visibleRef.current = true;
      targetX = e.clientX;
      targetY = e.clientY;
      const interactive = findInteractiveElement(e.target);
      modeRef.current = interactive ? getElementSfxKind(interactive) : 'default';
    };

    const onLeaveWindow = () => {
      visibleRef.current = false;
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        visibleRef.current = false;
        return;
      }
      pressedRef.current = true;
    };

    const onUp = () => {
      pressedRef.current = false;
    };

    let disposed = false;
    const tick = () => {
      rafId = 0;
      if (disposed || document.hidden) return;
      currentX += (targetX - currentX) * 0.38;
      currentY += (targetY - currentY) * 0.38;

      const mode = modeRef.current;
      const pressed = pressedRef.current;
      const isInteractive = mode !== 'default';

      if (ringRef.current) {
        const baseScale =
          mode === 'cta'
            ? 1.58
            : mode === 'project' || mode === '3d'
              ? 1.46
              : isInteractive
                ? 1.36
                : 1;
        const finalScale = pressed ? baseScale * 0.78 : baseScale;
        ringRef.current.style.opacity = visibleRef.current ? '1' : '0';
        ringRef.current.style.transform = `translate3d(${currentX - 16}px, ${currentY - 16}px, 0) scale(${finalScale})`;
        ringRef.current.style.borderColor = pressed
          ? 'rgba(248, 113, 113, 1)'
          : isInteractive
            ? 'rgba(239, 68, 68, 0.95)'
            : 'rgba(244, 244, 246, 0.34)';
        ringRef.current.style.boxShadow = pressed
          ? '0 0 22px rgba(239, 68, 68, 0.85), inset 0 0 10px rgba(239, 68, 68, 0.3)'
          : isInteractive
            ? '0 0 16px rgba(220, 38, 38, 0.55), inset 0 0 8px rgba(220, 38, 38, 0.18)'
            : 'none';
      }

      if (dotRef.current) {
        const dotScale = pressed ? 1.75 : isInteractive ? 0.72 : 1;
        dotRef.current.style.opacity = visibleRef.current ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${targetX - 3}px, ${targetY - 3}px, 0) scale(${dotScale})`;
        dotRef.current.style.backgroundColor =
          pressed || isInteractive ? 'rgba(239, 68, 68, 1)' : 'rgba(244, 244, 246, 0.85)';
        dotRef.current.style.boxShadow =
          pressed || isInteractive ? '0 0 10px rgba(239, 68, 68, 0.9)' : 'none';
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeaveWindow);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeaveWindow);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        data-testid="custom-cursor-ring"
        aria-hidden="true"
        className="fixed top-0 left-0 w-8 h-8 rounded-full border pointer-events-none z-[90] transition-[border-color,box-shadow,opacity] duration-150 will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)', opacity: 0 }}
      />
      <div
        ref={dotRef}
        data-testid="custom-cursor-dot"
        aria-hidden="true"
        className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full pointer-events-none z-[90] transition-[background-color,box-shadow,opacity] duration-150 will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)', opacity: 0 }}
      />
    </>
  );
}
