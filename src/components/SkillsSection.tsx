import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Code2, Cpu, Sparkles, Terminal } from 'lucide-react';
import { AIToolCategory, portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { AIToolLogo } from './AIToolLogo';
import { SectionHeader } from './SectionHeader';

type AITab = 'tools' | 'concepts';

export function SkillsSection() {
  const { reducedMotion } = useDeviceCapabilities();
  const [aiTab, setAiTab] = useState<AITab>('tools');
  const [toolFilter, setToolFilter] = useState<'All' | AIToolCategory>('All');

  const filteredTools = useMemo(() => {
    if (toolFilter === 'All') return portfolioConfig.aiInnovation.tools;
    return portfolioConfig.aiInnovation.tools.filter((t) => t.category === toolFilter);
  }, [toolFilter]);

  return (
    <section id="skills" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="02"
          eyebrow="Skills & AI"
          title={portfolioConfig.skills.heading}
          description={portfolioConfig.skills.subheading}
        />

        {/* Core Programming Languages */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {portfolioConfig.skills.items.map((skill, idx) => (
            <motion.article
              key={skill.id}
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <Code2 className="h-5 w-5" style={{ color: skill.accentHex }} />
                    <h3 className="font-display text-2xl font-bold text-[var(--vn-ink)]">
                      {skill.name}
                    </h3>
                  </div>
                  <p className="mt-2 text-base leading-relaxed text-[var(--vn-muted)]">
                    {skill.tagline}
                  </p>
                </div>
                <span
                  className="font-mono text-xs font-medium shrink-0"
                  style={{ color: skill.accentHex }}
                >
                  {skill.status}
                </span>
              </div>

              <ul className="mt-6 space-y-2.5">
                {skill.focusAreas.map((area) => (
                  <li key={area} className="flex items-start gap-2.5 text-base text-[var(--vn-muted)]">
                    <CheckCircle2
                      className="mt-1 h-4 w-4 shrink-0"
                      style={{ color: skill.accentHex }}
                    />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)]">
                <div className="flex items-center justify-between border-b border-[var(--vn-border)] px-4 py-2 text-xs font-mono text-[var(--vn-muted)]">
                  <span className="inline-flex items-center gap-2">
                    <Terminal className="h-3.5 w-3.5" style={{ color: skill.accentHex }} />
                    <span>{skill.codeLanguage}</span>
                  </span>
                  <span>practice</span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs sm:text-sm leading-relaxed text-[var(--vn-ink)]">
                  <code>{skill.sampleCode}</code>
                </pre>
                <div className="border-t border-[var(--vn-border)] bg-[var(--vn-surface)]/50 px-4 py-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--vn-muted)]">
                    Output
                  </p>
                  <pre className="mt-1 overflow-x-auto font-mono text-xs leading-relaxed text-emerald-500">
                    <code>{skill.sampleOutput}</code>
                  </pre>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Next Focus Row */}
        <div className="mt-8 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--vn-accent-violet)]">
            Exploring Next
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-[var(--vn-ink)]">
            {portfolioConfig.skills.upcomingTopics.map((topic, idx) => (
              <span key={topic} className="inline-flex items-center gap-4">
                <span className="font-medium">{topic}</span>
                {idx < portfolioConfig.skills.upcomingTopics.length - 1 && (
                  <span aria-hidden="true" className="text-[var(--vn-muted)] opacity-45">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* AI Tools & AI Concepts (keeping only the two tabs as requested previously) */}
        <div className="mt-12 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--vn-border)] pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--vn-accent-crimson)]">
                AI &amp; Innovation
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--vn-ink)] sm:text-3xl">
                {portfolioConfig.aiInnovation.heading}
              </h3>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--vn-muted)]">
                {portfolioConfig.aiInnovation.subheading}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="AI section tabs"
              className="flex flex-wrap items-center gap-2 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={aiTab === 'tools'}
                onClick={() => setAiTab('tools')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  aiTab === 'tools'
                    ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[var(--vn-ink)]'
                    : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                }`}
              >
                <Sparkles className="h-4 w-4 text-[#FF557F]" />
                <span>AI Tools</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={aiTab === 'concepts'}
                onClick={() => setAiTab('concepts')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  aiTab === 'concepts'
                    ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[var(--vn-ink)]'
                    : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                }`}
              >
                <Cpu className="h-4 w-4 text-[#9272FF]" />
                <span>AI Concepts &amp; Learning</span>
              </button>
            </div>
          </div>

          {aiTab === 'tools' ? (
            <div className="mt-6">
              <div
                role="group"
                aria-label="Filter AI tools by category"
                className="flex flex-wrap items-center gap-2"
              >
                {portfolioConfig.aiInnovation.categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={toolFilter === cat}
                    onClick={() => setToolFilter(cat)}
                    className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      toolFilter === cat
                        ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[var(--vn-ink)]'
                        : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredTools.map((tool) => (
                  <article
                    key={tool.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5 transition-colors hover:border-[#FF557F]/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AIToolLogo id={tool.id} name={tool.name} brandColor={tool.brandColor} />
                          <div className="min-w-0">
                            <h4 className="truncate font-display text-lg font-bold text-[var(--vn-ink)]">
                              {tool.name}
                            </h4>
                            <p className="text-xs font-medium text-[var(--vn-accent-crimson)]">
                              {tool.category}
                            </p>
                          </div>
                        </div>
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Visit ${tool.name}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#9272FF]/60 hover:text-[var(--vn-ink)]"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>

                      <p className="mt-3 text-sm font-semibold text-[var(--vn-ink)]">
                        {tool.role}
                      </p>
                      <p className="mt-1.5 text-base leading-relaxed text-[var(--vn-muted)]">
                        {tool.summary}
                      </p>
                    </div>

                    <p className="mt-4 border-t border-[var(--vn-border)] pt-3 text-sm text-[var(--vn-muted)]">
                      {tool.learningFocus}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {portfolioConfig.aiInnovation.concepts.map((concept) => (
                <article
                  key={concept.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-display text-lg font-bold text-[var(--vn-ink)]">
                        {concept.title}
                      </h4>
                      <span
                        className={`font-mono text-xs font-medium shrink-0 ${
                          concept.status === 'Currently Learning'
                            ? 'text-[#FF557F]'
                            : 'text-[#9272FF]'
                        }`}
                      >
                        {concept.status}
                      </span>
                    </div>
                    <p className="mt-2 text-base leading-relaxed text-[var(--vn-muted)]">
                      {concept.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--vn-border)] pt-3 text-sm text-[var(--vn-muted)]">
                    {concept.keyFocus.map((item, idx) => (
                      <span key={item} className="inline-flex items-center gap-3">
                        <span>{item}</span>
                        {idx < concept.keyFocus.length - 1 && (
                          <span aria-hidden="true" className="opacity-35">
                            ·
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
