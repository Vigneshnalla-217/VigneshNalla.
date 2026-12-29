import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Image as ImageIcon, Maximize2, X } from 'lucide-react';
import aiWorkspaceImg from '../assets/images/gallery_ai_workspace_1795961771212.jpg';
import codingDeskImg from '../assets/images/gallery_coding_desk_1795961769990.jpg';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { SectionHeader } from './SectionHeader';

interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
  caption: string;
  width: number;
  height: number;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'studio-optics',
    src: aiWorkspaceImg,
    alt: 'Minimalist glass prisms refracting light beams on a dark matte surface',
    title: 'Clarity & Direction',
    category: 'Visual Study',
    caption: 'Precision, focus, and light framing the studio aesthetic.',
    width: 1200,
    height: 900,
  },
  {
    id: 'workspace-desk',
    src: codingDeskImg,
    alt: 'Dark minimal studio desk setup with warm ambient lighting',
    title: 'The Workspace',
    category: 'Environment',
    caption: 'Where ideas are shaped, reviewed, and refined.',
    width: 1200,
    height: 900,
  },
  {
    id: 'founder-portrait',
    src: portfolioConfig.personal.profilePhoto.webp800,
    alt: portfolioConfig.personal.profilePhoto.alt,
    title: portfolioConfig.personal.displayName,
    category: 'Portrait',
    caption: `${portfolioConfig.personal.title} · ${portfolioConfig.brand.domain}`,
    width: portfolioConfig.personal.profilePhoto.width,
    height: portfolioConfig.personal.profilePhoto.height,
  },
];

export function GallerySection() {
  const { reducedMotion } = useDeviceCapabilities();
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
    <section id="gallery" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 2xl:max-w-7xl">
        <SectionHeader
          index="02"
          eyebrow="Gallery"
          title={portfolioConfig.gallery.heading}
          description={portfolioConfig.gallery.subline}
        />

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 sm:mt-14">
          {GALLERY_ITEMS.map((item, idx) => {
            const isBroken = Boolean(brokenIds[item.id]);
            return (
              <motion.article
                key={item.id}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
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
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenIds((prev) => ({ ...prev, [item.id]: true }))}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--vn-surface)] p-6 text-center">
                      <ImageIcon className="h-8 w-8 text-[var(--vn-muted)]" />
                      <span className="font-display text-lg font-semibold text-[var(--vn-ink)]">
                        {item.title}
                      </span>
                    </div>
                  )}
                  <span className="absolute right-3 bottom-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#09070D]/75 text-[#F5F1F7] opacity-90 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-4 w-4" />
                  </span>
                </button>

                <div className="p-5 sm:p-6">
                  <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--vn-accent-crimson)]">
                    {item.category}
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--vn-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-base leading-relaxed text-[var(--vn-muted)]">
                    {item.caption}
                  </p>
                </div>
              </motion.article>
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
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F] hover:text-[var(--vn-ink)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[var(--vn-canvas)] p-4">
              <img
                src={selected.src}
                alt={selected.alt}
                width={selected.width}
                height={selected.height}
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
