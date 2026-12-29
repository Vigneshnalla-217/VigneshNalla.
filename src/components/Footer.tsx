import { motion } from 'motion/react';
import { Command } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface FooterProps {
  onOpenCommandPalette: () => void;
}

export function Footer({ onOpenCommandPalette }: FooterProps) {
  const { reducedMotion } = useDeviceCapabilities();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--vn-border)] bg-[var(--vn-canvas)] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-[var(--vn-border)] pb-10 md:flex-row md:items-end">
          <div>
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--vn-accent-crimson)]"
            >
              {portfolioConfig.brand.signature}
            </motion.p>

            <div className="mt-3 flex items-center gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--vn-ink)]">
                  {portfolioConfig.personal.displayName}
                </h2>
                <p className="mt-1 text-base text-[var(--vn-muted)]">
                  {portfolioConfig.personal.title}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-base text-[var(--vn-muted)]">
            <a
              href={`mailto:${portfolioConfig.social.email}`}
              className="transition-colors hover:text-[#FF557F]"
            >
              Email
            </a>
            <a
              href={portfolioConfig.social.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#9272FF]"
            >
              GitHub
            </a>
            <a
              href={portfolioConfig.social.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#C44D9E]"
            >
              Instagram
            </a>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--vn-muted)] transition-colors hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#9272FF]"
            >
              <Command className="h-4 w-4 text-[#9272FF]" />
              <span>Quick Menu</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 text-sm text-[var(--vn-muted)] sm:flex-row sm:items-center">
          <p>
            &copy; {year} {portfolioConfig.personal.displayName} · {portfolioConfig.brand.domain}
          </p>
          <p>Intermediate 2nd Year · MPC · Python &amp; Java</p>
        </div>
      </div>
    </footer>
  );
}
