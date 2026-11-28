import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Clock,
  Code2,
  Eye,
  FolderGit2,
  Github,
  RotateCw,
  Star,
  X,
} from 'lucide-react';
import { portfolioConfig, ProjectItem } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { SectionHeader } from './SectionHeader';
import { TiltSurface } from './TiltSurface';

interface GitHubRepoSummary {
  id: number;
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stars: number;
  updatedAt: string;
}

interface GitHubFeedResponse {
  username: string;
  profileUrl?: string;
  available?: boolean;
  repos: GitHubRepoSummary[];
  message?: string;
}

function ProjectVisual({ theme, title }: { theme: ProjectItem['visualTheme']; title: string }) {
  if (theme === 'python') {
    return (
      <div
        aria-label={`${title} geometric illustration`}
        className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#160F1E] via-[#09070D] to-[#1D0D19]"
      >
        <svg viewBox="0 0 320 160" className="h-full w-full opacity-90" fill="none">
          <defs>
            <linearGradient id="py-line" x1="0" y1="0" x2="320" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF557F" />
              <stop offset="100%" stopColor="#9272FF" />
            </linearGradient>
          </defs>
          <path d="M24 128H296M24 32H296" stroke="#ffffff" strokeOpacity="0.06" />
          <path d="M64 16V144M160 16V144M256 16V144" stroke="#ffffff" strokeOpacity="0.06" />
          <rect x="64" y="42" width="192" height="76" rx="12" fill="#100C16" stroke="url(#py-line)" strokeWidth="1.5" />
          <path d="M88 70L104 80L88 90" stroke="#FF557F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="116" y1="90" x2="152" y2="90" stroke="#9272FF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="116" y1="70" x2="218" y2="70" stroke="#F5F1F7" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
          <circle cx="232" cy="56" r="4" fill="#FF557F" />
        </svg>
      </div>
    );
  }

  if (theme === 'java') {
    return (
      <div
        aria-label={`${title} geometric illustration`}
        className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#130E22] via-[#09070D] to-[#190F1E]"
      >
        <svg viewBox="0 0 320 160" className="h-full w-full opacity-90" fill="none">
          <circle cx="160" cy="80" r="54" stroke="#9272FF" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="5 5" />
          <polygon points="160,34 204,60 204,102 160,126 116,102 116,60" fill="#100C16" stroke="#9272FF" strokeWidth="1.75" />
          <polygon points="160,52 186,67 186,95 160,110 134,95 134,67" fill="#FF557F" fillOpacity="0.12" stroke="#FF557F" strokeWidth="1.5" />
          <circle cx="160" cy="80" r="6" fill="#F5F1F7" />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-label={`${title} geometric illustration`}
      className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#1A0D19] via-[#09070D] to-[#140E24]"
    >
      <svg viewBox="0 0 320 160" className="h-full w-full opacity-90" fill="none">
        <rect x="44" y="28" width="232" height="104" rx="12" fill="#100C16" stroke="#C44D9E" strokeOpacity="0.5" strokeWidth="1.5" />
        <line x1="44" y1="52" x2="276" y2="52" stroke="#ffffff" strokeOpacity="0.08" />
        <circle cx="62" cy="40" r="3" fill="#FF557F" />
        <circle cx="74" cy="40" r="3" fill="#C44D9E" />
        <circle cx="86" cy="40" r="3" fill="#9272FF" />
        <rect x="64" y="68" width="88" height="44" rx="6" fill="#FF557F" fillOpacity="0.12" stroke="#FF557F" strokeOpacity="0.4" />
        <line x1="168" y1="74" x2="252" y2="74" stroke="#F5F1F7" strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="168" y1="90" x2="234" y2="90" stroke="#A69EAC" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
        <line x1="168" y1="104" x2="214" y2="104" stroke="#9272FF" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function ProjectsSection() {
  const { reducedMotion } = useDeviceCapabilities();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [githubFeed, setGithubFeed] = useState<GitHubFeedResponse | null>(null);
  const [loadingGithub, setLoadingGithub] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/github')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GitHubFeedResponse | null) => {
        if (!cancelled) setGithubFeed(data);
      })
      .catch(() => {
        if (!cancelled) {
          setGithubFeed({
            username: portfolioConfig.social.githubHandle,
            profileUrl: portfolioConfig.social.githubUrl,
            available: false,
            repos: [],
            message: 'First public repositories coming soon.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingGithub(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    if (selectedProject) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="projects" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="04"
          eyebrow="Projects & GitHub"
          title={portfolioConfig.projects.heading}
          description={portfolioConfig.projects.subheading}
        />

        {/* Cached Live GitHub Activity Card */}
        <div className="mt-10 rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)]">
                <Github className="h-5 w-5 text-[#9272FF]" />
              </div>
              <div>
                <p className="font-mono text-xs text-[var(--vn-accent-violet)]">
                  Live GitHub Feed · @{portfolioConfig.social.githubHandle}
                </p>
                <h3 className="font-display text-lg font-bold text-[var(--vn-ink)]">
                  Public Repositories
                </h3>
              </div>
            </div>

            <a
              href={portfolioConfig.social.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-4 py-2 text-xs font-semibold text-[var(--vn-ink)] hover:border-[#9272FF]/60 whitespace-nowrap shrink-0"
            >
              <span>View GitHub Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9272FF]" />
            </a>
          </div>

          <div className="mt-4 border-t border-[var(--vn-border)] pt-4">
            {loadingGithub ? (
              <p className="text-sm text-[var(--vn-muted)]">Checking public GitHub repositories...</p>
            ) : githubFeed && githubFeed.repos.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {githubFeed.repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col justify-between rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4 transition-colors hover:border-[#FF557F]/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[var(--vn-ink)] truncate">
                          <FolderGit2 className="h-4 w-4 shrink-0 text-[#FF557F]" />
                          <span className="truncate">{repo.name}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[var(--vn-muted)] shrink-0">
                          <Star className="h-3 w-3 text-[#FF557F]" />
                          {repo.stars}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-[var(--vn-muted)]">
                        {repo.description || 'Public repository on GitHub.'}
                      </p>
                    </div>
                    <p className="mt-3 font-mono text-[11px] text-[var(--vn-accent-violet)]">
                      {repo.language || 'Code'}
                    </p>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--vn-muted)]">
                {githubFeed?.message ||
                  'No public repositories published yet—first Python and Java starter repositories coming soon.'}
              </p>
            )}
          </div>
        </div>

        {/* Starter Blueprint Cards with Inspect/Flip */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {portfolioConfig.projects.items.map((project, idx) => {
            const flipped = Boolean(flippedIds[project.id]);
            return (
              <motion.div
                key={project.id}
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
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-5 transition-colors duration-200 hover:border-[#9272FF]/50">
                    <div>
                      {!flipped ? (
                        <>
                          <ProjectVisual theme={project.visualTheme} title={project.title} />
                          <div className="mt-5">
                            <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                              {project.stageLabel}
                            </p>
                            <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--vn-ink)]">
                              {project.title}
                            </h3>
                            <p className="mt-2.5 text-sm leading-relaxed text-[var(--vn-muted)]">
                              {project.summary}
                            </p>
                          </div>
                        </>
                      ) : (
                        <div className="flex min-h-[250px] flex-col justify-between rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
                          <div>
                            <p className="font-mono text-xs font-medium text-[var(--vn-accent-violet)]">
                              Blueprint Scope · {project.title}
                            </p>
                            <ul className="mt-3 space-y-2.5">
                              {project.plannedScope.map((point) => (
                                <li
                                  key={point}
                                  className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--vn-ink)]"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF557F]" />
                                  <span>{point}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <p className="mt-4 text-[11px] font-mono text-[var(--vn-muted)]">
                            Honest status: Planned starter build
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-6">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[var(--vn-border)] pt-4 text-xs text-[var(--vn-muted)]">
                        {project.technologies.map((tech, tIdx) => (
                          <span key={tech} className="inline-flex items-center gap-2.5">
                            <span>{tech}</span>
                            {tIdx < project.technologies.length - 1 && (
                              <span aria-hidden="true" className="opacity-35">
                                ·
                              </span>
                            )}
                          </span>
                        ))}
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => toggleFlip(project.id)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#FF557F]/45 bg-[#FF557F]/12 px-3 py-2 text-xs font-semibold text-[var(--vn-ink)] transition-colors duration-150 hover:bg-[#FF557F] hover:text-[#09070D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          <span>{flipped ? 'Show Preview' : 'Inspect Scope'}</span>
                        </button>

                        {project.githubUrl ? (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3 py-2 text-xs font-semibold text-[var(--vn-ink)] transition-colors duration-150 hover:border-[#9272FF]/60 whitespace-nowrap shrink-0"
                          >
                            <Github className="h-3.5 w-3.5" />
                            <span>GitHub</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3 py-2 text-xs font-medium text-[var(--vn-muted)] transition-colors duration-150 hover:text-[var(--vn-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#9272FF]" />
                            <span>Details</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </TiltSurface>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Project Blueprint Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 sm:p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
                  {selectedProject.stageLabel}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-1 font-display text-2xl font-bold text-[var(--vn-ink)]"
                >
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                aria-label="Close project details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--vn-muted)]">
              {selectedProject.summary}
            </p>

            <div className="mt-5 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--vn-ink)]">
                <Code2 className="h-4 w-4 text-[#9272FF]" />
                <span>Planned Learning Scope</span>
              </div>
              <ul className="mt-3 space-y-2">
                {selectedProject.plannedScope.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[var(--vn-muted)]">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF557F]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--vn-border)] pt-5">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--vn-muted)]">
                <Clock className="h-3.5 w-3.5 text-[#FF557F]" />
                <span>
                  Live demo &amp; repository: <strong className="text-[var(--vn-ink)]">Coming Soon</strong>
                </span>
              </span>
              <a
                href={portfolioConfig.social.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#9272FF]/50 bg-[#9272FF]/15 px-3.5 py-2 text-xs font-semibold text-[var(--vn-ink)] hover:bg-[#9272FF]/25 whitespace-nowrap shrink-0"
              >
                <Github className="h-3.5 w-3.5" />
                <span>Follow My GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
