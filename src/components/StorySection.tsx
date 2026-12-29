import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react';
import { LearningTopic, portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { IntroVideo } from './IntroVideo';
import { SectionHeader } from './SectionHeader';

const pillarIcons = [BookOpen, Cpu, Layers, Compass];

type RoadmapFilter = 'All' | LearningTopic['stage'];

export function StorySection() {
  const { reducedMotion } = useDeviceCapabilities();
  const [roadmapFilter, setRoadmapFilter] = useState<RoadmapFilter>('All');

  const filteredTopics = useMemo(() => {
    if (roadmapFilter === 'All') return portfolioConfig.skills.learningTopics;
    return portfolioConfig.skills.learningTopics.filter((t) => t.stage === roadmapFilter);
  }, [roadmapFilter]);

  return (
    <section id="story" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        {/* Kept Intro Video right above the Story heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-14 sm:mb-16"
        >
          <IntroVideo />
        </motion.div>

        <SectionHeader
          index="01"
          eyebrow="Story & Direction"
          title={portfolioConfig.about.heading}
          description={portfolioConfig.education.subheading}
        />

        {/* Row 1: Narrative + 4 Core Pillars */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8 lg:col-span-6"
          >
            <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
              About Me
            </p>
            <div className="mt-4 space-y-4 text-base leading-relaxed text-[var(--vn-muted)]">
              {portfolioConfig.about.paragraphs.map((paragraph, idx) => (
                <p
                  key={paragraph}
                  className={idx === 0 ? 'text-lg font-medium text-[var(--vn-ink)]' : ''}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </motion.div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-6">
            {portfolioConfig.about.pillars.map((pillar, index) => {
              const Icon = pillarIcons[index % pillarIcons.length];
              return (
                <article
                  key={pillar.title}
                  className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 transition-colors hover:border-[#FF557F]/40"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 shrink-0 text-[#FF557F]" />
                    <h3 className="font-display text-lg font-semibold text-[var(--vn-ink)]">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-base leading-relaxed text-[var(--vn-muted)]">
                    {pillar.detail}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* Row 2: Academic Path */}
        <div className="mt-8">
          {portfolioConfig.education.items.map((edu) => (
            <div
              key={edu.id}
              className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                    {edu.timeframe}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--vn-ink)]">
                    {edu.level}
                  </h3>
                  <p className="mt-1 text-base font-medium text-[var(--vn-accent-violet)]">
                    {edu.stream}
                  </p>
                </div>
                <GraduationCap className="h-6 w-6 shrink-0 text-[#FF557F]" />
              </div>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--vn-muted)]">
                {edu.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--vn-border)] pt-4 text-sm text-[var(--vn-muted)]">
                {edu.subjects.map((subject, idx) => (
                  <span key={subject} className="inline-flex items-center gap-3">
                    <span className="font-medium text-[var(--vn-ink)]">{subject}</span>
                    {idx < edu.subjects.length - 1 && (
                      <span aria-hidden="true" className="opacity-35">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Row 3: Unified My Learning Roadmap (Done / Learning / Next) */}
        <div className="mt-8 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 border-b border-[var(--vn-border)] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--vn-accent-violet)]">
                Roadmap
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--vn-ink)]">
                My Learning Roadmap
              </h3>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--vn-muted)]">
                From core MPC reasoning and programming fundamentals to applied AI and software engineering.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter learning roadmap by stage"
              className="flex flex-wrap items-center gap-2 shrink-0"
            >
              {(['All', 'Done', 'Learning', 'Next'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setRoadmapFilter(stage)}
                  aria-pressed={roadmapFilter === stage}
                  className={`min-h-[40px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                    roadmapFilter === stage
                      ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[var(--vn-ink)]'
                      : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTopics.map((topic) => (
              <article
                key={topic.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-mono text-xs text-[var(--vn-muted)]">{topic.track}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
                        topic.stage === 'Done'
                          ? 'text-emerald-500'
                          : topic.stage === 'Learning'
                            ? 'text-[#FF557F]'
                            : 'text-[#9272FF]'
                      }`}
                    >
                      {topic.stage === 'Done' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : topic.stage === 'Learning' ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      <span>{topic.stage}</span>
                    </span>
                  </div>
                  <h4 className="mt-2.5 font-display text-lg font-semibold text-[var(--vn-ink)]">
                    {topic.title}
                  </h4>
                </div>
                <p className="mt-2.5 text-base leading-relaxed text-[var(--vn-muted)]">
                  {topic.note}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
