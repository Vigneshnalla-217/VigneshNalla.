import { useState } from 'react';
import HeroBackground, { type HeroModel } from './HeroBackground';
import { SectionErrorBoundary } from './SectionErrorBoundary';

const MODEL_OPTIONS: ReadonlyArray<{ id: HeroModel; label: string; subtitle: string }> = [
  { id: 'morph', label: 'Morph', subtitle: 'Sphere, torus, cube & knot' },
  { id: 'neural', label: 'Neural', subtitle: 'Connected graph & signal pulses' },
  { id: 'armillary', label: 'Armillary', subtitle: 'Orbital rings & glowing core' },
  { id: 'lorenz', label: 'Lorenz', subtitle: 'Chaotic strange attractor curve' },
  { id: 'vortex', label: 'Vortex', subtitle: 'Spiral particle flow field' },
  { id: 'merkaba', label: 'Merkaba', subtitle: 'Dual counter-rotating tetrahedra' },
];

export function MiddleShowcase3D() {
  const [model, setModel] = useState<HeroModel>('morph');
  const activeOption = MODEL_OPTIONS.find((opt) => opt.id === model) ?? MODEL_OPTIONS[0];

  return (
    <section
      aria-label="Interactive 3D showcase"
      className="relative py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <div className="relative overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[#09070D]">
          {/* Subtle atmospheric backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_50%,rgba(146,114,255,0.12),transparent_70%),radial-gradient(ellipse_45%_45%_at_25%_65%,rgba(255,85,127,0.1),transparent_70%)]"
          />

          {/* 3D Canvas Stage */}
          <div className="relative z-0 h-[320px] w-full sm:h-[400px] lg:h-[440px]">
            <SectionErrorBoundary silentFallback={null}>
              <HeroBackground model={model} />
            </SectionErrorBoundary>
          </div>

          {/* Minimal interactive footer bar */}
          <div className="relative z-10 flex flex-col gap-3 border-t border-white/[0.08] bg-[#100C16]/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="font-mono text-xs font-medium text-[#FF557F]">
                Interactive 3D Canvas
              </p>
              <p className="mt-0.5 text-sm text-[#A69EAC]">
                {activeOption.subtitle} — move cursor to tilt
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose 3D model">
              {MODEL_OPTIONS.map((opt) => {
                const selected = opt.id === model;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModel(opt.id)}
                    aria-pressed={selected}
                    className={`rounded-lg px-3 py-1.5 font-mono text-xs transition-colors ${
                      selected
                        ? 'bg-gradient-to-r from-[#FF557F] to-[#C44D9E] font-semibold text-[#09070D]'
                        : 'border border-white/10 bg-[#09070D]/70 text-[#A69EAC] hover:border-[#9272FF]/50 hover:text-[#F5F1F7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
