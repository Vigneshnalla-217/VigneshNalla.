import { Bot, Sparkles } from 'lucide-react';
import { PhysicsLabCard } from './PhysicsLabCard';
import { PythonPlayground } from './PythonPlayground';
import { SectionHeader } from './SectionHeader';

interface StudyHubSectionProps {
  onOpenAskVignesh: () => void;
}

export function StudyHubSection({ onOpenAskVignesh }: StudyHubSectionProps) {
  return (
    <section id="studyhub" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="03"
          eyebrow="Interactive Lab"
          title="Study Hub & Code Sandbox"
          description="Hands-on MPC projectile physics, interactive Python snippets, and my AI study helper."
        />

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <PhysicsLabCard />
          <PythonPlayground />
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FF557F]/40 bg-[#FF557F]/12 text-[#FF557F]">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[var(--vn-ink)]">
                Ask Vignesh AI Study Helper
              </h3>
              <p className="mt-1 max-w-2xl text-base text-[var(--vn-muted)]">
                Upload a photo, PDF, or study notes—or ask Maths, Physics, Chemistry, Python, or portfolio questions.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAskVignesh}
            className="inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#C44D9E] px-6 py-3 text-sm font-semibold text-[#09070D] transition-all hover:brightness-110 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>Open Ask Vignesh</span>
          </button>
        </div>
      </div>
    </section>
  );
}
