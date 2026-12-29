import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  Code2,
  Download,
  GraduationCap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { useTypewriter } from '../hooks/useTypewriter';
import { isCapable3DDevice } from '../utils/safeBrowser';
import { PortraitDisintegration } from './PortraitDisintegration';
import { SectionErrorBoundary } from './SectionErrorBoundary';
import { TiltSurface } from './TiltSurface';

const HeroScene3D = lazy(() =>
  import('./HeroScene3D').then((mod) => ({ default: mod.HeroScene3D }))
);

interface HeroSectionProps {
  theme: 'dark' | 'light';
  sceneEnabled?: boolean;
}

export function HeroSection({ theme, sceneEnabled = true }: HeroSectionProps) {
  const { reducedMotion, hasFinePointer, isLowSpec } = useDeviceCapabilities();
  const sectionRef = useRef<HTMLElement>(null);
  const [enable3D, setEnable3D] = useState(false);

  const typedText = useTypewriter({
    phrases: portfolioConfig.personal.typingPhrases,
    disabled: reducedMotion,
  });

  // Load Three.js ONLY after intro completes, hero is visible, and device supports WebGL cleanly
  useEffect(() => {
    if (!sceneEnabled || reducedMotion || isLowSpec || theme === 'light') {
      setEnable3D(false);
      return;
    }

    const section = sectionRef.current;
    if (!section) return;

    let cancelled = false;
    let idleId: number | null = null;
    let fallbackTimer: number | null = null;

    const scheduleMount = () => {
      if (cancelled) return;
      if (!isCapable3DDevice()) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(() => {
          if (!cancelled) setEnable3D(true);
        }, { timeout: 900 });
      } else {
        fallbackTimer = window.setTimeout(() => {
          if (!cancelled) setEnable3D(true);
        }, 250);
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            scheduleMount();
            obs.disconnect();
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(section);
      return () => {
        cancelled = true;
        obs.disconnect();
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleId);
        }
        if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      };
    }

    scheduleMount();
    return () => {
      cancelled = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, [sceneEnabled, reducedMotion, isLowSpec, theme]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  // Subtle magnetic button offset on desktop pointer devices
  const handleMagneticMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || !hasFinePointer) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleMagneticLeave = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative flex min-h-screen flex-col justify-center overflow-x-clip pt-20 pb-12"
    >
      {/* Lightweight CSS Aurora Fallback & Atmosphere */}
      <div
        aria-hidden="true"
        className="animate-aurora-shift pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_70%_28%,rgba(146,114,255,0.16),transparent_65%),radial-gradient(ellipse_55%_45%_at_18%_72%,rgba(255,85,127,0.14),transparent_65%)]"
      />

      {/* Lazy-Loaded Three.js Stage on Capable Devices (starts after intro completes) */}
      {sceneEnabled && enable3D && (
        <SectionErrorBoundary silentFallback={null}>
          <Suspense fallback={null}>
            <HeroScene3D />
          </Suspense>
        </SectionErrorBoundary>
      )}

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Kinetic Typography, Actions & Live Code Card */}
          <div className="lg:col-span-7">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-sm font-medium tracking-[0.2em] text-[var(--vn-accent-crimson)]"
            >
              {portfolioConfig.personal.greeting}
            </motion.p>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 font-display text-[2.2rem] min-[390px]:text-4xl font-extrabold tracking-tight text-[var(--vn-ink)] sm:text-5xl lg:text-6xl xl:text-[4.25rem] xl:leading-[1.03]"
            >
              <span className="animate-gradient-text bg-gradient-to-r from-[var(--vn-ink)] via-[#FF557F] to-[#9272FF] bg-clip-text text-transparent">
                {portfolioConfig.personal.fullName}
              </span>
            </motion.h1>

            <div className="mt-4 flex min-h-[2.25rem] items-center">
              <p className="font-display text-lg font-semibold text-[var(--vn-ink)] sm:text-2xl">
                <span>{typedText}</span>
                {!reducedMotion && (
                  <span
                    aria-hidden="true"
                    className="ml-1 inline-block h-6 w-[2px] align-middle bg-[#FF557F]"
                  />
                )}
              </p>
            </div>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--vn-muted)] sm:text-lg">
              {portfolioConfig.personal.heroIntro}
            </p>

            {/* Primary CTAs + Conditional Resume Button */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => scrollTo('studyhub')}
                onPointerMove={handleMagneticMove}
                onPointerLeave={handleMagneticLeave}
                className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#C44D9E] px-6 py-3 text-base font-semibold text-[#09070D] transition-all duration-200 hover:brightness-110 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
              >
                <span>Open Study Hub</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('contact')}
                onPointerMove={handleMagneticMove}
                onPointerLeave={handleMagneticLeave}
                className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-6 py-3 text-base font-semibold text-[var(--vn-ink)] transition-all duration-200 hover:border-[#9272FF]/60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9272FF]"
              >
                <span>Contact Me</span>
                <ArrowDownRight className="h-4 w-4 text-[#9272FF] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              {portfolioConfig.personal.resumeUrl && (
                <a
                  href={portfolioConfig.personal.resumeUrl}
                  download
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-5 py-3 text-sm font-semibold text-[var(--vn-ink)] hover:border-[#FF557F]/55 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-[#FF557F]" />
                  <span>{portfolioConfig.personal.resumeLabel}</span>
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Masked Studio / Cutout Portrait + Highlights */}
          <div className="relative mx-auto w-full max-w-xs min-[400px]:max-w-sm lg:col-span-5 lg:max-w-md">
            <TiltSurface maxTiltDeg={5}>
              <PortraitDisintegration />
            </TiltSurface>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-0 sm:block">
              <div className="animate-subtle-float sm:absolute sm:-left-6 sm:top-8 lg:-left-4 xl:-left-8 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)]/95 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-xl">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 shrink-0 text-[#FF557F]" />
                  <div>
                    <p className="text-[11px] font-medium text-[var(--vn-muted)]">
                      {portfolioConfig.personal.floatingHighlights[0].label}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--vn-ink)]">
                      {portfolioConfig.personal.floatingHighlights[0].value}
                    </p>
                  </div>
                </div>
              </div>

              <div className="animate-subtle-float-delayed sm:absolute sm:-right-4 sm:bottom-16 lg:-right-3 xl:-right-6 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)]/95 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-xl">
                <div className="flex items-center gap-2.5">
                  <Code2 className="h-4 w-4 shrink-0 text-[#9272FF]" />
                  <div>
                    <p className="text-[11px] font-medium text-[var(--vn-muted)]">
                      {portfolioConfig.personal.floatingHighlights[1].label}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--vn-ink)]">
                      {portfolioConfig.personal.floatingHighlights[1].value}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Summary Row Below Hero Split */}
        <div className="mt-16 grid grid-cols-2 gap-6 border-t border-[var(--vn-border)] pt-8 sm:grid-cols-4">
          <div>
            <p className="text-sm font-medium text-[var(--vn-muted)]">Current Stage</p>
            <p className="mt-1 font-display text-base font-semibold text-[var(--vn-ink)]">
              Intermediate 2nd Year
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--vn-muted)]">Academic Stream</p>
            <p className="mt-1 font-display text-base font-semibold text-[var(--vn-ink)]">
              MPC
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--vn-muted)]">Core Languages</p>
            <p className="mt-1 font-display text-base font-semibold text-[var(--vn-ink)]">
              Python &amp; Java
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--vn-muted)]">Focus Area</p>
            <p className="mt-1 font-display text-base font-semibold text-[#FF557F]">
              Software &amp; AI
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
