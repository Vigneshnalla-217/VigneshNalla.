import { useCallback, useEffect, useRef, useState } from 'react';
import { safeStorageGet, safeStorageSet } from '../utils/safeBrowser';
import { normalizeTextForSpeech, splitIntoSpeechChunks } from '../utils/speechText';

export const SPEECH_RATES = [0.85, 1, 1.25, 1.5] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

interface SpeechPrefs {
  autoRead: boolean;
  rate: SpeechRate;
  voiceURI: string;
}

const SPEECH_PREFS_KEY = 'vn_ask_speech_prefs_v1';

const DEFAULT_PREFS: SpeechPrefs = {
  autoRead: false,
  rate: 1,
  voiceURI: '',
};

function loadSpeechPrefs(): SpeechPrefs {
  const raw = safeStorageGet('local', SPEECH_PREFS_KEY);
  if (!raw) return DEFAULT_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<SpeechPrefs> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFS;
    const rate = SPEECH_RATES.includes(parsed.rate as SpeechRate)
      ? (parsed.rate as SpeechRate)
      : 1;
    return {
      autoRead: Boolean(parsed.autoRead),
      rate,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getSpeechSynthesisApi(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return null;
  }
  return window.speechSynthesis;
}

function sortVoices(rawVoices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const seen = new Set<string>();
  const unique: SpeechSynthesisVoice[] = [];
  for (const voice of rawVoices) {
    if (!voice.voiceURI || seen.has(voice.voiceURI)) continue;
    seen.add(voice.voiceURI);
    unique.push(voice);
  }

  return unique.sort((a, b) => {
    const aEn = a.lang.toLowerCase().startsWith('en') ? 0 : 1;
    const bEn = b.lang.toLowerCase().startsWith('en') ? 0 : 1;
    if (aEn !== bEn) return aEn - bEn;
    if (a.localService !== b.localService) return a.localService ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function useSpeechSynthesis() {
  const [isSupported] = useState<boolean>(() => getSpeechSynthesisApi() !== null);
  const [prefs, setPrefs] = useState<SpeechPrefs>(() => loadSpeechPrefs());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => {
    const synth = getSpeechSynthesisApi();
    return synth ? sortVoices(synth.getVoices()) : [];
  });
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const runIdRef = useRef(0);
  const activePayloadRef = useRef<{ messageId: string; rawText: string } | null>(null);
  const prefsRef = useRef(prefs);
  const voicesRef = useRef(voices);

  prefsRef.current = prefs;
  voicesRef.current = voices;

  // Persist user preferences safely
  useEffect(() => {
    safeStorageSet('local', SPEECH_PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Discover available browser voices and react to async voiceschanged events
  useEffect(() => {
    const synth = getSpeechSynthesisApi();
    if (!synth) return;

    const syncVoices = () => {
      const next = sortVoices(synth.getVoices());
      setVoices(next);
    };

    syncVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', syncVoices);
      return () => synth.removeEventListener('voiceschanged', syncVoices);
    }

    synth.onvoiceschanged = syncVoices;
    return () => {
      if (synth.onvoiceschanged === syncVoices) {
        synth.onvoiceschanged = null;
      }
    };
  }, []);

  const stop = useCallback(() => {
    runIdRef.current += 1;
    activePayloadRef.current = null;
    setSpeakingMessageId(null);

    const synth = getSpeechSynthesisApi();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // Ignore browser speech cancel errors
      }
    }
  }, []);

  // Cancel speech cleanly on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      activePayloadRef.current = null;
      const synth = getSpeechSynthesisApi();
      if (synth) {
        try {
          synth.cancel();
        } catch {
          // Ignore unmount cancel error
        }
      }
    };
  }, []);

  const speakWithPrefs = useCallback(
    (messageId: string, rawText: string, overridePrefs?: SpeechPrefs) => {
      const synth = getSpeechSynthesisApi();
      if (!synth) {
        setSpeechError('Text-to-speech is not supported in this browser.');
        return;
      }

      const normalized = normalizeTextForSpeech(rawText);
      const chunks = splitIntoSpeechChunks(normalized);
      if (chunks.length === 0) {
        stop();
        return;
      }

      const activePrefs = overridePrefs ?? prefsRef.current;
      const selectedVoice = activePrefs.voiceURI
        ? voicesRef.current.find((v) => v.voiceURI === activePrefs.voiceURI) ?? null
        : voicesRef.current.find((v) => v.default && v.lang.toLowerCase().startsWith('en')) ??
          voicesRef.current.find((v) => v.lang.toLowerCase().startsWith('en')) ??
          null;

      const currentRunId = ++runIdRef.current;
      activePayloadRef.current = { messageId, rawText };
      setSpeechError(null);
      setSpeakingMessageId(messageId);

      try {
        synth.cancel();
      } catch {
        // Ignore cancel errors prior to new speech
      }

      const speakChunk = (index: number) => {
        if (runIdRef.current !== currentRunId) return;
        if (index >= chunks.length) {
          activePayloadRef.current = null;
          setSpeakingMessageId(null);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.rate = activePrefs.rate;
        if (selectedVoice) {
          utterance.voice = selectedVoice;
          utterance.lang = selectedVoice.lang;
        } else {
          utterance.lang = 'en-US';
        }

        utterance.onend = () => {
          if (runIdRef.current !== currentRunId) return;
          speakChunk(index + 1);
        };

        utterance.onerror = (event) => {
          if (runIdRef.current !== currentRunId) return;
          const errCode = event.error || '';
          // Interrupted / canceled errors happen normally when switching or stopping
          if (errCode !== 'interrupted' && errCode !== 'canceled') {
            setSpeechError(
              errCode === 'not-allowed'
                ? 'Browser blocked automatic audio. Click Listen to play.'
                : 'Unable to play audio in this browser right now.'
            );
          }
          activePayloadRef.current = null;
          setSpeakingMessageId(null);
        };

        try {
          synth.speak(utterance);
        } catch {
          if (runIdRef.current === currentRunId) {
            setSpeechError('Unable to start speech playback.');
            activePayloadRef.current = null;
            setSpeakingMessageId(null);
          }
        }
      };

      speakChunk(0);
    },
    [stop]
  );

  const speak = useCallback(
    (messageId: string, rawText: string) => {
      speakWithPrefs(messageId, rawText);
    },
    [speakWithPrefs]
  );

  const toggleMessageSpeech = useCallback(
    (messageId: string, rawText: string) => {
      if (speakingMessageId === messageId) {
        stop();
        return;
      }
      speak(messageId, rawText);
    },
    [speakingMessageId, speak, stop]
  );

  const setAutoRead = useCallback(
    (next: boolean) => {
      setSpeechError(null);
      setPrefs((prev) => ({ ...prev, autoRead: next }));
      if (!next && speakingMessageId) {
        stop();
      }
    },
    [speakingMessageId, stop]
  );

  const toggleAutoRead = useCallback(() => {
    setAutoRead(!prefsRef.current.autoRead);
  }, [setAutoRead]);

  const setRate = useCallback(
    (rate: SpeechRate) => {
      const nextPrefs: SpeechPrefs = { ...prefsRef.current, rate };
      setPrefs(nextPrefs);
      if (activePayloadRef.current) {
        const { messageId, rawText } = activePayloadRef.current;
        speakWithPrefs(messageId, rawText, nextPrefs);
      }
    },
    [speakWithPrefs]
  );

  const setVoiceURI = useCallback(
    (voiceURI: string) => {
      const nextPrefs: SpeechPrefs = { ...prefsRef.current, voiceURI };
      setPrefs(nextPrefs);
      if (activePayloadRef.current) {
        const { messageId, rawText } = activePayloadRef.current;
        speakWithPrefs(messageId, rawText, nextPrefs);
      }
    },
    [speakWithPrefs]
  );

  const clearSpeechError = useCallback(() => {
    setSpeechError(null);
  }, []);

  return {
    isSupported,
    voices,
    autoRead: prefs.autoRead,
    rate: prefs.rate,
    voiceURI: prefs.voiceURI,
    speakingMessageId,
    speechError,
    speak,
    stop,
    toggleMessageSpeech,
    toggleAutoRead,
    setRate,
    setVoiceURI,
    clearSpeechError,
  };
}
