import { lazy, Suspense, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AIToolsSection } from './components/AIToolsSection';
import { BackToTopButton } from './components/BackToTopButton';
import { CinematicPreloader } from './components/CinematicPreloader';
import { ContactSection } from './components/ContactSection';
import { CustomCursor } from './components/CustomCursor';
import { EducationSection } from './components/EducationSection';
import { Footer } from './components/Footer';
import { GoalsSection } from './components/GoalsSection';
import { HeroSection } from './components/HeroSection';
import { JourneySection } from './components/JourneySection';
import { Navbar } from './components/Navbar';
import { ProjectsSection } from './components/ProjectsSection';
import { SkillsSection } from './components/SkillsSection';

const OwnerAnalyticsModal = lazy(() =>
  import('./components/OwnerAnalyticsModal').then((mod) => ({ default: mod.OwnerAnalyticsModal }))
);

export default function App() {
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [introActive, setIntroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return sessionStorage.getItem('vn_intro_seen') !== '1';
    } catch {
      return true;
    }
  });

  const handleReplayIntro = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroActive(true);
  };

  // Privacy-conscious pageview tracking (respects Do Not Track, sends only coarse source/device info)
  useEffect(() => {
    if (typeof window === 'undefined') return;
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
      // Silently ignore analytics errors so user experience is never interrupted
    });
  }, []);

  // Allow opening Owner Analytics directly via #owner-analytics URL hash
  useEffect(() => {
    if (window.location.hash === '#owner-analytics') {
      setAnalyticsOpen(true);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#09070D] text-[#F5F1F7]">
      <CinematicPreloader active={introActive} onComplete={() => setIntroActive(false)} />
      <CustomCursor />
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <JourneySection />
        <SkillsSection />
        <AIToolsSection />
        <ProjectsSection />
        <EducationSection />
        <GoalsSection />
        <ContactSection />
      </main>
      <Footer
        onOpenAnalytics={() => setAnalyticsOpen(true)}
        onReplayIntro={handleReplayIntro}
      />
      <BackToTopButton />
      <Suspense fallback={null}>
        <OwnerAnalyticsModal open={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />
      </Suspense>
    </div>
  );
}
