import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Compass,
  Cpu,
  Layers,
  Play,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import { AIToolItem, portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { AIToolLogo } from './AIToolLogo';
import { SectionHeader } from './SectionHeader';

type AITab = 'tools' | 'concepts';

export function SkillsSection() {
  const { reducedMotion } = useDeviceCapabilities();
  const [executedIds, setExecutedIds] = useState<Record<string, boolean>>({});

  // AI & Innovation Studio state
  const [aiTab, setAiTab] = useState<AITab>('tools');
  const [activeToolCategory, setActiveToolCategory] = useState<string>('All');
  const [selectedTool, setSelectedTool] = useState<AIToolItem | null>(null);
  const [activeConceptId, setActiveConceptId] = useState<string>(
    portfolioConfig.aiInnovation.concepts[0].id
  );

  const toggleRun = (id: string) => {
    setExecutedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredTools = useMemo(() => {
    if (activeToolCategory === 'All') return portfolioConfig.aiInnovation.tools;
    return portfolioConfig.aiInnovation.tools.filter(
      (tool) => tool.category === activeToolCategory
    );
  }, [activeToolCategory]);

  const activeConcept =
    portfolioConfig.aiInnovation.concepts.find((c) => c.id === activeConceptId) ??
    portfolioConfig.aiInnovation.concepts[0];

  return (
    <section id="skills" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="02"
          eyebrow="Skills & AI"
          title={portfolioConfig.skills.heading}
          description={portfolioConfig.skills.subheading}
        />

        {/* Core Languages Grid: Python & Java */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {portfolioConfig.skills.items.map((skill, idx) => {
            const hasRun = Boolean(executedIds[skill.id]);

            return (
              <motion.article
                key={skill.id}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p
                        className="font-mono text-xs font-medium tracking-wide"
                        style={{ color: skill.accentHex }}
                      >
                        {skill.status}
                      </p>
                      <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--vn-ink)]">
                        {skill.name}
                      </h3>
                    </div>
                    <Terminal
                      className="h-5 w-5 shrink-0"
                      style={{ color: skill.accentHex }}
                    />
                  </div>

                  <p className="mt-3 text-base leading-relaxed text-[var(--vn-muted)]">
                    {skill.tagline}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-[var(--vn-border)] pt-5">
                    {skill.focusAreas.map((focus) => (
                      <li
                        key={focus}
                        className="flex items-start gap-2.5 text-base text-[var(--vn-ink)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: skill.accentHex }}
                        />
                        <span>{focus}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interactive Code Preview */}
                <div className="mt-6 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[#09070D]">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
                    <span className="font-mono text-xs text-[#A69EAC]">
                      {skill.codeLanguage} · Practice Snippet
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleRun(skill.id)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#100C16] px-3 py-1 text-xs font-medium text-[#F5F1F7] transition-colors hover:border-[#FF557F]/50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                    >
                      {hasRun ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5 text-[#9272FF]" />
                          <span>Reset</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 text-[#FF557F]" />
                          <span>Run Preview</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="overflow-x-auto p-4">
                    <pre className="font-mono text-xs sm:text-sm leading-relaxed text-[#F5F1F7]">
                      <code>{skill.sampleCode}</code>
                    </pre>
                  </div>

                  {hasRun && (
                    <div className="border-t border-white/[0.08] bg-[#100C16] px-4 py-3">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#A69EAC]">
                        Output
                      </p>
                      <pre className="mt-1 font-mono text-xs sm:text-sm leading-relaxed text-[#FF557F] whitespace-pre-wrap">
                        {skill.sampleOutput}
                      </pre>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Integrated Artificial Intelligence & Innovation Studio */}
        <div className="mt-12 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 border-b border-[var(--vn-border)] pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                AI &amp; Innovation
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--vn-ink)]">
                {portfolioConfig.aiInnovation.heading}
              </h3>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--vn-muted)]">
                {portfolioConfig.aiInnovation.vision}
              </p>
            </div>

            {/* Studio View Tabs (AI Tools + AI Concepts & Learning) */}
            <div className="flex flex-wrap gap-2 shrink-0">
              {(
                [
                  { id: 'tools', label: 'AI Tools', icon: Bot },
                  { id: 'concepts', label: 'AI Concepts & Learning', icon: Cpu },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = aiTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAiTab(tab.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                      active
                        ? 'border-[#FF557F]/55 bg-[#FF557F]/12 text-[var(--vn-ink)]'
                        : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[#FF557F]" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab 1: AI Tools */}
          {aiTab === 'tools' && (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-base text-[var(--vn-muted)]">
                  Organized by how I use each tool in my workflow—select a card for details.
                </p>
                <div className="flex flex-wrap gap-2">
                  {portfolioConfig.aiInnovation.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveToolCategory(cat)}
                      className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        activeToolCategory === cat
                          ? 'border-[#9272FF]/55 bg-[#9272FF]/15 text-[var(--vn-ink)]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setSelectedTool(tool)}
                    className="group flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5 text-left transition-colors hover:border-[#FF557F]/45 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--vn-border)] bg-white/5">
                            <AIToolLogo id={tool.id} name={tool.name} className="h-full w-full" />
                          </div>
                          <div>
                            <h4 className="font-display text-lg font-bold text-[var(--vn-ink)] group-hover:text-[#FF557F] transition-colors">
                              {tool.name}
                            </h4>
                            <p className="text-sm text-[var(--vn-muted)]">{tool.role}</p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-medium text-[var(--vn-accent-violet)] shrink-0">
                          {tool.category === 'Interested in Exploring'
                            ? 'Exploring'
                            : tool.category}
                        </span>
                      </div>
                      <p className="mt-3 text-base leading-relaxed text-[var(--vn-muted)]">
                        {tool.summary}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: AI Concepts & Learning */}
          {aiTab === 'concepts' && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-6">
                  <div className="flex items-center gap-2.5 text-base font-semibold text-[var(--vn-ink)]">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>Core Strengths</span>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {portfolioConfig.aiInnovation.demonstratedVsLearning.demonstrated.map(
                      (item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-base leading-relaxed text-[var(--vn-muted)]"
                        >
                          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-6">
                  <div className="flex items-center gap-2.5 text-base font-semibold text-[var(--vn-ink)]">
                    <Compass className="h-4 w-4 text-[#FF557F]" />
                    <span>Active Focus Areas</span>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {portfolioConfig.aiInnovation.demonstratedVsLearning.learning.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-base leading-relaxed text-[var(--vn-muted)]"
                      >
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF557F]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
                  {portfolioConfig.aiInnovation.concepts.map((concept) => {
                    const selected = concept.id === activeConcept.id;
                    return (
                      <button
                        key={concept.id}
                        type="button"
                        onClick={() => setActiveConceptId(concept.id)}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          selected
                            ? 'border-[#FF557F]/55 bg-[var(--vn-canvas)]'
                            : 'border-[var(--vn-border)] hover:border-[#9272FF]/50'
                        }`}
                      >
                        <p className="font-mono text-[11px] text-[var(--vn-accent-crimson)]">
                          {concept.status}
                        </p>
                        <p className="mt-1 font-display text-base font-semibold text-[var(--vn-ink)]">
                          {concept.title}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-6 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-xl font-bold text-[var(--vn-ink)]">
                      {activeConcept.title}
                    </h4>
                    <Layers className="h-4 w-4 text-[#9272FF]" />
                  </div>
                  <p className="mt-2.5 text-base leading-relaxed text-[var(--vn-muted)]">
                    {activeConcept.summary}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-[var(--vn-border)] pt-4">
                    {activeConcept.keyFocus.map((kf) => (
                      <li
                        key={kf}
                        className="flex items-center gap-2.5 text-base text-[var(--vn-ink)]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#9272FF]" />
                        <span>{kf}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected AI Tool Inspector Modal */}
      {selectedTool && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-tool-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedTool(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--vn-border)] bg-white/5">
                  <AIToolLogo id={selectedTool.id} name={selectedTool.name} className="h-full w-full" />
                </div>
                <div>
                  <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                    {selectedTool.category}
                  </p>
                  <h3
                    id="ai-tool-modal-title"
                    className="font-display text-xl font-bold text-[var(--vn-ink)]"
                  >
                    {selectedTool.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                aria-label="Close AI tool details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-base leading-relaxed text-[var(--vn-muted)]">
              {selectedTool.summary}
            </p>
            <div className="mt-4 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
              <p className="font-mono text-xs font-semibold text-[var(--vn-accent-violet)]">
                Learning Focus
              </p>
              <p className="mt-1 text-base leading-relaxed text-[var(--vn-ink)]">
                {selectedTool.learningFocus}
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <a
                href={selectedTool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-5 py-2.5 text-sm font-semibold text-[#09070D]"
              >
                <span>Visit Official Site</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
