import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  Command,
  Copy,
  Github,
  Instagram,
  Moon,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (id: string) => void;
  onOpenAskVignesh: () => void;
  onReplayIntro: () => void;
  onOpenAnalytics: () => void;
}

interface PaletteAction {
  id: string;
  group: 'Sections' | 'Actions' | 'Links';
  label: string;
  hint: string;
  perform: () => void;
  icon: typeof ArrowRight;
}

export function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenAskVignesh,
  onReplayIntro,
  onOpenAnalytics,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  const actions = useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = portfolioConfig.navigation.map((nav) => ({
      id: `nav-${nav.id}`,
      group: 'Sections',
      label: `Go to ${nav.label}`,
      hint: `#${nav.id}`,
      icon: ArrowRight,
      perform: () => {
        onNavigate(nav.id);
        onClose();
      },
    }));

    return [
      ...navActions,
      {
        id: 'copy-email',
        group: 'Actions',
        label: copiedEmail ? 'Copied Vignesh’s Email' : 'Copy Email Address',
        hint: portfolioConfig.social.email,
        icon: copiedEmail ? Check : Copy,
        perform: async () => {
          try {
            await navigator.clipboard.writeText(portfolioConfig.social.email);
            setCopiedEmail(true);
            window.setTimeout(() => setCopiedEmail(false), 1800);
          } catch {
            onNavigate('contact');
            onClose();
          }
        },
      },
      {
        id: 'toggle-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        hint: 'Theme',
        icon: theme === 'dark' ? Sun : Moon,
        perform: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'ask-vignesh',
        group: 'Actions',
        label: 'Ask Vignesh AI Assistant',
        hint: 'Q&A',
        icon: Bot,
        perform: () => {
          onClose();
          onOpenAskVignesh();
        },
      },
      {
        id: 'replay-intro',
        group: 'Actions',
        label: 'Replay Intro Animation',
        hint: 'Intro',
        icon: RotateCcw,
        perform: () => {
          onClose();
          onReplayIntro();
        },
      },
      {
        id: 'owner-analytics',
        group: 'Actions',
        label: 'Owner Analytics',
        hint: '#owner-analytics',
        icon: BarChart3,
        perform: () => {
          onClose();
          onOpenAnalytics();
        },
      },
      {
        id: 'open-github',
        group: 'Links',
        label: 'Open GitHub Profile',
        hint: `@${portfolioConfig.social.githubHandle}`,
        icon: Github,
        perform: () => {
          window.open(portfolioConfig.social.githubUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'open-instagram',
        group: 'Links',
        label: 'Open Instagram Profile',
        hint: portfolioConfig.social.instagramHandle,
        icon: Instagram,
        perform: () => {
          window.open(portfolioConfig.social.instagramUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
    ];
  }, [copiedEmail, onClose, onNavigate, onOpenAnalytics, onOpenAskVignesh, onReplayIntro, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((idx) => (filtered.length > 0 ? (idx + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((idx) =>
          filtered.length > 0 ? (idx - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].perform();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtered, onClose, open, selectedIndex]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--vn-border)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#FF557F]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to section, copy email, toggle theme..."
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-[var(--vn-ink)] placeholder:text-[var(--vn-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--vn-muted)]">
              No matching commands.
            </p>
          ) : (
            <ul role="listbox" aria-label="Commands">
              {filtered.map((action, idx) => {
                const Icon = action.icon;
                const isSelected = idx === selectedIndex;
                return (
                  <li key={action.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={action.perform}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                        isSelected
                          ? 'bg-[#FF557F]/12 text-[var(--vn-ink)]'
                          : 'text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[#FF557F]' : 'text-[#9272FF]'
                          }`}
                        />
                        <span className="truncate font-medium">{action.label}</span>
                      </span>
                      <span className="font-mono text-xs text-[var(--vn-muted)] shrink-0">
                        {action.hint}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--vn-border)] px-4 py-2.5 text-[11px] text-[var(--vn-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3" />
            <span>Up/Down to navigate · Enter to run</span>
          </span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
