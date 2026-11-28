import { ArrowLeft, Compass } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';

interface NotFoundViewProps {
  onBackHome: () => void;
}

export function NotFoundView({ onBackHome }: NotFoundViewProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--vn-canvas)] px-4 py-20 text-center">
      <div className="max-w-md rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-8 shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#FF557F]/35 bg-[#FF557F]/10 text-[#FF557F]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="mt-5 font-mono text-xs font-semibold tracking-widest text-[#FF557F]">
          ERROR 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[var(--vn-ink)]">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--vn-muted)]">
          The page you are looking for does not exist on {portfolioConfig.brand.domain}. Return to the portfolio homepage to explore Vignesh’s work.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-6 py-2.5 text-sm font-semibold text-[#09070D] transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF557F]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Portfolio</span>
        </button>
      </div>
    </main>
  );
}
