import { lazy, Suspense, useState } from 'react';
import { ArrowRight, Bot, Calculator, Code2, Play } from 'lucide-react';
import { SectionErrorBoundary } from './SectionErrorBoundary';
import { SectionHeader } from './SectionHeader';

const PhysicsLabCard = lazy(() =>
  import('./PhysicsLabCard').then((mod) => ({ default: mod.PhysicsLabCard }))
);

const PythonPlayground = lazy(() =>
  import('./PythonPlayground').then((mod) => ({ default: mod.PythonPlayground }))
);

interface StudyHubSectionProps {
  onOpenAskVignesh: () => void;
}

const MPC_REFERENCE_TOPICS = [
  {
    subject: 'Physics',
    formula: 'R = (v₀² · sin 2θ) / g',
    label: 'Projectile horizontal range on level ground',
  },
  {
    subject: 'Mathematics',
    formula: 'sin²θ + cos²θ = 1',
    label: 'Core trigonometric identity for vectors and calculus',
  },
  {
    subject: 'Python',
    formula: 'def solve(x): return x',
    label: 'Modular functions with clear inputs and return values',
  },
] as const;

export function StudyHubSection({ onOpenAskVignesh }: StudyHubSectionProps) {
  const [playgroundOpen, setPlaygroundOpen] = useState(false);

  return (
    <section id="studyhub" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="03"
          eyebrow="Study Hub"
          title="Interactive MPC & Code Lab"
          description="Experiment with projectile physics, run Python scripts directly in your browser, or ask a question with the study assistant."
        />

        {/* Row 1: Physics Sandbox + Study Reference & AI Assistant */}
        <div className="mt-14 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionErrorBoundary
              silentFallback={
                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-base text-[var(--vn-muted)]">
                  Interactive MPC Physics Lab is unavailable in this browser.
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[340px] items-center justify-center rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] text-base text-[var(--vn-muted)]">
                    Loading Physics Sandbox...
                  </div>
                }
              >
                <PhysicsLabCard />
              </Suspense>
            </SectionErrorBoundary>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-medium text-[var(--vn-accent-violet)]">
                    Quick Reference
                  </p>
                  <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--vn-ink)]">
                    MPC &amp; Coding Companion
                  </h3>
                </div>
                <Calculator className="h-5 w-5 shrink-0 text-[#9272FF]" />
              </div>

              <p className="mt-3 text-base leading-relaxed text-[var(--vn-muted)]">
                Key formulas and syntax reminders I pair with step-by-step practice and AI study breakdowns.
              </p>

              <div className="mt-6 divide-y divide-[var(--vn-border)] border-t border-b border-[var(--vn-border)]">
                {MPC_REFERENCE_TOPICS.map((item) => (
                  <div key={item.subject} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                        {item.subject}
                      </span>
                      <code className="font-mono text-sm font-medium text-[var(--vn-ink)]">
                        {item.formula}
                      </code>
                    </div>
                    <p className="mt-1 text-base text-[var(--vn-muted)]">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={onOpenAskVignesh}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-5 py-3 text-base font-semibold text-[#09070D] transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
              >
                <Bot className="h-4 w-4 shrink-0" />
                <span>Open Ask Vignesh AI</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Live Browser Python Sandbox */}
        <div className="mt-8">
          {!playgroundOpen ? (
            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--vn-accent-crimson)]">
                  <Code2 className="h-4 w-4" />
                  <span className="font-mono text-xs">Browser Python Lab</span>
                </div>
                <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[var(--vn-ink)]">
                  Run Live Python Code
                </h3>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--vn-muted)]">
                  Edit and execute MPC projectile math, Fibonacci sequences, or Prime checks right here in an isolated Web Worker.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaygroundOpen(true)}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FF557F]/50 bg-[#FF557F]/12 px-6 py-3 text-base font-semibold text-[var(--vn-ink)] transition-colors hover:bg-[#FF557F] hover:text-[#09070D] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF557F]"
              >
                <Play className="h-4 w-4" />
                <span>Launch Python Sandbox</span>
              </button>
            </div>
          ) : (
            <SectionErrorBoundary
              silentFallback={
                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-base text-[var(--vn-muted)]">
                  Python playground failed to initialize in this browser.
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-base text-[var(--vn-muted)]">
                    Loading Python Playground interface...
                  </div>
                }
              >
                <PythonPlayground />
              </Suspense>
            </SectionErrorBoundary>
          )}
        </div>
      </div>
    </section>
  );
}
