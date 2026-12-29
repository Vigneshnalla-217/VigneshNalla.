import { useEffect, useState } from 'react';

interface UseTypewriterOptions {
  phrases: readonly string[];
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  pauseMs?: number;
  disabled?: boolean;
}

export function useTypewriter({
  phrases,
  typingSpeedMs = 58,
  deletingSpeedMs = 32,
  pauseMs = 1900,
  disabled = false,
}: UseTypewriterOptions): string {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(() => (disabled ? phrases[0]?.length ?? 0 : 0));
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (disabled || phrases.length === 0) return;

    const current = phrases[phraseIndex % phrases.length] ?? '';
    let delay = typingSpeedMs;

    if (!isDeleting && charIndex < current.length) {
      delay = typingSpeedMs;
    } else if (!isDeleting && charIndex >= current.length) {
      delay = pauseMs;
    } else if (isDeleting && charIndex > 0) {
      delay = deletingSpeedMs;
    } else {
      delay = 360;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charIndex < current.length) {
        setCharIndex((c) => c + 1);
      } else if (!isDeleting && charIndex >= current.length) {
        setIsDeleting(true);
      } else if (isDeleting && charIndex > 0) {
        setCharIndex((c) => c - 1);
      } else {
        setIsDeleting(false);
        setPhraseIndex((p) => (p + 1) % phrases.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charIndex, deletingSpeedMs, disabled, isDeleting, pauseMs, phraseIndex, phrases, typingSpeedMs]);

  if (phrases.length === 0) return '';
  if (disabled) return phrases[0];
  return (phrases[phraseIndex % phrases.length] ?? '').slice(0, charIndex);
}
