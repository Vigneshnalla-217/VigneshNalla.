import { useEffect, useRef } from 'react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { safeStorageSet } from '../utils/safeBrowser';

interface CinematicPreloaderProps {
  active: boolean;
  onComplete: () => void;
}

export function CinematicPreloader({ active, onComplete }: CinematicPreloaderProps) {
  const { reducedMotion } = useDeviceCapabilities();
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    safeStorageSet('session', 'vn_intro_seen', '1');
    onCompleteRef.current();
  };

  useEffect(() => {
    if (!active) return;
    completedRef.current = false;

    if (reducedMotion) {
      finishIntro();
      return;
    }

    // Short, crisp ~1.15s booting intro (never blocks content past 1.2s)
    const timer = window.setTimeout(() => {
      finishIntro();
    }, 1150);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [active, reducedMotion]);

  if (!active || reducedMotion) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Opening animation for Vignesh Nalla"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#050408] px-4 select-none animate-in fade-in duration-150"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-48 w-80 rounded-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,49,88,0.28),transparent_60%),radial-gradient(circle_at_70%_50%,rgba(152,91,255,0.28),transparent_60%)] blur-2xl"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="inline-flex items-baseline gap-2 font-display text-3xl sm:text-5xl font-extrabold tracking-[0.08em]">
          <span className="text-[#FF3158]">VIGNESH</span>
          <span className="bg-gradient-to-r from-[#F5F1F7] to-[#9272FF] bg-clip-text text-transparent">
            NALLA
          </span>
        </div>
        <p className="mt-3 font-mono text-[11px] sm:text-xs font-medium tracking-[0.18em] text-[#A69EAC]">
          STUDENT · ASPIRING SOFTWARE DEVELOPER
        </p>

        {/* Smooth 1.1s progress sweep */}
        <div className="mt-5 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#FF557F] via-[#C44D9E] to-[#9272FF]"
            style={{
              animation: 'bootSweep 1.05s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={finishIntro}
        aria-label="Skip opening animation"
        className="absolute right-5 bottom-6 sm:right-8 sm:bottom-8 z-20 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#100C16]/90 px-4 py-2 text-xs font-medium text-[#A69EAC] transition-colors duration-150 hover:border-[#FF557F]/60 hover:text-[#F5F1F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
      >
        Skip Intro
      </button>

      <style>{`
        @keyframes bootSweep {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
}
