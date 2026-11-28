import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface IntroParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  colorIndex: number;
  phase: number;
  orbit: boolean;
  orbitAngle: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  orbitSpeed: number;
}

const PARTICLE_COLORS: Array<[number, number, number]> = [
  [255, 49, 88], // #FF3158
  [152, 91, 255], // #985BFF
  [196, 77, 158], // #C44D9E
];

function createRadialParticleSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const size = 28;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.25, `rgba(${r},${g},${b},0.9)`);
    grad.addColorStop(0.65, `rgba(${r},${g},${b},0.28)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

interface CinematicPreloaderProps {
  active: boolean;
  onComplete: () => void;
}

export function CinematicPreloader({ active, onComplete }: CinematicPreloaderProps) {
  const { reducedMotion, isCompactViewport } = useDeviceCapabilities();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lockupRef = useRef<HTMLDivElement>(null);
  const letterVRef = useRef<HTMLSpanElement>(null);
  const restFirstRef = useRef<HTMLSpanElement>(null);
  const letterNRef = useRef<HTMLSpanElement>(null);
  const restLastRef = useRef<HTMLSpanElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const completedRef = useRef(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      sessionStorage.setItem('vn_intro_seen', '1');
    } catch {
      // Ignore storage access errors in restricted frames
    }
    timelineRef.current?.kill();
    onComplete();
  };

  useEffect(() => {
    if (!active) return;

    if (reducedMotion) {
      finishIntro();
      return;
    }

    completedRef.current = false;

    const root = rootRef.current;
    const canvas = canvasRef.current;
    const lockup = lockupRef.current;
    const letterV = letterVRef.current;
    const restFirst = restFirstRef.current;
    const letterN = letterNRef.current;
    const restLast = restLastRef.current;
    const sweep = sweepRef.current;
    const aura = auraRef.current;
    const subtitle = subtitleRef.current;

    if (
      !root ||
      !canvas ||
      !lockup ||
      !letterV ||
      !restFirst ||
      !letterN ||
      !restLast ||
      !sweep ||
      !aura ||
      !subtitle
    ) {
      finishIntro();
      return;
    }

    // Hard fail-safe: never block site access beyond 5.6 seconds
    const failsafeTimer = window.setTimeout(() => {
      finishIntro();
    }, 5600);

    // --- Particle Field Canvas Setup ---
    let animStopped = false;
    let orbitAlpha = 0;
    let exitBurst = 0;
    const sprites = PARTICLE_COLORS.map(([r, g, b]) => createRadialParticleSprite(r, g, b));

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    syncCanvasSize();

    const ambientCount = isCompactViewport ? 28 : 54;
    const orbitCount = isCompactViewport ? 18 : 34;
    const particles: IntroParticle[] = [];

    for (let i = 0; i < ambientCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.3,
        size: 8 + Math.random() * 14,
        alpha: 0.22 + Math.random() * 0.45,
        colorIndex: i % PARTICLE_COLORS.length,
        phase: Math.random() * Math.PI * 2,
        orbit: false,
        orbitAngle: 0,
        orbitRadiusX: 0,
        orbitRadiusY: 0,
        orbitSpeed: 0,
      });
    }

    for (let i = 0; i < orbitCount; i++) {
      particles.push({
        x: width * 0.5,
        y: height * 0.5,
        vx: (Math.random() - 0.5) * 1.8,
        vy: (Math.random() - 0.5) * 1.4,
        size: 10 + Math.random() * 14,
        alpha: 0.55 + Math.random() * 0.4,
        colorIndex: i % PARTICLE_COLORS.length,
        phase: Math.random() * Math.PI * 2,
        orbit: true,
        orbitAngle: (i / orbitCount) * Math.PI * 2,
        orbitRadiusX: (isCompactViewport ? 120 : 240) + Math.random() * (isCompactViewport ? 70 : 170),
        orbitRadiusY: (isCompactViewport ? 44 : 68) + Math.random() * 44,
        orbitSpeed: (0.8 + Math.random() * 0.9) * (i % 2 === 0 ? 1 : -1),
      });
    }

    let prevTime = performance.now();
    const renderParticles = () => {
      if (animStopped) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const elapsed = now * 0.001;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      const cx = width * 0.5;
      const cy = height * 0.48;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.orbit) {
          p.x += p.vx * (1 + exitBurst * 4);
          p.y += p.vy * (1 + exitBurst * 4);
          if (p.y < -24) p.y = height + 24;
          if (p.x < -24) p.x = width + 24;
          if (p.x > width + 24) p.x = -24;

          const pulse = 0.72 + Math.sin(elapsed * 1.4 + p.phase) * 0.28;
          ctx.globalAlpha = p.alpha * pulse * (1 - exitBurst * 0.65);
          ctx.drawImage(sprites[p.colorIndex], p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        } else if (orbitAlpha > 0.01) {
          p.orbitAngle += p.orbitSpeed * dt;
          const expand = 1 + exitBurst * 0.9;
          const ox = cx + Math.cos(p.orbitAngle) * p.orbitRadiusX * expand;
          const oy = cy + Math.sin(p.orbitAngle) * p.orbitRadiusY * expand;
          ctx.globalAlpha = p.alpha * orbitAlpha;
          ctx.drawImage(sprites[p.colorIndex], ox - p.size * 0.5, oy - p.size * 0.5, p.size, p.size);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    gsap.ticker.add(renderParticles);
    window.addEventListener('resize', syncCanvasSize, { passive: true });

    // --- Measure exact VN -> VIGNESH NALLA center geometry ---
    gsap.set([letterV, letterN, restFirst, restLast], { clearProps: 'transform,opacity,clipPath' });
    const lockupRect = lockup.getBoundingClientRect();
    const vRect = letterV.getBoundingClientRect();
    const nRect = letterN.getBoundingClientRect();
    const lockupCenterX = lockupRect.left + lockupRect.width / 2;

    const vnGap = isCompactViewport ? 2 : 4;
    const vnPairWidth = vRect.width + vnGap + nRect.width;
    const vInitialLeft = lockupCenterX - vnPairWidth / 2;
    const nInitialLeft = vInitialLeft + vRect.width + vnGap;

    const vStartOffset = vInitialLeft - vRect.left;
    const nStartOffset = nInitialLeft - nRect.left;

    // Initial states: only V and N centered, glowing in red & purple
    gsap.set(letterV, { x: vStartOffset, opacity: 0, scale: 0.86 });
    gsap.set(letterN, { x: nStartOffset, opacity: 0, scale: 0.86 });
    gsap.set([restFirst, restLast], {
      opacity: 0,
      clipPath: 'inset(0 100% 0 0)',
    });
    gsap.set(sweep, { xPercent: -130, opacity: 0 });
    gsap.set(aura, { scale: 0.72, opacity: 0 });
    gsap.set(subtitle, { opacity: 0, y: 14 });
    gsap.set(root, { opacity: 1 });

    const orbitState = { alpha: 0, burst: 0 };

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        finishIntro();
      },
    });
    timelineRef.current = tl;

    // 1. VN enters in exact center with glowing red & purple light
    tl.to(aura, { opacity: 0.95, scale: 1, duration: 0.75, ease: 'power2.out' }, 0)
      .to(
        [letterV, letterN],
        {
          opacity: 1,
          scale: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'back.out(1.4)',
        },
        0.12
      )
      // 2. Subtle cinematic light sweep passes across VN
      .to(sweep, { opacity: 1, duration: 0.12 }, 0.75)
      .to(
        sweep,
        {
          xPercent: 145,
          duration: 0.72,
          ease: 'power2.inOut',
        },
        0.78
      )
      .to(sweep, { opacity: 0, duration: 0.15 }, 1.42)
      // 3. VN expands smoothly outward and transforms into VIGNESH NALLA
      .to(
        [letterV, letterN],
        {
          x: 0,
          duration: 0.95,
          ease: 'expo.inOut',
        },
        1.48
      )
      .to(
        [restFirst, restLast],
        {
          opacity: 1,
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.85,
          stagger: 0.06,
          ease: 'expo.inOut',
        },
        1.6
      )
      .to(
        aura,
        {
          scaleX: 1.85,
          scaleY: 1.05,
          opacity: 0.65,
          duration: 0.9,
          ease: 'power2.out',
        },
        1.55
      )
      // 4. Orbital glowing particles appear around the full name and gradually fade
      .to(
        orbitState,
        {
          alpha: 1,
          duration: 0.55,
          onUpdate: () => {
            orbitAlpha = orbitState.alpha;
          },
        },
        1.8
      )
      // 5. Subtitle reveal
      .to(
        subtitle,
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: 'power3.out',
        },
        2.35
      )
      .to(
        orbitState,
        {
          alpha: 0,
          duration: 0.85,
          ease: 'power2.in',
          onUpdate: () => {
            orbitAlpha = orbitState.alpha;
          },
        },
        2.95
      )
      // 6. Smooth transition into homepage
      .to(
        orbitState,
        {
          burst: 1,
          duration: 0.65,
          ease: 'power2.in',
          onUpdate: () => {
            exitBurst = orbitState.burst;
          },
        },
        3.65
      )
      .to(
        lockup,
        {
          scale: 1.03,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.in',
        },
        3.72
      )
      .to(
        subtitle,
        {
          opacity: 0,
          y: -8,
          duration: 0.4,
          ease: 'power2.in',
        },
        3.72
      )
      .to(
        root,
        {
          opacity: 0,
          duration: 0.6,
          ease: 'power2.inOut',
        },
        3.82
      );

    return () => {
      animStopped = true;
      window.clearTimeout(failsafeTimer);
      gsap.ticker.remove(renderParticles);
      window.removeEventListener('resize', syncCanvasSize);
      tl.kill();
    };
  }, [active, reducedMotion, isCompactViewport]);

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Opening animation for Vignesh Nalla"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#050408] px-4 select-none"
    >
      {/* Floating Red / Purple / Violet Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />

      {/* Glowing Red & Purple Ambient Backlight */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-40 w-64 sm:h-52 sm:w-96 rounded-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,49,88,0.34),transparent_60%),radial-gradient(circle_at_70%_50%,rgba(152,91,255,0.34),transparent_60%)] blur-3xl"
      />

      {/* Center Transformation Lockup: VN -> VIGNESH NALLA */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div ref={lockupRef} className="relative inline-flex items-baseline overflow-hidden py-2">
          <h2 className="font-display text-[1.7rem] min-[375px]:text-[1.9rem] min-[414px]:text-[2.1rem] sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap">
            <span
              ref={letterVRef}
              className="inline-block text-[#FF3158] drop-shadow-[0_0_24px_rgba(255,49,88,0.7)]"
            >
              V
            </span>
            <span
              ref={restFirstRef}
              className="inline-block bg-gradient-to-r from-[#FFFFFF] via-[#F5F1F7] to-[#FF3158]/90 bg-clip-text text-transparent"
            >
              IGNESH&nbsp;
            </span>
            <span
              ref={letterNRef}
              className="inline-block text-[#985BFF] drop-shadow-[0_0_24px_rgba(152,91,255,0.75)]"
            >
              N
            </span>
            <span
              ref={restLastRef}
              className="inline-block bg-gradient-to-r from-[#985BFF]/95 via-[#F5F1F7] to-[#FFFFFF] bg-clip-text text-transparent"
            >
              ALLA
            </span>
          </h2>

          {/* Cinematic Diagonal Light Sweep */}
          <div
            ref={sweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-32 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent mix-blend-screen"
          />
        </div>

        {/* Subtitle Reveal */}
        <p
          ref={subtitleRef}
          className="mt-3 sm:mt-4 font-mono text-[10px] min-[390px]:text-[11px] sm:text-xs md:text-sm font-medium tracking-[0.12em] sm:tracking-[0.22em] text-[#A69EAC] px-2"
        >
          STUDENT <span className="text-[#FF3158]">|</span> ASPIRING SOFTWARE DEVELOPER{' '}
          <span className="text-[#985BFF]">|</span> AI ENTHUSIAST
        </p>
      </div>

      {/* Accessible Skip Intro Control */}
      <button
        type="button"
        onClick={finishIntro}
        aria-label="Skip opening animation"
        className="absolute right-5 bottom-6 sm:right-8 sm:bottom-8 z-20 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#100C16]/85 px-4 py-2 text-xs font-medium text-[#A69EAC] transition-colors duration-150 hover:border-[#FF3158]/60 hover:text-[#F5F1F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3158]"
      >
        Skip Intro
      </button>
    </div>
  );
}
