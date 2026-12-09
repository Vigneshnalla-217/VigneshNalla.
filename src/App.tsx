import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BackToTopButton } from './components/BackToTopButton';
import { CinematicPreloader } from './components/CinematicPreloader';
import { ContactSection } from './components/ContactSection';
import { CustomCursor } from './components/CustomCursor';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { NotFoundView } from './components/NotFoundView';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { SectionErrorBoundary } from './components/SectionErrorBoundary';
import { SkillsSection } from './components/SkillsSection';
import { StorySection } from './components/StorySection';
import { StudyHubSection } from './components/StudyHubSection';
import { useDeviceCapabilities } from './hooks/useDeviceCapabilities';
import { safeMatchMedia, safeStorageGet, safeStorageSet } from './utils/safeBrowser';

const OwnerAnalyticsModal = lazy(() =>
  import('./components/OwnerAnalyticsModal').then((mod) => ({ default: mod.OwnerAnalyticsModal }))
);

const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((mod) => ({ default: mod.CommandPalette }))
);

const AskVigneshWidget = lazy(() =>
  import('./components/AskVigneshWidget').then((mod) => ({ default: mod.AskVigneshWidget }))
);

const MiddleShowcase3D = lazy(() =>
  import('./components/MiddleShowcase3D').then((mod) => ({ default: mod.MiddleShowcase3D }))
);

export default function App() {
  const { reducedMotion } = useDeviceCapabilities();

  const [isNotFoundRoute, setIsNotFoundRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname;
    return p !== '/' && p !== '/index.html';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = safeStorageGet('local', 'vn_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof document !== 'undefined' && !document.documentElement.classList.contains('dark')) {
      return 'light';
    }
    return 'dark';
  });

  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  const [introActive, setIntroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !safeMatchMedia('(prefers-reduced-motion: reduce)')?.matches;
  });
  const [introDone, setIntroDone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(safeMatchMedia('(prefers-reduced-motion: reduce)')?.matches);
  });

  // Sync theme to <html> class and localStorage safely
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    safeStorageSet('local', 'vn_theme', theme);
  }, [theme]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Privacy-conscious pageview tracking (respects Do Not Track)
  useEffect(() => {
    if (typeof window === 'undefined' || isNotFoundRoute) return;
    if (navigator.doNotTrack === '1') return;

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || params.get('ref') || '';
    const width = window.innerWidth;
    const deviceHint = width < 768 ? 'Mobile' : width < 1024 ? 'Tablet' : 'Desktop';

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        referrer: document.referrer || '',
        utmSource,
        deviceHint,
      }),
      keepalive: true,
    }).catch(() => {
      // Silently ignore analytics failures
    });
  }, [isNotFoundRoute]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => {
      if (window.location.hash === '#owner-analytics') {
        setAnalyticsOpen(true);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const navigateToSection = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reducedMotion]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleIntroDone = useCallback(() => {
    setIntroActive(false);
    setIntroDone(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    if (safeMatchMedia('(prefers-reduced-motion: reduce)')?.matches) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroDone(false);
    setIntroActive(true);
  }, []);

  const handleAskOpenChange = useCallback((nextOpen: boolean) => {
    setAskOpen(nextOpen);
  }, []);

  const handleJumpToContact = useCallback(() => {
    navigateToSection('contact');
  }, [navigateToSection]);

  const handleOpenAskVignesh = useCallback(() => {
    setAskOpen(true);
  }, []);

  if (isNotFoundRoute) {
    return (
      <NotFoundView
        onBackHome={() => {
          window.history.replaceState(null, '', '/');
          setIsNotFoundRoute(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--vn-canvas)] text-[var(--vn-ink)]">
      <ScrollProgressBar />
      <CinematicPreloader active={introActive} onDone={handleIntroDone} />
      <CustomCursor />
      <Navbar />

      <main>
        <SectionErrorBoundary>
          <HeroSection theme={theme} sceneEnabled={introDone} />
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <StorySection />
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <SkillsSection />
        </SectionErrorBoundary>

        <SectionErrorBoundary silentFallback={null}>
          <Suspense fallback={null}>
            <MiddleShowcase3D />
          </Suspense>
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <StudyHubSection onOpenAskVignesh={handleOpenAskVignesh} />
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <GallerySection />
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <ContactSection />
        </SectionErrorBoundary>
      </main>

      <Footer onOpenCommandPalette={() => setPaletteOpen(true)} />

      <BackToTopButton />

      <SectionErrorBoundary silentFallback={null}>
        <Suspense fallback={null}>
          <AskVigneshWidget
            open={askOpen}
            onOpenChange={handleAskOpenChange}
            onJumpToContact={handleJumpToContact}
          />
        </Suspense>
      </SectionErrorBoundary>

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigate={navigateToSection}
            onOpenAskVignesh={handleOpenAskVignesh}
            onReplayIntro={handleReplayIntro}
            onOpenAnalytics={() => setAnalyticsOpen(true)}
          />
        </Suspense>
      )}

      {analyticsOpen && (
        <Suspense fallback={null}>
          <OwnerAnalyticsModal open={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
