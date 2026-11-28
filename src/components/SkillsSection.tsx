import { lazy, Suspense, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { AIToolItem, LearningTopic, portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { AIToolLogo } from './AIToolLogo';
import { SectionErrorBoundary } from './SectionErrorBoundary';
import { SectionHeader } from './SectionHeader';
import { TiltSurface } from './TiltSurface';

const PythonPlayground = lazy(() =>
  import('./PythonPlayground').then((mod) => ({ default: mod.PythonPlayground }))
);

type AITab = 'tools' | 'concepts' | 'planned';
type RoadmapFilter = 'All' | LearningTopic['stage'];

export function SkillsSection() {
  const { reducedMotion } = useDeviceCapabilities();
  const [executedIds, setExecutedIds] = useState<Record<string, boolean>>({});
  const [roadmapFilter, setRoadmapFilter] = useState<RoadmapFilter>('All');
  const [playgroundVisible, setPlaygroundVisible] = useState(false);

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

  const filteredTopics = useMemo(() => {
    if (roadmapFilter === 'All') return portfolioConfig.skills.learningTopics;
    return portfolioConfig.skills.learningTopics.filter((t) => t.stage === roadmapFilter);
  }, [roadmapFilter]);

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
    <section id="skills" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="03"
          eyebrow="Skills & AI Innovation"
          title={portfolioConfig.skills.heading}
          description={portfolioConfig.skills.subheading}
        />

        {/* Core Languages Grid: Python & Java */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {portfolioConfig.skills.items.map((skill, idx) => {
            const hasRun = Boolean(executedIds[skill.id]);

            return (
              <motion.div
                key={skill.id}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltSurface className="h-full">
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 transition-colors duration-200 hover:border-[#FF557F]/45">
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

                      <p className="mt-3 text-sm leading-relaxed text-[var(--vn-muted)]">
                        {skill.tagline}
                      </p>

                      <ul className="mt-5 space-y-2 border-t border-[var(--vn-border)] pt-5">
                        {skill.focusAreas.map((focus) => (
                          <li
                            key={focus}
                            className="flex items-start gap-2.5 text-sm text-[var(--vn-ink)]"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: skill.accentHex }}
                            />
                            <span>{focus}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Interactive Code Preview */}
                    <div className="mt-6 overflow-hidden rounded-xl border border-white/[0.08] bg-[#09070D]">
                      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
                        <span className="font-mono text-[11px] text-[#A69EAC]">
                          {skill.codeLanguage} · Practice Snippet
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleRun(skill.id)}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-white/12 bg-[#100C16] px-2.5 py-1 text-[11px] font-medium text-[#F5F1F7] transition-colors hover:border-[#FF557F]/50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                        >
                          {hasRun ? (
                            <>
                              <RotateCcw className="h-3 w-3 text-[#9272FF]" />
                              <span>Reset Output</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 text-[#FF557F]" />
                              <span>Run Preview</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="overflow-x-auto p-4">
                        <pre className="font-mono text-xs leading-relaxed text-[#F5F1F7]">
                          <code>{skill.sampleCode}</code>
                        </pre>
                      </div>

                      {hasRun && (
                        <div className="border-t border-white/[0.08] bg-[#100C16] px-4 py-3">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[#A69EAC]">
                            Output
                          </p>
                          <pre className="mt-1 font-mono text-xs leading-relaxed text-[#FF557F] whitespace-pre-wrap">
                            {skill.sampleOutput}
                          </pre>
                        </div>
                      )}
                    </div>
                  </article>
                </TiltSurface>
              </motion.div>
            );
          })}
        </div>

        {/* Learning Roadmap Tracker (Done / Learning / Next) */}
        <div className="mt-8 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--vn-accent-violet)]">
                Progress Tracker
              </p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-[var(--vn-ink)]">
                Learning Roadmap (Done / Learning / Next)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Done', 'Learning', 'Next'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setRoadmapFilter(stage)}
                  className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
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

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[var(--vn-muted)]">{topic.track}</span>
                    <span
                      className={
                        topic.stage === 'Done'
                          ? 'text-emerald-500 font-semibold'
                          : topic.stage === 'Learning'
                            ? 'text-[#FF557F] font-semibold'
                            : 'text-[#9272FF] font-semibold'
                      }
                    >
                      {topic.stage}
                    </span>
                  </div>
                  <h4 className="mt-2 font-display text-sm font-semibold text-[var(--vn-ink)]">
                    {topic.title}
                  </h4>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--vn-muted)]">{topic.note}</p>
              </div>
            ))}
          </div>
        </div>

        {/* On-Demand Live Python Playground */}
        <div className="mt-6">
          {!playgroundVisible ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6">
              <div>
                <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                  Live Browser Python
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[var(--vn-ink)]">
                  Want to test Python code right on this page?
                </h3>
                <p className="mt-1 text-sm text-[var(--vn-muted)]">
                  Open the sandbox to edit and run MPC physics math, Fibonacci, or Prime checks inside a Web Worker.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaygroundVisible(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-5 py-2.5 text-sm font-semibold text-[#09070D] hover:brightness-110 whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4" />
                <span>Open Python Playground</span>
              </button>
            </div>
          ) : (
            <SectionErrorBoundary
              silentFallback={
                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-sm text-[var(--vn-muted)]">
                  Python playground failed to initialize in this browser.
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-sm text-[var(--vn-muted)]">
                    Loading Python Playground interface...
                  </div>
                }
              >
                <PythonPlayground />
              </Suspense>
            </SectionErrorBoundary>
          )}
        </div>

        {/* Integrated Artificial Intelligence & Innovation Studio */}
        <div className="mt-10 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 border-b border-[var(--vn-border)] pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                AI &amp; Innovation Studio
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--vn-ink)]">
                {portfolioConfig.aiInnovation.heading}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--vn-muted)]">
                {portfolioConfig.aiInnovation.vision}
              </p>
            </div>

            {/* Studio View Tabs */}
            <div className="flex flex-wrap gap-2 shrink-0">
              {(
                [
                  { id: 'tools', label: 'AI Tools (9)', icon: Bot },
                  { id: 'concepts', label: 'AI Concepts & Learning', icon: Cpu },
                  { id: 'planned', label: 'Planned AI Builds (5)', icon: Sparkles },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = aiTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAiTab(tab.id)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#FF557F]/55 bg-[#FF557F]/12 text-[var(--vn-ink)]'
                        : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#FF557F]" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab 1: AI Tools */}
          {aiTab === 'tools' && (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--vn-muted)]">
                  Honestly categorized by current familiarity—click any card to inspect how I use or study it.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {portfolioConfig.aiInnovation.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveToolCategory(cat)}
                      className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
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

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setSelectedTool(tool)}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4 text-left transition-colors hover:border-[#FF557F]/50 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-sm">
                            <AIToolLogo id={tool.id} name={tool.name} className="h-full w-full" />
                          </div>
                          <div>
                            <h4 className="font-display text-base font-bold text-[var(--vn-ink)] group-hover:text-[#FF557F] transition-colors">
                              {tool.name}
                            </h4>
                            <p className="text-xs text-[var(--vn-muted)]">{tool.role}</p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-medium text-[var(--vn-accent-violet)] shrink-0">
                          {tool.category === 'Interested in Exploring'
                            ? 'Exploring'
                            : tool.category}
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[var(--vn-muted)]">
                        {tool.summary}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Concepts & Honest Demonstrated vs Learning */}
          {aiTab === 'concepts' && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--vn-ink)]">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>Already Practising / Demonstrated</span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {portfolioConfig.aiInnovation.demonstratedVsLearning.demonstrated.map(
                      (item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--vn-muted)]"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--vn-ink)]">
                    <Compass className="h-4 w-4 text-[#FF557F]" />
                    <span>Currently Learning &amp; Exploring</span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {portfolioConfig.aiInnovation.demonstratedVsLearning.learning.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--vn-muted)]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF557F]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-7">
                  {portfolioConfig.aiInnovation.concepts.map((concept) => {
                    const selected = concept.id === activeConcept.id;
                    return (
                      <button
                        key={concept.id}
                        type="button"
                        onClick={() => setActiveConceptId(concept.id)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-[#FF557F]/55 bg-[var(--vn-canvas)]'
                            : 'border-[var(--vn-border)] hover:border-[#9272FF]/50'
                        }`}
                      >
                        <p className="font-mono text-[10px] text-[var(--vn-accent-crimson)]">
                          {concept.status}
                        </p>
                        <p className="mt-1 font-display text-sm font-semibold text-[var(--vn-ink)]">
                          {concept.title}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[var(--vn-ink)]">
                      {activeConcept.title}
                    </h4>
                    <Layers className="h-4 w-4 text-[#9272FF]" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--vn-muted)]">
                    {activeConcept.summary}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-[var(--vn-border)] pt-3">
                    {activeConcept.keyFocus.map((kf) => (
                      <li
                        key={kf}
                        className="flex items-center gap-2 text-xs text-[var(--vn-ink)]"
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

          {/* Tab 3: Planned AI Builds */}
          {aiTab === 'planned' && (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {portfolioConfig.aiInnovation.plannedProjects.map((proj) => (
                <article
                  key={proj.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[var(--vn-accent-violet)]">
                        {proj.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF557F]">
                        <Clock className="h-3 w-3" />
                        <span>{proj.status}</span>
                      </span>
                    </div>
                    <h4 className="mt-2 font-display text-lg font-bold text-[var(--vn-ink)]">
                      {proj.title}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--vn-muted)]">
                      {proj.summary}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[var(--vn-border)] pt-3 text-xs text-[var(--vn-muted)]">
                    {proj.plannedStack.join(' · ')}
                  </div>
                </article>
              ))}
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
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-sm">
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--vn-muted)]">
              {selectedTool.summary}
            </p>
            <div className="mt-4 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
              <p className="font-mono text-[11px] font-semibold text-[var(--vn-accent-violet)]">
                Learning Focus
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--vn-ink)]">
                {selectedTool.learningFocus}
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <a
                href={selectedTool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-4 py-2 text-xs font-semibold text-[#09070D]"
              >
                <span>Visit Official Site</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
