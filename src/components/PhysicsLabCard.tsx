import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

const GRAVITY = 9.81;

export function PhysicsLabCard() {
  const { reducedMotion } = useDeviceCapabilities();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [angleDeg, setAngleDeg] = useState(45);
  const [velocity, setVelocity] = useState(24);
  const [isPlaying, setIsPlaying] = useState(!reducedMotion);
  const [simTime, setSimTime] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const metrics = useMemo(() => {
    const theta = (angleDeg * Math.PI) / 180;
    const vx = velocity * Math.cos(theta);
    const vy = velocity * Math.sin(theta);
    const totalTime = Math.max(0.01, (2 * vy) / GRAVITY);
    const maxHeight = (vy * vy) / (2 * GRAVITY);
    const range = vx * totalTime;
    return { theta, vx, vy, totalTime, maxHeight, range };
  }, [angleDeg, velocity]);

  useEffect(() => {
    setSimTime(0);
  }, [angleDeg, velocity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = 0;
    let currentTime = simTime;
    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;

    const drawFrame = (t: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 420;
      const height = canvas.clientHeight || 190;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padX = 24;
      const padBottom = 24;
      const padTop = 20;
      const usableW = Math.max(80, width - padX * 2);
      const usableH = Math.max(60, height - padTop - padBottom);

      const maxScaleRange = 175;
      const maxScaleHeight = 85;
      const scaleX = usableW / Math.max(maxScaleRange, metrics.range * 1.05);
      const scaleY = usableH / Math.max(maxScaleHeight, metrics.maxHeight * 1.15);

      const groundY = height - padBottom;

      // Subtle coordinate grid lines
      ctx.strokeStyle = 'rgba(146, 114, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const yLine = groundY - (usableH * i) / 3;
        ctx.beginPath();
        ctx.moveTo(padX, yLine);
        ctx.lineTo(width - padX, yLine);
        ctx.stroke();
      }

      // Ground line
      ctx.strokeStyle = 'rgba(255, 85, 127, 0.38)';
      ctx.beginPath();
      ctx.moveTo(padX, groundY);
      ctx.lineTo(width - padX, groundY);
      ctx.stroke();

      // Predicted parabolic arc
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const st = (metrics.totalTime * i) / steps;
        const px = padX + metrics.vx * st * scaleX;
        const py = groundY - Math.max(0, metrics.vy * st - 0.5 * GRAVITY * st * st) * scaleY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(146, 114, 255, 0.55)';
      ctx.lineWidth = 1.75;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active projectile position
      const clampedT = Math.min(t, metrics.totalTime);
      const ballX = padX + metrics.vx * clampedT * scaleX;
      const ballY =
        groundY - Math.max(0, metrics.vy * clampedT - 0.5 * GRAVITY * clampedT * clampedT) * scaleY;

      // Traveled solid path
      ctx.beginPath();
      const traveledSteps = 28;
      for (let i = 0; i <= traveledSteps; i++) {
        const st = (clampedT * i) / traveledSteps;
        const px = padX + metrics.vx * st * scaleX;
        const py = groundY - Math.max(0, metrics.vy * st - 0.5 * GRAVITY * st * st) * scaleY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#FF557F';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Glow dot
      ctx.beginPath();
      ctx.arc(ballX, ballY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FF557F';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ballX, ballY, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 85, 127, 0.22)';
      ctx.fill();
    };

    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (isPlayingRef.current && !reducedMotion && isVisible && isTabVisible) {
        currentTime += dt;
        if (currentTime > metrics.totalTime + 0.6) {
          currentTime = 0;
        }
        setSimTime(currentTime);
        drawFrame(currentTime);
        rafId = window.requestAnimationFrame(tick);
      } else {
        drawFrame(currentTime);
      }
    };

    drawFrame(currentTime);
    if (isPlaying && !reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible && isPlayingRef.current && !reducedMotion) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible && isTabVisible && isPlayingRef.current && !reducedMotion && !rafId) {
            lastTs = 0;
            rafId = window.requestAnimationFrame(tick);
          } else if (!isVisible && rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(container);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, [isPlaying, metrics, reducedMotion, simTime]);

  return (
    <div
      ref={containerRef}
      className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
            MPC Physics Lab
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--vn-ink)]">
            Projectile Kinematics Sandbox
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--vn-ink)] hover:border-[#FF557F]/50"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5 text-[#FF557F]" /> : <Play className="h-3.5 w-3.5 text-[#FF557F]" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAngleDeg(45);
              setVelocity(24);
              setSimTime(0);
              setIsPlaying(!reducedMotion);
            }}
            aria-label="Reset projectile parameters"
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-2.5 py-1.5 text-xs text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[#09070D]">
        <canvas
          ref={canvasRef}
          aria-label="Interactive projectile motion trajectory plot"
          className="block h-[185px] w-full"
        />
      </div>

      {/* Sliders */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="flex items-center justify-between text-xs text-[var(--vn-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF557F]" />
              Launch Angle
            </span>
            <span className="font-mono font-semibold tabular-nums text-[var(--vn-ink)]">
              {angleDeg}&deg;
            </span>
          </span>
          <input
            type="range"
            min={15}
            max={80}
            value={angleDeg}
            onChange={(e) => setAngleDeg(Number(e.target.value))}
            className="mt-2 w-full accent-[#FF557F]"
          />
        </label>

        <label className="block">
          <span className="flex items-center justify-between text-xs text-[var(--vn-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#9272FF]" />
              Initial Speed
            </span>
            <span className="font-mono font-semibold tabular-nums text-[var(--vn-ink)]">
              {velocity} m/s
            </span>
          </span>
          <input
            type="range"
            min={10}
            max={40}
            value={velocity}
            onChange={(e) => setVelocity(Number(e.target.value))}
            className="mt-2 w-full accent-[#9272FF]"
          />
        </label>
      </div>

      {/* Kinematic Telemetry */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--vn-border)] pt-4 text-center sm:text-left">
        <div>
          <p className="text-[11px] text-[var(--vn-muted)]">Max Height</p>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--vn-ink)]">
            {metrics.maxHeight.toFixed(2)} m
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--vn-muted)]">Horizontal Range</p>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--vn-ink)]">
            {metrics.range.toFixed(2)} m
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--vn-muted)]">Flight Time</p>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--vn-ink)]">
            {metrics.totalTime.toFixed(2)} s
          </p>
        </div>
      </div>
    </div>
  );
}
