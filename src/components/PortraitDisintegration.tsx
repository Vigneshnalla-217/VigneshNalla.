import { useEffect, useRef, useState } from 'react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface Particle {
  origX: number;
  origY: number;
  rgbPrefix: string;
  glowIndex: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  delay: number;
  spin: number;
  edgeWeight: number;
}

const GLOW_COLORS: Array<[number, number, number]> = [
  [255, 85, 127], // #FF557F
  [146, 114, 255], // #9272FF
  [196, 77, 158], // #C44D9E
];

function createGlowSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const size = 24;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.92)`);
    grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.32)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

export function PortraitDisintegration() {
  const { reducedMotion, isCompactViewport, isLowSpec } = useDeviceCapabilities();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pictureRef = useRef<HTMLDivElement>(null);

  const isCutoutMode = Boolean(__HAS_VIGNESH_CUTOUT__);
  const [imageError, setImageError] = useState(false);
  const [particlesReady, setParticlesReady] = useState(false);

  const photo = portfolioConfig.personal.profilePhoto;
  const fallbackWebp = isCutoutMode ? photo.cutoutSrc : photo.webp800;

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    const pictureEl = pictureRef.current;
    if (!wrapper || !canvas || !pictureEl || reducedMotion || isLowSpec || imageError) {
      setParticlesReady(false);
      return;
    }

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    // Defer GSAP + particle canvas setup slightly so initial LCP paint completes first
    const initTimer = window.setTimeout(async () => {
      if (cancelled) return;
      try {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled || !wrapper || !canvas || !pictureEl) return;

        gsap.registerPlugin(ScrollTrigger);

        let particles: Particle[] = [];
        let canvasW = 0;
        let canvasH = 0;
        let imgOffsetX = 0;
        let imgOffsetY = 0;
        let frameW = 0;
        let frameH = 0;
        let scrollTriggerInstance: ScrollTrigger | null = null;
        let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;

        let targetProgress = 0;
        let smoothedProgress = 0;
        let lastDrawnProgress = -1;

        const glowSprites = GLOW_COLORS.map(([r, g, b]) => createGlowSprite(r, g, b));

        const buildParticles = (loadedImg: HTMLImageElement) => {
          if (cancelled || !wrapper || !canvas) return;

          const rect = wrapper.getBoundingClientRect();
          frameW = Math.max(200, Math.round(rect.width));
          frameH = Math.max(220, Math.round(rect.height));

          const padX = isCompactViewport ? 48 : 96;
          const padY = isCompactViewport ? 56 : 96;
          canvasW = frameW + padX * 2;
          canvasH = frameH + padY * 2;
          imgOffsetX = padX;
          imgOffsetY = padY;

          const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
          canvas.width = Math.round(canvasW * dpr);
          canvas.height = Math.round(canvasH * dpr);
          canvas.style.width = `${canvasW}px`;
          canvas.style.height = `${canvasH}px`;
          canvas.style.left = `${-padX}px`;
          canvas.style.top = `${-padY}px`;

          const offscreen = document.createElement('canvas');
          offscreen.width = frameW;
          offscreen.height = frameH;
          const offCtx = offscreen.getContext('2d');
          if (!offCtx) return;

          const natW = loadedImg.naturalWidth || loadedImg.width;
          const natH = loadedImg.naturalHeight || loadedImg.height;
          const scale = Math.max(frameW / natW, frameH / natH);
          const drawW = natW * scale;
          const drawH = natH * scale;
          const drawX = (frameW - drawW) / 2;
          const drawY = (frameH - drawH) * 0.28;

          offCtx.drawImage(loadedImg, drawX, drawY, drawW, drawH);

          let pixelData: Uint8ClampedArray;
          try {
            pixelData = offCtx.getImageData(0, 0, frameW, frameH).data;
          } catch {
            setParticlesReady(false);
            return;
          }

          const step = isCompactViewport ? 7 : 5;
          const centerX = frameW * 0.5;
          const centerY = frameH * 0.45;
          const maxRadius = Math.hypot(centerX, centerY) || 1;
          const nextParticles: Particle[] = [];

          for (let py = 0; py < frameH; py += step) {
            for (let px = 0; px < frameW; px += step) {
              const idx = (py * frameW + px) * 4;
              const r = pixelData[idx];
              const g = pixelData[idx + 1];
              const b = pixelData[idx + 2];
              const a = pixelData[idx + 3];
              if (a < 40) continue;

              const isStudioBackdrop = !isCutoutMode && r > 234 && g > 234 && b > 234;
              if (isStudioBackdrop) continue;

              const dx = px - centerX;
              const dy = py - centerY;
              const dist = Math.hypot(dx, dy) || 1;
              const normX = dx / dist;
              const normY = dy / dist;

              const s1 = Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
              const r1 = s1 - Math.floor(s1);
              const s2 = Math.sin(px * 39.346 + py * 11.135) * 24634.6345;
              const r2 = s2 - Math.floor(s2);
              const s3 = Math.sin(px * 73.156 + py * 52.235) * 19283.4712;
              const r3 = s3 - Math.floor(s3);

              const glowIndex = Math.floor(r1 * GLOW_COLORS.length) % GLOW_COLORS.length;
              const speed = (isCompactViewport ? 105 : 165) + r1 * (isCompactViewport ? 120 : 200);
              const vx = normX * speed + (r2 - 0.5) * 85;
              const vy = normY * speed - 44 + (r3 - 0.5) * 80;
              const vz = (r2 - 0.25) * 320;

              const edgeWeight = Math.min(1, dist / maxRadius);
              const delay = (1 - edgeWeight) * 0.22 + r3 * 0.08;

              nextParticles.push({
                origX: imgOffsetX + px,
                origY: imgOffsetY + py,
                rgbPrefix: `${r},${g},${b}`,
                glowIndex,
                vx,
                vy,
                vz,
                size: (isCompactViewport ? 3.1 : 3.5) + r2 * 2.3,
                delay,
                spin: (r1 - 0.5) * 2.0,
                edgeWeight,
              });
            }
          }

          particles = nextParticles;
          setParticlesReady(true);
          lastDrawnProgress = -1;
        };

        const drawFrame = (progress: number) => {
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, canvasW, canvasH);

          const photoOpacity =
            progress <= 0.01
              ? 1
              : progress >= 0.28
                ? 0
                : 1 - Math.pow((progress - 0.01) / 0.27, 1.35);
          pictureEl.style.opacity = photoOpacity.toFixed(3);

          if (progress <= 0.002 || particles.length === 0) {
            return;
          }

          const layerIn = Math.min(1, progress / 0.1);
          const layerOut = progress > 0.78 ? Math.max(0, 1 - (progress - 0.78) / 0.22) : 1;
          const globalAlpha = layerIn * layerOut;
          if (globalAlpha <= 0.005) return;

          const focalLength = 520;
          const originCenterX = imgOffsetX + frameW * 0.5;
          const originCenterY = imgOffsetY + frameH * 0.45;

          const pixelPhaseAlpha = globalAlpha * Math.max(0, 1 - progress * 1.9);
          if (pixelPhaseAlpha > 0.02) {
            for (let i = 0; i < particles.length; i++) {
              const p = particles[i];
              const localT = Math.max(0, Math.min(1, (progress - p.delay) / (1 - p.delay)));
              const ease = localT * localT * (3 - 2 * localT);
              const curl = ease * p.spin;
              const cosA = Math.cos(curl);
              const sinA = Math.sin(curl);
              const dx = p.vx * ease;
              const dy = p.vy * ease;

              const wx = p.origX + (dx * cosA - dy * sinA * 0.3);
              const wy = p.origY + (dy * cosA + dx * sinA * 0.3);
              const wz = p.vz * ease;

              const depth = Math.max(110, focalLength - wz);
              const persp = focalLength / depth;
              const sx = originCenterX + (wx - originCenterX) * persp;
              const sy = originCenterY + (wy - originCenterY) * persp;

              const rectSize = Math.max(1.8, p.size * 0.75 * persp);
              ctx.fillStyle = `rgba(${p.rgbPrefix},${pixelPhaseAlpha.toFixed(2)})`;
              ctx.fillRect(sx - rectSize * 0.5, sy - rectSize * 0.5, rectSize, rectSize);
            }
          }

          const glowStrength = Math.min(1, progress * 2.4) * globalAlpha;
          if (glowStrength > 0.02) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < particles.length; i++) {
              const p = particles[i];
              const localT = Math.max(0, Math.min(1, (progress - p.delay) / (1 - p.delay)));
              const ease = localT * localT * (3 - 2 * localT);
              const curl = ease * p.spin;
              const cosA = Math.cos(curl);
              const sinA = Math.sin(curl);
              const dx = p.vx * ease;
              const dy = p.vy * ease;

              const wx = p.origX + (dx * cosA - dy * sinA * 0.3);
              const wy = p.origY + (dy * cosA + dx * sinA * 0.3);
              const wz = p.vz * ease;

              const depth = Math.max(110, focalLength - wz);
              const persp = focalLength / depth;
              const sx = originCenterX + (wx - originCenterX) * persp;
              const sy = originCenterY + (wy - originCenterY) * persp;

              const drawSize = Math.max(3, p.size * 2.6 * persp * (1 - ease * 0.2));
              ctx.globalAlpha = glowStrength * (0.45 + p.edgeWeight * 0.4) * (1 - ease * 0.25);
              ctx.drawImage(
                glowSprites[p.glowIndex],
                sx - drawSize * 0.5,
                sy - drawSize * 0.5,
                drawSize,
                drawSize
              );
            }
            ctx.restore();
          }
        };

        const tick = (_time: number, deltaTime: number) => {
          if (cancelled || !isTabVisible) return;
          const dt = Math.min(deltaTime || 16.67, 50) / 1000;
          const dampFactor = 1 - Math.exp(-11 * dt);
          smoothedProgress += (targetProgress - smoothedProgress) * dampFactor;

          if (Math.abs(targetProgress - smoothedProgress) < 0.0004) {
            smoothedProgress = targetProgress;
          }

          if (Math.abs(smoothedProgress - lastDrawnProgress) > 0.0004) {
            lastDrawnProgress = smoothedProgress;
            drawFrame(smoothedProgress);
          }
        };

        gsap.ticker.add(tick);

        const onVisibilityChange = () => {
          isTabVisible = !document.hidden;
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        const imgLoader = new Image();
        imgLoader.crossOrigin = 'anonymous';
        imgLoader.onload = () => {
          buildParticles(imgLoader);
          ScrollTrigger.refresh();
          if (scrollTriggerInstance) {
            targetProgress = scrollTriggerInstance.progress;
            smoothedProgress = targetProgress;
            lastDrawnProgress = -1;
          }
        };
        imgLoader.src = fallbackWebp;

        scrollTriggerInstance = ScrollTrigger.create({
          trigger: wrapper,
          start: () => {
            if (isCompactViewport) return 'top 56px';
            const naturalTop = wrapper.getBoundingClientRect().top + window.scrollY;
            const startOffset = Math.min(84, Math.max(20, Math.round(naturalTop - 24)));
            return `top ${startOffset}px`;
          },
          end: 'bottom -140px',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            targetProgress = self.progress;
          },
        });

        const onResize = () => {
          if (imgLoader.complete && imgLoader.naturalWidth > 0) {
            buildParticles(imgLoader);
          }
          ScrollTrigger.refresh();
        };
        window.addEventListener('resize', onResize, { passive: true });

        cleanupFn = () => {
          gsap.ticker.remove(tick);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          window.removeEventListener('resize', onResize);
          scrollTriggerInstance?.kill();
        };
      } catch {
        setParticlesReady(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      cleanupFn?.();
      if (pictureEl) {
        pictureEl.style.opacity = '1';
      }
    };
  }, [fallbackWebp, isCutoutMode, reducedMotion, isCompactViewport, isLowSpec, imageError]);

  return (
    <div ref={wrapperRef} className="relative aspect-square w-full overflow-visible">
      {/* Ambient Aurora Behind Portrait (Zero hard white box) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-10 rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(255,85,127,0.34),rgba(146,114,255,0.22)_46%,transparent_74%)] blur-2xl"
      />

      <div
        ref={pictureRef}
        className={`relative h-full w-full overflow-hidden will-change-[opacity] ${
          isCutoutMode
            ? ''
            : 'rounded-t-[11rem] rounded-b-[2.5rem] bg-[radial-gradient(circle_at_50%_45%,rgba(146,114,255,0.16),var(--vn-surface)_76%)]'
        }`}
      >
        {!imageError ? (
          isCutoutMode ? (
            <img
              src={photo.cutoutSrc}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              fetchPriority="high"
              decoding="async"
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain object-bottom drop-shadow-[0_24px_40px_rgba(0,0,0,0.65)]"
            />
          ) : (
            <picture className="block h-full w-full">
              <source
                type="image/avif"
                srcSet={`${photo.avif480} 480w, ${photo.avif800} 800w`}
                sizes="(max-width: 767px) 320px, 420px"
              />
              <source
                type="image/webp"
                srcSet={`${photo.webp480} 480w, ${photo.webp800} 800w`}
                sizes="(max-width: 767px) 320px, 420px"
              />
              <img
                src={photo.webp800}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                fetchPriority="high"
                decoding="async"
                onError={() => setImageError(true)}
                referrerPolicy="no-referrer"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 84% 88% at 50% 44%, #000 54%, rgba(0,0,0,0.75) 72%, transparent 98%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 84% 88% at 50% 44%, #000 54%, rgba(0,0,0,0.75) 72%, transparent 98%)',
                }}
                className="h-full w-full object-cover object-[50%_26%]"
              />
            </picture>
          )
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-t-[11rem] rounded-b-[2.5rem] border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-center">
            <span className="font-display text-5xl font-extrabold bg-gradient-to-r from-[#FF557F] to-[#9272FF] bg-clip-text text-transparent">
              {portfolioConfig.brand.monogram}
            </span>
            <span className="mt-2 text-sm font-medium text-[var(--vn-muted)]">
              {portfolioConfig.personal.displayName}
            </span>
          </div>
        )}

        {/* Measured bottom fade into obsidian canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--vn-canvas)] via-[var(--vn-canvas)]/65 to-transparent"
        />

        <div className="absolute inset-x-6 bottom-4 flex items-end justify-between gap-2">
          <div>
            <p className="font-display text-base font-semibold text-[var(--vn-ink)]">
              {portfolioConfig.personal.displayName}
            </p>
            <p className="text-xs text-[var(--vn-muted)]">{portfolioConfig.brand.domain}</p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#FF557F]">
            {portfolioConfig.brand.monogram}
          </span>
        </div>
      </div>

      {/* Scroll-Driven Particle Disintegration Canvas */}
      {!reducedMotion && !isLowSpec && !imageError && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 ${
            particlesReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
