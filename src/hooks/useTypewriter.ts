import { useEffect, useState } from 'react';

interface UseTypewriterOptions {
  phrases: readonly string[];
  disabled?: boolean;
  typeSpeedMs?: number;
  deleteSpeedMs?: number;
  pauseMs?: number;
}

export function useTypewriter({
  phrases,
  disabled = false,
  typeSpeedMs = 58,
  deleteSpeedMs = 32,
  pauseMs = 1700,
}: UseTypewriterOptions): string {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(phrases[0]?.length ?? 0);
  const [phase, setPhase] = useState<'pausing' | 'deleting' | 'typing'>('pausing');

  useEffect(() => {
    if (disabled || phrases.length === 0) return;

    const currentPhrase = phrases[phraseIndex % phrases.length] ?? '';
    let delay = typeSpeedMs;

    if (phase === 'pausing') {
      delay = pauseMs;
    } else if (phase === 'deleting') {
      delay = deleteSpeedMs;
    }

    const timerId = window.setTimeout(() => {
      if (phase === 'pausing') {
        setPhase('deleting');
        return;
      }

      if (phase === 'deleting') {
        if (charCount > 0) {
          setCharCount((c) => c - 1);
        } else {
          setPhraseIndex((idx) => (idx + 1) % phrases.length);
          setPhase('typing');
        }
        return;
      }

      // typing
      if (charCount < currentPhrase.length) {
        setCharCount((c) => c + 1);
      } else {
        setPhase('pausing');
      }
    }, delay);

    return () => window.clearTimeout(timerId);
  }, [charCount, deleteSpeedMs, disabled, pauseMs, phase, phraseIndex, phrases, typeSpeedMs]);

  if (disabled || phrases.length === 0) {
    return phrases[0] ?? '';
  }

  const active = phrases[phraseIndex % phrases.length] ?? '';
  return active.slice(0, charCount);
}
