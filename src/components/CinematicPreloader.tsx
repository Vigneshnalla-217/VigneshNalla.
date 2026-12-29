import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface CinematicPreloaderProps {
  active?: boolean;
  onDone?: () => void;
  onComplete?: () => void;
}

interface MeasuredOffsets {
  dxV: number;
  dxN: number;
}

const FIRST_REST = ['i', 'g', 'n', 'e', 's', 'h'];
const LAST_REST = ['a', 'l', 'l', 'a'];

// Synced to cubic-bezier(0.76, 0, 0.24, 1) opening curve over 1.3s -> 2.35s
// so every letter rises cleanly as the clip-path reveals its horizontal slot.
const FIRST_DELAYS = [1.4, 1.52, 1.63, 1.74, 1.85, 1.97];
const LAST_DELAYS = [1.46, 1.6, 1.74, 1.9];

const INTRO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function CinematicPreloader({
  active = true,
  onDone,
  onComplete,
}: CinematicPreloaderProps) {
  const { reducedMotion } = useDeviceCapabilities();

  const [visible, setVisible] = useState<boolean>(() => active && !reducedMotion);
  const [measuredOffsets, setMeasuredOffsets] = useState<MeasuredOffsets | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [runId, setRunId] = useState(1);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const hasNotifiedDoneRef = useRef(false);
  const prevActiveRef = useRef(active);
  const prevOverflowRef = useRef<string | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  // Invisible measurement nodes using exact final typography metrics
  const measureRowRef = useRef<HTMLDivElement>(null);
  const measureVRef = useRef<HTMLSpanElement>(null);
  const measureGapRef = useRef<HTMLSpanElement>(null);
  const measureNRef = useRef<HTMLSpanElement>(null);

  const restoreScroll = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (prevOverflowRef.current !== null) {
      document.documentElement.style.overflow = prevOverflowRef.current;
      prevOverflowRef.current = null;
    } else if (document.documentElement.style.overflow === 'hidden') {
      document.documentElement.style.overflow = '';
    }
  }, []);

  const notifyDone = useCallback(() => {
    restoreScroll();
    if (hasNotifiedDoneRef.current) return;
    hasNotifiedDoneRef.current = true;
    onDoneRef.current?.();
    onCompleteRef.current?.();
  }, [restoreScroll]);

  const handleSkip = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    setSkipped(true);
    setVisible(false);
  }, []);

  // Re-arm when active toggles true (supports initial mount + Command Palette replay)
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = active;

    if (!active || reducedMotion) {
      setVisible(false);
      setMeasuredOffsets(null);
      notifyDone();
      return;
    }

    if (!wasActive) {
      hasNotifiedDoneRef.current = false;
      setRunId((prev) => prev + 1);
      setSkipped(false);
      setMeasuredOffsets(null);
      setVisible(true);
    }
  }, [active, notifyDone, reducedMotion]);

  // Lock page scroll while the splash overlay is mounted/exiting
  useEffect(() => {
    if (!visible || reducedMotion || typeof document === 'undefined') return;

    if (prevOverflowRef.current === null) {
      prevOverflowRef.current = document.documentElement.style.overflow;
    }
    document.documentElement.style.overflow = 'hidden';

    return () => {
      restoreScroll();
    };
  }, [reducedMotion, restoreScroll, visible]);

  // Wait for Outfit 800 & JetBrains Mono fonts (max 1s), measure final layout once,
  // then start the GPU-composited timeline on the next animation frame.
  useEffect(() => {
    if (!visible || reducedMotion) return;

    let cancelled = false;
    let rafId = 0;
    let fontTimeoutId = 0;

    const computeOffsets = (): MeasuredOffsets => {
      const row = measureRowRef.current;
      const vEl = measureVRef.current;
      const gapEl = measureGapRef.current;
      const nEl = measureNRef.current;

      if (!row || !vEl || !gapEl || !nEl) {
        return { dxV: 0, dxN: 0 };
      }

      const rowRect = row.getBoundingClientRect();
      const vRect = vEl.getBoundingClientRect();
      const gapRect = gapEl.getBoundingClientRect();
      const nRect = nEl.getBoundingClientRect();

      const rowCenter = rowRect.left + rowRect.width / 2;
      const wV = vRect.width;
      const wN = nRect.width;
      // Initial VN gap is 0.04em compared to the measured 0.26em spacer
      const wGap0 = gapRect.width * (0.04 / 0.26);
      const vnTotalWidth = wV + wGap0 + wN;

      const targetVLeft = -vnTotalWidth / 2;
      const targetNLeft = -vnTotalWidth / 2 + wV + wGap0;

      const currentVLeft = vRect.left - rowCenter;
      const currentNLeft = nRect.left - rowCenter;

      return {
        dxV: targetVLeft - currentVLeft,
        dxN: targetNLeft - currentNLeft,
      };
    };

    const beginSequence = () => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(() => {
        if (cancelled) return;
        const offsets = computeOffsets();
        setMeasuredOffsets(offsets);
        exitTimerRef.current = window.setTimeout(() => {
          if (!cancelled) {
            setVisible(false);
          }
        }, 3050);
      });
    };

    const waitForFonts = async () => {
      try {
        if (typeof document !== 'undefined' && document.fonts?.load) {
          const loadFonts = Promise.allSettled([
            document.fonts.load('800 1em Outfit'),
            document.fonts.load('400 1em "JetBrains Mono"'),
          ]);
          const maxWait = new Promise<void>((resolve) => {
            fontTimeoutId = window.setTimeout(resolve, 1000);
          });
          await Promise.race([loadFonts, maxWait]);
        }
      } catch {
        // Proceed smoothly even if font API is unavailable
      } finally {
        window.clearTimeout(fontTimeoutId);
      }
      beginSequence();
    };

    void waitForFonts();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.clearTimeout(fontTimeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleSkip, reducedMotion, runId, visible]);

  if (reducedMotion) {
    return null;
  }

  return (
    <AnimatePresence onExitComplete={notifyDone}>
      {visible && (
        <motion.div
          key={`intro-${runId}`}
          role="status"
          aria-live="polite"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: skipped ? 0.4 : 0.8, ease: INTRO_EASE }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#09070D] px-4 select-none"
        >
          <span className="sr-only">Vignesh Nalla</span>

          {/* Soft pink/purple radial glow using pure multi-stop gradients (zero filter jank) */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.45, scale: 0.85 }}
            animate={
              measuredOffsets
                ? { opacity: [0.45, 0.78, 1], scale: [0.85, 1, 1.2] }
                : { opacity: 0.45, scale: 0.85 }
            }
            transition={
              measuredOffsets
                ? { duration: 2.35, times: [0, 0.55, 1], ease: INTRO_EASE }
                : { duration: 0 }
            }
            className="pointer-events-none absolute h-[420px] w-[660px] max-w-[96vw] rounded-full will-change-transform"
            style={{
              background:
                'radial-gradient(ellipse 52% 48% at 38% 50%, rgba(255, 85, 127, 0.24), transparent 72%), radial-gradient(ellipse 52% 48% at 62% 50%, rgba(146, 114, 255, 0.24), transparent 72%), radial-gradient(ellipse 60% 55% at 50% 50%, rgba(196, 77, 158, 0.16), transparent 76%)',
            }}
          />

          {/* Hidden exact-metrics measurement row (used only before start) */}
          <div
            ref={measureRowRef}
            aria-hidden="true"
            className="pointer-events-none absolute opacity-0 flex items-baseline justify-center whitespace-nowrap font-display font-extrabold leading-[1.15] tracking-tight"
            style={{ fontSize: 'clamp(2.25rem, 10vw, 6.75rem)' }}
          >
            <span className="inline-flex items-baseline">
              <span ref={measureVRef}>V</span>
              <span>ignesh</span>
            </span>
            <span ref={measureGapRef} className="inline-block w-[0.26em] shrink-0" />
            <span className="inline-flex items-baseline">
              <span ref={measureNRef}>N</span>
              <span>alla</span>
            </span>
          </div>

          {/* Centered Wordmark + Tagline (mounts once fonts & coordinates are ready) */}
          {measuredOffsets && (
            <div className="relative z-10 flex flex-col items-center justify-center">
              {/* Blur, scale, and rise applied ONLY to the outer VN entrance wrapper (0.0s -> 0.72s) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.6, y: 18, filter: 'blur(14px)' }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.72, ease: REVEAL_EASE }}
                className="flex items-baseline justify-center whitespace-nowrap font-display font-extrabold leading-[1.15] tracking-tight will-change-transform"
                style={{ fontSize: 'clamp(2.25rem, 10vw, 6.75rem)' }}
              >
                {/* First name: V + ignesh slides smoothly left via GPU transform */}
                <motion.span
                  initial={{ x: measuredOffsets.dxV }}
                  animate={{ x: 0 }}
                  transition={{ duration: 1.05, delay: 1.3, ease: INTRO_EASE }}
                  className="inline-flex items-baseline will-change-transform"
                >
                  <span className="bg-gradient-to-br from-[#FF557F] to-[#C44D9E] bg-clip-text text-transparent">
                    V
                  </span>
                  <motion.span
                    initial={{ clipPath: 'inset(-30% 100% -30% 0%)' }}
                    animate={{ clipPath: 'inset(-30% 0% -30% 0%)' }}
                    transition={{ duration: 1.05, delay: 1.3, ease: INTRO_EASE }}
                    className="inline-flex align-baseline"
                  >
                    {FIRST_REST.map((ch, idx) => (
                      <motion.span
                        key={`first-${idx}`}
                        initial={{ opacity: 0, y: '0.26em' }}
                        animate={{ opacity: 1, y: '0em' }}
                        transition={{
                          duration: 0.36,
                          delay: FIRST_DELAYS[idx],
                          ease: REVEAL_EASE,
                        }}
                        className="inline-block text-[#F5F1F7] will-change-transform"
                      >
                        {ch}
                      </motion.span>
                    ))}
                  </motion.span>
                </motion.span>

                {/* Final fixed word gap (0.26em) — gap growth is handled smoothly by dxV/dxN transforms */}
                <span aria-hidden="true" className="inline-block w-[0.26em] shrink-0" />

                {/* Last name: N + alla slides smoothly right via GPU transform */}
                <motion.span
                  initial={{ x: measuredOffsets.dxN }}
                  animate={{ x: 0 }}
                  transition={{ duration: 1.05, delay: 1.3, ease: INTRO_EASE }}
                  className="inline-flex items-baseline will-change-transform"
                >
                  <span className="bg-gradient-to-br from-[#C44D9E] to-[#9272FF] bg-clip-text text-transparent">
                    N
                  </span>
                  <motion.span
                    initial={{ clipPath: 'inset(-30% 100% -30% 0%)' }}
                    animate={{ clipPath: 'inset(-30% 0% -30% 0%)' }}
                    transition={{ duration: 1.05, delay: 1.3, ease: INTRO_EASE }}
                    className="inline-flex align-baseline"
                  >
                    {LAST_REST.map((ch, idx) => (
                      <motion.span
                        key={`last-${idx}`}
                        initial={{ opacity: 0, y: '0.26em' }}
                        animate={{ opacity: 1, y: '0em' }}
                        transition={{
                          duration: 0.36,
                          delay: LAST_DELAYS[idx],
                          ease: REVEAL_EASE,
                        }}
                        className="inline-block text-[#F5F1F7] will-change-transform"
                      >
                        {ch}
                      </motion.span>
                    ))}
                  </motion.span>
                </motion.span>
              </motion.div>

              {/* Tagline fade-in at 2.4s */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 2.4, ease: REVEAL_EASE }}
                className="mt-4 text-center font-mono text-[11px] sm:text-xs font-medium uppercase tracking-[0.26em] sm:tracking-[0.34em] text-[#A69EAC]"
              >
                STUDENT · PYTHON · JAVA · AI
              </motion.p>
            </div>
          )}

          {/* Thin gradient progress line near bottom */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-10 sm:bottom-12 z-10 flex justify-center px-6"
          >
            <div className="h-[2px] w-44 sm:w-56 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={measuredOffsets ? { scaleX: 1 } : { scaleX: 0 }}
                transition={{ duration: 3.05, ease: [0.25, 0.1, 0.25, 1] }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#FF557F] via-[#C44D9E] to-[#9272FF]"
              />
            </div>
          </div>

          {/* Subtle Skip button (bottom right) */}
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip intro"
            className="absolute right-5 bottom-5 sm:right-8 sm:bottom-8 z-20 inline-flex min-h-[36px] items-center justify-center rounded-lg border border-white/15 bg-[#100C16]/85 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#A69EAC] transition-colors duration-150 hover:border-[#FF557F]/55 hover:text-[#F5F1F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
