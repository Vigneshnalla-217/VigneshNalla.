import { useState } from 'react';
import HeroBackground, { HeroModel } from './HeroBackground';
import { SectionErrorBoundary } from './SectionErrorBoundary';

const MODELS: { id: HeroModel; label: string }[] = [
  { id: 'morph', label: 'Morph' },
  { id: 'neural', label: 'Neural' },
  { id: 'armillary', label: 'Armillary' },
  { id: 'lorenz', label: 'Lorenz' },
  { id: 'vortex', label: 'Vortex' },
  { id: 'merkaba', label: 'Merkaba' },
];

export function MiddleShowcase3D() {
  const [model, setModel] = useState<HeroModel>('morph');

  return (
    <section aria-label="Interactive 3D Visualization" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--vn-border)] bg-[var(--vn-surface)]/45">
          <div className="relative h-[360px] w-full sm:h-[440px]">
            <SectionErrorBoundary silentFallback={null}>
              <HeroBackground model={model} />
            </SectionErrorBoundary>

            <div className="pointer-events-none absolute inset-x-0 top-6 flex flex-col items-center px-4 text-center">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.22em] text-[var(--vn-accent-crimson)]">
                Interactive 3D Stage
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[var(--vn-ink)] sm:text-3xl">
                Geometry, Code &amp; Motion
              </h2>
            </div>

            <div
              role="group"
              aria-label="Choose 3D model"
              className="absolute inset-x-0 bottom-5 flex flex-wrap items-center justify-center gap-2 px-4"
            >
              {MODELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setModel(item.id)}
                  aria-pressed={model === item.id}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors backdrop-blur-sm ${
                    model === item.id
                      ? 'border-[#FF557F]/65 bg-[#FF557F]/20 text-[var(--vn-ink)]'
                      : 'border-[var(--vn-border)] bg-[var(--vn-canvas)]/70 text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
