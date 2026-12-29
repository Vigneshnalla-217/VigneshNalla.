import { motion } from 'motion/react';
import { Compass, Layers, Target } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { IntroVideo } from './IntroVideo';

const pillarIcons = [Compass, Target, Layers];

export function StorySection() {
  const { reducedMotion } = useDeviceCapabilities();

  return (
    <section id="story" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        {/* Intro Video directly above the Story heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <IntroVideo />
        </motion.div>

        {/* Heading + subline + two short sentences */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-14 max-w-3xl text-center sm:mt-16"
        >
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[var(--vn-accent-crimson)]">
            01 · Story
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[var(--vn-ink)] sm:text-4xl lg:text-5xl [text-wrap:balance]">
            {portfolioConfig.about.heading}
          </h2>
          <div className="mt-5 space-y-2 text-base leading-relaxed text-[var(--vn-muted)] sm:text-lg">
            {portfolioConfig.about.paragraphs.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
        </motion.div>

        {/* Three core pillars (title + one line each) */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 sm:mt-14">
          {portfolioConfig.about.pillars.map((pillar, index) => {
            const Icon = pillarIcons[index % pillarIcons.length];
            return (
              <motion.article
                key={pillar.title}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 transition-colors hover:border-[#FF557F]/40"
              >
                <Icon className="h-5 w-5 text-[#FF557F]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-xl font-bold text-[var(--vn-ink)]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--vn-muted)]">
                  {pillar.detail}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
