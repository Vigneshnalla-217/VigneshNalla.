import { lazy, Suspense, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Award, BookOpen, Compass, Cpu, GraduationCap, Layers, Target } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { SectionErrorBoundary } from './SectionErrorBoundary';
import { SectionHeader } from './SectionHeader';
import { TiltSurface } from './TiltSurface';

const PhysicsLabCard = lazy(() =>
  import('./PhysicsLabCard').then((mod) => ({ default: mod.PhysicsLabCard }))
);

const pillarIcons = [BookOpen, Cpu, Layers, Compass];

export function StorySection() {
  const { reducedMotion } = useDeviceCapabilities();
  const timelineRef = useRef<HTMLDivElement>(null);

  const [activeGoalId, setActiveGoalId] = useState<string>(portfolioConfig.goals.items[0].id);
  const [selectedStageId, setSelectedStageId] = useState<string>(portfolioConfig.journey[0].id);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 75%', 'end 65%'],
  });
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  const activeGoal =
    portfolioConfig.goals.items.find((g) => g.id === activeGoalId) ?? portfolioConfig.goals.items[0];
  const activeStage =
    portfolioConfig.journey.find((s) => s.id === selectedStageId) ?? portfolioConfig.journey[0];

  return (
    <section id="story" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="02"
          eyebrow="Story & Direction"
          title={portfolioConfig.about.heading}
          description={portfolioConfig.education.subheading}
        />

        {/* Bento Row 1: Narrative + 4 Pillars */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
            {portfolioConfig.about.pillars.map((pillar, index) => {
              const Icon = pillarIcons[index % pillarIcons.length];
              return (
                <TiltSurface key={pillar.title} className="h-full" maxTiltDeg={4}>
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-5 transition-colors hover:border-[#FF557F]/45">
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 shrink-0 text-[#FF557F]" />
                      <h3 className="font-display text-base font-semibold text-[var(--vn-ink)]">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--vn-muted)]">
                      {pillar.detail}
                    </p>
                  </article>
                </TiltSurface>
              );
            })}
          </div>
        </div>

        {/* Bento Row 2: Academic MPC Card + Interactive Physics Sandbox */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 lg:col-span-6">
            {portfolioConfig.education.items.map((edu) => (
              <div key={edu.id}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                      {edu.timeframe}
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--vn-ink)]">
                      {edu.level}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[var(--vn-accent-violet)]">
                      {edu.stream}
                    </p>
                  </div>
                  <GraduationCap className="h-6 w-6 shrink-0 text-[#FF557F]" />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[var(--vn-muted)]">
                  {edu.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--vn-border)] pt-4 text-xs text-[var(--vn-muted)]">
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

            {/* Honest Certifications Placeholder */}
            <div className="mt-6 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--vn-ink)]">
                <Award className="h-4 w-4 text-[#9272FF]" />
                <span>Certifications &amp; Coursework</span>
              </div>
              {portfolioConfig.education.certifications.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--vn-muted)]">
                  {portfolioConfig.education.certifications.map((cert) => (
                    <li key={cert.id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--vn-ink)]">{cert.title}</span>
                      <span>{cert.issuer}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-[var(--vn-muted)]">
                  No formal technical certifications yet—currently focused on Intermediate MPC studies alongside self-paced Python and Java foundations.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <SectionErrorBoundary
              silentFallback={
                <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-sm text-[var(--vn-muted)]">
                  Interactive MPC Physics Lab could not initialize on this device.
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[300px] items-center justify-center rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] text-sm text-[var(--vn-muted)]">
                    Loading Physics Sandbox...
                  </div>
                }
              >
                <PhysicsLabCard />
              </Suspense>
            </SectionErrorBoundary>
          </div>
        </div>

        {/* Row 3: Scroll-Driven Self-Drawing Timeline (Now -> Next -> Future) + Interactive 7 Goals */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Self-drawing Journey Timeline */}
          <div
            ref={timelineRef}
            className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-medium text-[var(--vn-accent-violet)]">
                  Now &rarr; Next &rarr; Future
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[var(--vn-ink)]">
                  Learning Trajectory
                </h3>
              </div>
              <span className="font-mono text-xs text-[var(--vn-muted)]">
                {activeStage.phaseLabel}
              </span>
            </div>

            <div className="relative mt-6 pl-7">
              <div
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-2.5 w-[2px] rounded-full bg-[var(--vn-border)]"
              />
              {!reducedMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{ scaleY: lineScaleY, transformOrigin: 'top center' }}
                  className="absolute top-2 bottom-2 left-2.5 w-[2px] rounded-full bg-gradient-to-b from-[#FF557F] via-[#C44D9E] to-[#9272FF]"
                />
              )}

              <div className="space-y-4">
                {portfolioConfig.journey.map((stage) => {
                  const isSelected = stage.id === activeStage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setSelectedStageId(stage.id)}
                      className={`relative block w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                        isSelected
                          ? 'border-[#FF557F]/55 bg-[var(--vn-canvas)]'
                          : 'border-[var(--vn-border)] bg-transparent hover:border-[#9272FF]/45'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute top-5 -left-[23px] h-3 w-3 rounded-full border-2 ${
                          isSelected
                            ? 'border-[#FF557F] bg-[#FF557F]'
                            : 'border-[#9272FF] bg-[var(--vn-surface)]'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--vn-accent-crimson)]">
                          {stage.phase} · {stage.stepNumber}
                        </span>
                        {stage.isCurrent && (
                          <span className="font-mono text-[11px] font-medium text-[var(--vn-accent-violet)]">
                            Active
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1 font-display text-base font-semibold text-[var(--vn-ink)]">
                        {stage.title}
                      </h4>
                      {isSelected && (
                        <div className="mt-2 space-y-2">
                          <p className="text-xs leading-relaxed text-[var(--vn-muted)]">
                            {stage.summary}
                          </p>
                          <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[var(--vn-ink)]">
                            {stage.highlights.map((hl, i) => (
                              <span key={hl} className="inline-flex items-center gap-2.5">
                                <span>{hl}</span>
                                {i < stage.highlights.length - 1 && (
                                  <span aria-hidden="true" className="opacity-35">
                                    ·
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive 7 Goals Matrix */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                    Roadmap
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[var(--vn-ink)]">
                    {portfolioConfig.goals.heading}
                  </h3>
                </div>
                <Target className="h-5 w-5 text-[#FF557F]" />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2">
                {portfolioConfig.goals.items.map((goal) => {
                  const selected = goal.id === activeGoal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setActiveGoalId(goal.id)}
                      className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                        selected
                          ? 'border-[#9272FF]/60 bg-[var(--vn-canvas)] text-[var(--vn-ink)]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#FF557F] shrink-0">
                          {goal.index}
                        </span>
                        <span className="truncate text-sm font-medium">{goal.title}</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-75 shrink-0 hidden sm:inline">
                        {goal.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
              <p className="font-mono text-[11px] font-medium text-[var(--vn-accent-violet)]">
                {activeGoal.index} · {activeGoal.category}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--vn-muted)]">
                {activeGoal.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
