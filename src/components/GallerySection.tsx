import { useEffect, useState } from 'react';
import { Image as ImageIcon, Maximize2, X } from 'lucide-react';
import aiWorkspaceImg from '../assets/images/gallery_ai_workspace_1795961771212.jpg';
import codingDeskImg from '../assets/images/gallery_coding_desk_1795961769990.jpg';
import mpcStudyImg from '../assets/images/gallery_mpc_study_1795961770355.jpg';
import { portfolioConfig } from '../data/portfolioConfig';
import { SectionHeader } from './SectionHeader';

interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
  caption: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'coding-desk',
    src: codingDeskImg,
    alt: 'Minimalist student developer study desk with Python and Java code open on a laptop',
    title: 'Late-Night Code Practice',
    category: 'Python & Java',
    caption: 'Working through loops, functions, and object-oriented exercises.',
  },
  {
    id: 'mpc-notebook',
    src: mpcStudyImg,
    alt: 'Handwritten projectile kinematics graphs and trigonometric identities in a study notebook',
    title: 'MPC Kinematics & Math Notes',
    category: 'Mathematics & Physics',
    caption: 'Connecting trigonometry and projectile equations directly to code.',
  },
  {
    id: 'ai-optics',
    src: aiWorkspaceImg,
    alt: 'Minimalist glass prisms refracting light beams on a dark matte surface',
    title: 'Systems & AI Exploration',
    category: 'AI Foundations',
    caption: 'Studying how structured math reasoning powers modern language models.',
  },
  {
    id: 'portrait-card',
    src: portfolioConfig.personal.profilePhoto.webp800,
    alt: portfolioConfig.personal.profilePhoto.alt,
    title: 'Vignesh Nalla',
    category: 'MPC · 2nd Year',
    caption: 'Student and aspiring software engineer based on vigneshnalla.vercel.app.',
  },
];

export function GallerySection() {
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  return (
    <section id="gallery" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="04"
          eyebrow="Gallery"
          title="Workspace & Study Visuals"
          description="Snapshots from my coding practice, MPC study notes, and creative workspace."
        />

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2">
          {GALLERY_ITEMS.map((item) => {
            const isBroken = Boolean(brokenIds[item.id]);
            return (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] transition-colors hover:border-[#FF557F]/45"
              >
                <button
                  type="button"
                  onClick={() => setSelected(item)}
                  aria-label={`Open full preview of ${item.title}`}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-[var(--vn-canvas)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                >
                  {!isBroken ? (
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenIds((prev) => ({ ...prev, [item.id]: true }))}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--vn-surface)] p-6 text-center">
                      <ImageIcon className="h-8 w-8 text-[var(--vn-muted)]" />
                      <span className="font-display text-lg font-semibold text-[var(--vn-ink)]">
                        {item.title}
                      </span>
                    </div>
                  )}
                  <span className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#09070D]/75 text-[#F5F1F7] opacity-85 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-4 w-4" />
                  </span>
                </button>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-sm text-[var(--vn-muted)]">
                    <span className="font-medium text-[var(--vn-accent-crimson)]">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{portfolioConfig.personal.displayName}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--vn-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed text-[var(--vn-muted)]">
                    {item.caption}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--vn-border)] px-5 py-4">
              <div>
                <p className="text-sm font-medium text-[var(--vn-accent-crimson)]">
                  {selected.category}
                </p>
                <h3 className="font-display text-xl font-bold text-[var(--vn-ink)]">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close gallery preview"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F] hover:text-[var(--vn-ink)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[var(--vn-canvas)] p-4">
              <img
                src={selected.src}
                alt={selected.alt}
                referrerPolicy="no-referrer"
                className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
            <div className="border-t border-[var(--vn-border)] px-5 py-3">
              <p className="text-base text-[var(--vn-muted)]">{selected.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
