import { motion } from 'motion/react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface SectionHeaderProps {
  index: string;
  eyebrow: string;
  title: string;
  description?: string;
}

export function SectionHeader({ index, eyebrow, title, description }: SectionHeaderProps) {
  const { reducedMotion } = useDeviceCapabilities();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-2xl"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-[var(--vn-muted)]">
        <span className="font-mono tabular-nums text-[var(--vn-accent-crimson)]">{index}.</span>
        <span aria-hidden="true" className="opacity-35">
          /
        </span>
        <span className="tracking-wide text-[#C44D9E]">{eyebrow}</span>
      </div>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--vn-ink)] sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-[var(--vn-muted)]">
          {description}
        </p>
      )}
    </motion.div>
  );
}
