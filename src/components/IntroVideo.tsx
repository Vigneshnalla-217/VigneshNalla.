import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

export function IntroVideo() {
  const { reducedMotion } = useDeviceCapabilities();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  const { webmSrc, mp4Src, posterSrc, label } = portfolioConfig.introVideo;

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    if (reducedMotion) {
      video.pause();
      return () => {
        video.removeEventListener('play', handlePlay);
        video.removeEventListener('pause', handlePause);
      };
    }

    if (typeof IntersectionObserver === 'undefined') {
      return () => {
        video.removeEventListener('play', handlePlay);
        video.removeEventListener('pause', handlePause);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          video.play().catch(() => {
            // Browser may block autoplay in restricted modes; user can tap Play.
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(container);

    return () => {
      observer.disconnect();
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [reducedMotion]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video.play().catch(() => {});
    }
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative mx-auto w-full max-w-[960px] aspect-video overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[#09070D] shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
    >
      <video
        ref={videoRef}
        className="block h-full w-full object-cover"
        poster={posterSrc}
        muted={isMuted}
        loop
        playsInline
        preload="metadata"
        autoPlay={!reducedMotion}
        aria-label={label}
      >
        <source src={webmSrc} type="video/webm" />
        <source src={mp4Src} type="video/mp4" />
      </video>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#09070D]/70 to-transparent"
      />

      <div className="absolute right-3 bottom-3 flex items-center gap-2 sm:right-4 sm:bottom-4">
        {reducedMotion && (
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={isPlaying ? 'Pause intro video' : 'Play intro video'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-[#09070D]/80 text-[#F5F1F7] backdrop-blur-sm transition-colors hover:border-[#FF557F]/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
          aria-pressed={!isMuted}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-[#09070D]/80 px-3.5 text-xs font-medium text-[#F5F1F7] backdrop-blur-sm transition-colors hover:border-[#FF557F]/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-4 w-4 text-[#FF557F]" />
              <span>Unmute</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[#9272FF]" />
              <span>Mute</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
