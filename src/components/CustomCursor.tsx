import { useEffect, useRef } from 'react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

export function CustomCursor() {
  const { reducedMotion, hasFinePointer } = useDeviceCapabilities();
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(false);
  const interactiveRef = useRef(false);

  useEffect(() => {
    if (reducedMotion || !hasFinePointer) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;

    const applyVisibility = (visible: boolean) => {
      if (visibleRef.current === visible) return;
      visibleRef.current = visible;
      const op = visible ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = op;
      if (dotRef.current) dotRef.current.style.opacity = op;
    };

    const applyInteractive = (interactive: boolean) => {
      if (interactiveRef.current === interactive) return;
      interactiveRef.current = interactive;
      if (ringRef.current) {
        ringRef.current.style.borderColor = interactive
          ? 'rgba(255, 85, 127, 0.8)'
          : 'rgba(146, 114, 255, 0.5)';
        ringRef.current.style.backgroundColor = interactive
          ? 'rgba(255, 85, 127, 0.1)'
          : 'transparent';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      applyVisibility(true);

      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('a, button, input, textarea, select, [role="button"], [data-cursor="interactive"]')
      );
      applyInteractive(isInteractive);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      }
    };

    const onPointerLeave = () => applyVisibility(false);

    const tick = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

      if (ringRef.current && visibleRef.current) {
        const scale = interactiveRef.current ? 1.45 : 1;
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, hasFinePointer]);

  if (reducedMotion || !hasFinePointer) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <div
        ref={ringRef}
        style={{ opacity: 0, borderColor: 'rgba(146, 114, 255, 0.5)' }}
        className="fixed top-0 left-0 h-8 w-8 rounded-full border transition-opacity duration-200"
      />
      <div
        ref={dotRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-[#FF557F] transition-opacity duration-200"
      />
    </div>
  );
}
