import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, Download } from 'lucide-react';
import { motion } from 'motion/react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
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

  // Mount Three.js only on large desktop viewports after the intro finishes
  useEffect(() => {
    if (!sceneEnabled || reducedMotion || isLowSpec || theme === 'light') {
      setEnable3D(false);
      return;
    }

    const section = sectionRef.current;
    if (!section || typeof window === 'undefined') return;

    let cancelled = false;
    let idleId: number | null = null;
    let fallbackTimer: number | null = null;

    const isLargeDesktop = () => window.innerWidth >= 1024;

    const scheduleMount = () => {
      if (cancelled || !isLargeDesktop() || !isCapable3DDevice()) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(
          () => {
            if (!cancelled && isLargeDesktop()) setEnable3D(true);
          },
          { timeout: 900 }
        );
      } else {
        fallbackTimer = window.setTimeout(() => {
          if (!cancelled && isLargeDesktop()) setEnable3D(true);
        }, 250);
      }
    };

    const handleResize = () => {
      if (!isLargeDesktop()) {
        setEnable3D(false);
      }
    };
    window.addEventListener('resize', handleResize, { passive: true });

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
        window.removeEventListener('resize', handleResize);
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
      window.removeEventListener('resize', handleResize);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, [sceneEnabled, reducedMotion, isLowSpec, theme]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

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
      id="founder"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-x-clip pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      {/* Subtle CSS aurora backdrop */}
      <div
        aria-hidden="true"
        className="animate-aurora-shift pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_72%_28%,rgba(146,114,255,0.16),transparent_65%),radial-gradient(ellipse_55%_45%_at_18%_72%,rgba(255,85,127,0.14),transparent_65%)]"
      />

      {/* Lazy Three.js stage on large desktops only */}
      {sceneEnabled && enable3D && (
        <SectionErrorBoundary silentFallback={null}>
          <Suspense fallback={null}>
            <HeroScene3D />
          </Suspense>
        </SectionErrorBoundary>
      )}

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left column: founder kicker, name, single concise sentence, two CTAs */}
          <div className="lg:col-span-7">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-xs sm:text-sm font-medium uppercase tracking-[0.2em] text-[var(--vn-accent-crimson)]"
            >
              {portfolioConfig.personal.greeting}
            </motion.p>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 font-display text-[2.4rem] min-[390px]:text-5xl font-extrabold tracking-tight text-[var(--vn-ink)] sm:text-6xl lg:text-7xl xl:text-[4.75rem] xl:leading-[1.02] [text-wrap:balance]"
            >
              <span className="animate-gradient-text bg-gradient-to-r from-[var(--vn-ink)] via-[#FF557F] to-[#9272FF] bg-clip-text text-transparent">
                {portfolioConfig.personal.fullName}
              </span>
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-lg text-base leading-relaxed text-[var(--vn-muted)] sm:text-xl"
            >
              {portfolioConfig.personal.heroIntro}
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                type="button"
                onClick={() => scrollTo('contact')}
                onPointerMove={handleMagneticMove}
                onPointerLeave={handleMagneticLeave}
                className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#C44D9E] px-6 py-3 text-base font-semibold text-[#09070D] transition-all duration-200 hover:brightness-110 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
              >
                <span>Contact</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('gallery')}
                onPointerMove={handleMagneticMove}
                onPointerLeave={handleMagneticLeave}
                className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-6 py-3 text-base font-semibold text-[var(--vn-ink)] transition-all duration-200 hover:border-[#9272FF]/60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9272FF]"
              >
                <span>Gallery</span>
                <ArrowDownRight className="h-4 w-4 text-[#9272FF] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              {portfolioConfig.personal.resumeUrl && (
                <a
                  href={portfolioConfig.personal.resumeUrl}
                  download
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-5 py-3 text-sm font-semibold text-[var(--vn-ink)] hover:border-[#FF557F]/55 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-[#FF557F]" />
                  <span>{portfolioConfig.personal.resumeLabel}</span>
                </a>
              )}
            </motion.div>
          </div>

          {/* Right column: clean portrait with subtle tilt */}
          <div className="relative mx-auto w-full max-w-xs min-[400px]:max-w-sm lg:col-span-5 lg:max-w-md">
            <TiltSurface maxTiltDeg={5}>
              <PortraitDisintegration />
            </TiltSurface>
          </div>
        </div>
      </div>
    </section>
  );
}
