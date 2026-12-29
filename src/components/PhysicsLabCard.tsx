import { useEffect, useMemo, useRef, useState } from 'react';
import { Atom, RotateCcw } from 'lucide-react';

const GRAVITY = 9.81;

export function PhysicsLabCard() {
  const [velocity, setVelocity] = useState(24);
  const [angle, setAngle] = useState(45);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const metrics = useMemo(() => {
    const theta = (angle * Math.PI) / 180;
    const vx = velocity * Math.cos(theta);
    const vy = velocity * Math.sin(theta);
    const flightTime = (2 * vy) / GRAVITY;
    const maxHeight = (vy * vy) / (2 * GRAVITY);
    const range = vx * flightTime;
    return { theta, vx, vy, flightTime, maxHeight, range };
  }, [angle, velocity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 520;
    const height = canvas.clientHeight || 220;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const padLeft = 36;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // Subtle grid
    ctx.strokeStyle = 'rgba(166, 158, 172, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padTop + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(166, 158, 172, 0.4)';
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - padRight, height - padBottom);
    ctx.stroke();

    const maxX = Math.max(metrics.range * 1.1, 40);
    const maxY = Math.max(metrics.maxHeight * 1.25, 20);

    const toX = (x: number) => padLeft + (x / maxX) * plotW;
    const toY = (y: number) => height - padBottom - (y / maxY) * plotH;

    // Trajectory gradient
    const grad = ctx.createLinearGradient(padLeft, height - padBottom, toX(metrics.range), padTop);
    grad.addColorStop(0, '#FF557F');
    grad.addColorStop(0.55, '#C44D9E');
    grad.addColorStop(1, '#9272FF');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const t = (metrics.flightTime * i) / steps;
      const x = metrics.vx * t;
      const y = Math.max(0, metrics.vy * t - 0.5 * GRAVITY * t * t);
      const px = toX(x);
      const py = toY(y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Apex point
    const apexX = toX(metrics.range / 2);
    const apexY = toY(metrics.maxHeight);
    ctx.fillStyle = '#FF557F';
    ctx.beginPath();
    ctx.arc(apexX, apexY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = 'rgba(245, 241, 247, 0.8)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`H = ${metrics.maxHeight.toFixed(1)}m`, Math.min(apexX + 8, width - 92), Math.max(apexY - 6, 16));
    ctx.fillText(`R = ${metrics.range.toFixed(1)}m`, Math.min(toX(metrics.range) - 52, width - 84), height - 10);
  }, [metrics]);

  return (
    <article className="flex flex-col rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#FF557F]">
            <Atom className="h-4 w-4" />
            <span>MPC Physics Lab</span>
          </div>
          <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--vn-ink)]">
            Projectile Kinematics Simulator
          </h3>
          <p className="mt-1 text-sm text-[var(--vn-muted)]">
            Adjust launch speed and angle to inspect range, height, and flight time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setVelocity(24);
            setAngle(45);
          }}
          aria-label="Reset projectile parameters"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F]/60 hover:text-[var(--vn-ink)]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[#09070D]">
        <canvas
          ref={canvasRef}
          className="block h-[220px] w-full"
          aria-label={`Projectile motion graph for velocity ${velocity} m/s at ${angle} degrees`}
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--vn-muted)]">
            <span>Initial Velocity</span>
            <span className="text-[var(--vn-ink)]">{velocity} m/s</span>
          </div>
          <input
            type="range"
            min={5}
            max={45}
            value={velocity}
            onChange={(e) => setVelocity(Number(e.target.value))}
            className="mt-2 w-full accent-[#FF557F]"
          />
        </label>

        <label className="block">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--vn-muted)]">
            <span>Launch Angle</span>
            <span className="text-[var(--vn-ink)]">{angle}°</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            className="mt-2 w-full accent-[#9272FF]"
          />
        </label>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--vn-border)] pt-4 text-center">
        <div>
          <p className="text-xs text-[var(--vn-muted)]">Max Height</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#FF557F]">
            {metrics.maxHeight.toFixed(2)} m
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--vn-muted)]">Flight Time</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--vn-ink)]">
            {metrics.flightTime.toFixed(2)} s
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--vn-muted)]">Range</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#9272FF]">
            {metrics.range.toFixed(2)} m
          </p>
        </div>
      </div>
    </article>
  );
}
