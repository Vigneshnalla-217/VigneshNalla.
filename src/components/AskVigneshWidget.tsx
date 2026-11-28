import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ExternalLink,
  Mail,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { SPEECH_RATES, useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { safeStorageGet, safeStorageSet } from '../utils/safeBrowser';
import { MarkdownMathRenderer } from './MarkdownMathRenderer';

interface AskVigneshWidgetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJumpToContact: () => void;
}

interface SourceLink {
  title: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: SourceLink[];
  error?: string;
  canRetry?: boolean;
  retryPrompt?: string;
}

const HISTORY_STORAGE_KEY = 'vn_ask_history_v1';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm **Ask Vignesh**. Ask me any question about **Maths, Physics, Chemistry, coding, or study topics**, or ask anything about **Vignesh Nalla's portfolio**.",
};

const STARTER_QUESTIONS = [
  'Who is Vignesh?',
  "Explain Newton's laws simply",
  'Help me learn Python',
];

function loadSavedHistory(): ChatMessage[] {
  const raw = safeStorageGet('local', HISTORY_STORAGE_KEY);
  if (!raw) return [WELCOME_MESSAGE];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [WELCOME_MESSAGE];
    const valid = parsed
      .filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
          typeof (m as ChatMessage).text === 'string' &&
          (m as ChatMessage).text.trim().length > 0 &&
          !(m as ChatMessage).error
      )
      .slice(-12);
    return valid.length > 0 ? valid : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

export function AskVigneshWidget({
  open,
  onOpenChange,
  onJumpToContact,
}: AskVigneshWidgetProps) {
  const { reducedMotion } = useDeviceCapabilities();
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSavedHistory());
  const [question, setQuestion] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isTypingWaiting, setIsTypingWaiting] = useState(false);
  const [speechSettingsOpen, setSpeechSettingsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [anyProviderConfigured, setAnyProviderConfigured] = useState<boolean | null>(null);

  const {
    isSupported: speechSupported,
    voices: speechVoices,
    autoRead,
    rate: speechRate,
    voiceURI: selectedVoiceURI,
    speakingMessageId,
    speechError,
    speak: speakMessage,
    stop: stopSpeech,
    toggleMessageSpeech,
    toggleAutoRead,
    setRate: setSpeechRate,
    setVoiceURI: setSelectedVoiceURI,
    clearSpeechError,
  } = useSpeechSynthesis();

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingAutoReadIdRef = useRef<string | null>(null);

  // Sync browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist last ~10 messages safely in localStorage inside try/catch (via safeStorageSet)
  useEffect(() => {
    const clean = messages
      .filter((m) => m.id !== 'welcome' && !m.error && m.text.trim().length > 0)
      .slice(-10);
    if (clean.length === 0) {
      safeStorageSet('local', HISTORY_STORAGE_KEY, '');
    } else {
      safeStorageSet('local', HISTORY_STORAGE_KEY, JSON.stringify(clean));
    }
  }, [messages]);

  // Check /api/ask-status when panel opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/ask-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { anyConfigured?: boolean } | null) => {
        if (!cancelled && data && typeof data.anyConfigured === 'boolean') {
          setAnyProviderConfigured(data.anyConfigured);
        }
      })
      .catch(() => {
        // Ignore status probe error cleanly
      });

    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onOpenChange, open]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages, open, reducedMotion]);

  // Abort active stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Stop speech cleanly when widget closes
  useEffect(() => {
    if (!open) {
      stopSpeech();
      clearSpeechError();
    }
  }, [clearSpeechError, open, stopSpeech]);

  // Trigger Auto-Read once a freshly streamed response completes cleanly
  useEffect(() => {
    if (isStreaming || !open) return;
    const pendingId = pendingAutoReadIdRef.current;
    if (!pendingId) return;
    pendingAutoReadIdRef.current = null;

    if (!autoRead || !speechSupported) return;
    const target = messages.find((m) => m.id === pendingId);
    if (
      target &&
      target.role === 'assistant' &&
      !target.error &&
      target.text.trim().length > 0 &&
      target.text !== '_(Response stopped)_'
    ) {
      speakMessage(target.id, target.text);
    }
  }, [autoRead, isStreaming, messages, open, speakMessage, speechSupported]);

  const handleStop = useCallback(() => {
    pendingAutoReadIdRef.current = null;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setStreamingMessageId(null);
    setIsTypingWaiting(false);
  }, []);

  const handleClearChat = () => {
    stopSpeech();
    clearSpeechError();
    handleStop();
    setMessages([WELCOME_MESSAGE]);
    safeStorageSet('local', HISTORY_STORAGE_KEY, '');
    inputRef.current?.focus();
  };

  const sendQuestion = async (rawPrompt: string, isRetry = false) => {
    const trimmed = rawPrompt.trim().slice(0, 1000);
    if (!trimmed || isStreaming) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-offline-${Date.now()}`,
          role: 'assistant',
          text: '',
          error: 'You appear to be offline. Reconnect to the internet and try again.',
          canRetry: true,
          retryPrompt: trimmed,
        },
      ]);
      return;
    }

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    // Build follow-up context from last 10 valid turns before adding current prompt
    const historyTurns = messages
      .filter((m) => m.id !== 'welcome' && !m.error && m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.text.slice(0, 1000),
      }));

    setMessages((prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.error) : prev;
      const next = isRetry
        ? cleaned
        : [...cleaned, { id: userMsgId, role: 'user' as const, text: trimmed }];
      return [...next, { id: assistantMsgId, role: 'assistant' as const, text: '' }];
    });

    if (!isRetry) setQuestion('');
    stopSpeech();
    clearSpeechError();
    pendingAutoReadIdRef.current = assistantMsgId;
    setStreamingMessageId(assistantMsgId);
    setIsStreaming(true);
    setIsTypingWaiting(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify({
          messages: [...historyTurns, { role: 'user' as const, content: trimmed }],
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('application/json')) {
        const jsonPayload = (await response.json().catch(() => null)) as {
          reply?: string;
          sources?: SourceLink[];
          error?: string;
        } | null;

        setIsTypingWaiting(false);
        if (jsonPayload && typeof jsonPayload.reply === 'string' && jsonPayload.reply.trim()) {
          const safeSources = Array.isArray(jsonPayload.sources)
            ? jsonPayload.sources.filter((s) => {
                if (!s || typeof s.url !== 'string' || typeof s.title !== 'string') return false;
                try {
                  const u = new URL(s.url);
                  return u.protocol === 'https:' || u.protocol === 'http:';
                } catch {
                  return false;
                }
              })
            : undefined;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, text: jsonPayload.reply!, sources: safeSources }
                : m
            )
          );
          return;
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error:
                    jsonPayload?.error ||
                    "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: trimmed,
                }
              : m
          )
        );
        return;
      }

      if (!response.ok || !contentType.includes('text/event-stream') || !response.body) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
          code?: string;
        } | null;
        const isDailyLimit = errPayload?.code === 'daily_limit';
        const msg =
          errPayload?.error ||
          "I'm busy right now. Please try again in a minute, or email Vignesh.";

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, error: msg, canRetry: !isDailyLimit, retryPrompt: trimmed }
              : m
          )
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentEvent = 'message';
      let receivedAnyText = false;

      const processEvent = (eventType: string, rawData: string) => {
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          return;
        }

        if (eventType === 'token' && typeof parsed.text === 'string') {
          receivedAnyText = true;
          setIsTypingWaiting(false);
          const tokenText = parsed.text;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, text: m.text + tokenText } : m
            )
          );
        } else if (eventType === 'sources' && Array.isArray(parsed.sources)) {
          const safeSources = (parsed.sources as SourceLink[]).filter((s) => {
            if (!s || typeof s.url !== 'string' || typeof s.title !== 'string') return false;
            try {
              const u = new URL(s.url);
              return u.protocol === 'https:' || u.protocol === 'http:';
            } catch {
              return false;
            }
          });
          if (safeSources.length > 0) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, sources: safeSources } : m
              )
            );
          }
        } else if (eventType === 'error') {
          const errMsg =
            typeof parsed.error === 'string'
              ? parsed.error
              : "I'm busy right now. Please try again in a minute, or email Vignesh.";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    error: errMsg,
                    canRetry: true,
                    retryPrompt: trimmed,
                  }
                : m
            )
          );
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.trim().length > 0) {
            const line = buffer.trimEnd();
            if (line.startsWith('data:')) {
              processEvent(currentEvent, line.slice(5).trim());
            }
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (!line) {
            currentEvent = 'message';
            continue;
          }
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            processEvent(currentEvent, line.slice(5).trim());
          }
        }
      }

      if (!receivedAnyText) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && !m.error
              ? {
                  ...m,
                  error: "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: trimmed,
                }
              : m
          )
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User clicked Stop: keep any partial answer received so far, or clean empty bubble
        setMessages((prev) =>
          prev
            .map((m) =>
              m.id === assistantMsgId && !m.text.trim()
                ? { ...m, text: '_(Response stopped)_' }
                : m
            )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error:
                    "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: trimmed,
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setStreamingMessageId(null);
      setIsTypingWaiting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(question);
  };

  return (
    <>
      {/* Bottom-Right Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Ask Vignesh AI Assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex h-12 items-center gap-2.5 rounded-2xl border border-[#FF557F]/50 bg-gradient-to-r from-[#FF557F]/18 to-[#9272FF]/20 px-4 text-xs font-semibold text-[var(--vn-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all hover:border-[#FF557F] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
        >
          <Bot className="h-4 w-4 text-[#FF557F]" />
          <span>Ask Vignesh</span>
        </button>
      )}

      {/* Chat Panel (Full-Screen on Mobile, Floating Panel Bottom-Right on Desktop) */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-vignesh-title"
          className="fixed inset-0 z-50 flex flex-col sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(640px,84vh)] sm:w-[430px]"
        >
          <div className="flex h-full w-full flex-col overflow-hidden border-[var(--vn-border)] bg-[var(--vn-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:rounded-2xl sm:border">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--vn-border)] bg-[var(--vn-canvas)]/70 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#FF557F]/40 bg-[#FF557F]/12">
                  <Bot className="h-4 w-4 text-[#FF557F]" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="ask-vignesh-title"
                    className="truncate font-display text-sm font-bold text-[var(--vn-ink)]"
                  >
                    Ask Vignesh
                  </h2>
                  <p className="truncate text-[11px] text-[var(--vn-muted)]">
                    Study helper, coding, general Q&amp;A &amp; portfolio guide
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {speechSupported && (
                  <>
                    <button
                      type="button"
                      onClick={toggleAutoRead}
                      aria-pressed={autoRead}
                      aria-label={
                        autoRead ? 'Turn off auto-read answers' : 'Turn on auto-read answers'
                      }
                      title={autoRead ? 'Auto-read answers: On' : 'Auto-read answers: Off'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                        autoRead
                          ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[#FF557F]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F]/50 hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      {autoRead ? (
                        <Volume2 className="h-3.5 w-3.5" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpeechSettingsOpen((prev) => !prev)}
                      aria-expanded={speechSettingsOpen}
                      aria-controls="ask-vignesh-speech-settings"
                      aria-label="Voice and reading speed settings"
                      title="Voice and reading speed"
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                        speechSettingsOpen
                          ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[#9272FF]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#9272FF]/50 hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] transition-colors hover:border-[#FF557F]/50 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close Ask Vignesh assistant"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] transition-colors hover:border-[#9272FF]/50 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Collapsible Voice & Speed Settings Bar */}
            {speechSupported && speechSettingsOpen && (
              <div
                id="ask-vignesh-speech-settings"
                className="space-y-2 border-b border-[var(--vn-border)] bg-[var(--vn-canvas)]/90 px-4 py-2.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--vn-ink)]">Auto-read replies</span>
                  <button
                    type="button"
                    onClick={toggleAutoRead}
                    aria-pressed={autoRead}
                    className={`inline-flex min-h-[28px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                      autoRead
                        ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[#FF557F]'
                        : 'border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                    }`}
                  >
                    {autoRead ? (
                      <>
                        <Volume2 className="h-3 w-3" />
                        <span>On</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3 w-3" />
                        <span>Off</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ask-vignesh-voice-select"
                    className="shrink-0 font-medium text-[var(--vn-ink)]"
                  >
                    Voice
                  </label>
                  <select
                    id="ask-vignesh-voice-select"
                    value={selectedVoiceURI}
                    onChange={(e) => setSelectedVoiceURI(e.target.value)}
                    className="w-full max-w-[230px] truncate rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2.5 py-1 text-[11px] text-[var(--vn-ink)] focus:border-[#9272FF] focus:outline-none"
                  >
                    <option value="">Automatic (Default)</option>
                    {speechVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--vn-ink)]">Speed</span>
                  <div
                    role="group"
                    aria-label="Reading speed"
                    className="flex items-center gap-1 rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] p-0.5"
                  >
                    {SPEECH_RATES.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSpeechRate(preset)}
                        aria-pressed={speechRate === preset}
                        className={`min-h-[26px] whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                          speechRate === preset
                            ? 'bg-[#9272FF] font-semibold text-white'
                            : 'text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                        }`}
                      >
                        {preset}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Speech Playback Error Notice */}
            {speechError && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-[11px] text-amber-800 dark:text-amber-200"
              >
                <span>{speechError}</span>
                <button
                  type="button"
                  onClick={clearSpeechError}
                  aria-label="Dismiss speech notice"
                  className="shrink-0 rounded p-0.5 hover:opacity-80"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {/* Offline Notice */}
            {!isOnline && (
              <div
                role="status"
                className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>You are offline. Reconnect to ask a question.</span>
              </div>
            )}

            {/* Status Notice if server reported zero configured providers */}
            {anyProviderConfigured === false && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 border-b border-[#9272FF]/30 bg-[#9272FF]/10 px-4 py-2 text-[11px] text-[var(--vn-ink)]"
              >
                <span>AI keys are not configured yet on this server.</span>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onJumpToContact();
                  }}
                  className="font-semibold text-[#FF557F] underline underline-offset-2 shrink-0"
                >
                  Contact Vignesh
                </button>
              </div>
            )}

            {/* Messages Log */}
            <div
              role="log"
              aria-live="polite"
              aria-label="Conversation messages"
              className="flex-1 space-y-3.5 overflow-y-auto p-4"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#FF557F] to-[#C44D9E] text-[#09070D] text-xs font-medium leading-relaxed'
                        : 'border border-[var(--vn-border)] bg-[var(--vn-canvas)] text-[var(--vn-ink)]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    ) : (
                      <>
                        {msg.text.trim().length > 0 && (
                          <MarkdownMathRenderer content={msg.text} />
                        )}

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-2.5 border-t border-[var(--vn-border)] pt-2">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--vn-muted)]">
                              Sources
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {msg.sources.map((src, srcIdx) => (
                                <a
                                  key={`${src.url}-${srcIdx}`}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2 py-0.5 text-[10px] text-[var(--vn-ink)] hover:border-[#9272FF]/60"
                                >
                                  <span className="truncate max-w-[170px]">{src.title}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0 text-[#9272FF]" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.error && (
                          <div className="mt-1 space-y-2.5">
                            <div className="flex items-start gap-2 text-xs text-[var(--vn-ink)]">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF557F]" />
                              <span>{msg.error}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {msg.canRetry && msg.retryPrompt && (
                                <button
                                  type="button"
                                  disabled={isStreaming}
                                  onClick={() => void sendQuestion(msg.retryPrompt!, true)}
                                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#FF557F]/50 bg-[#FF557F]/12 px-2.5 py-1 text-[11px] font-semibold text-[var(--vn-ink)] hover:bg-[#FF557F] hover:text-[#09070D]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Retry</span>
                                </button>
                              )}
                              <a
                                href={`mailto:${portfolioConfig.social.email}`}
                                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
                              >
                                <Mail className="h-3 w-3 text-[#9272FF]" />
                                <span>Email Vignesh</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenChange(false);
                                  onJumpToContact();
                                }}
                                className="inline-flex min-h-[32px] items-center rounded-lg px-2 py-1 text-[11px] font-medium text-[#FF557F] underline underline-offset-2"
                              >
                                Contact Form
                              </button>
                            </div>
                          </div>
                        )}
                        {speechSupported &&
                          !msg.error &&
                          msg.id !== streamingMessageId &&
                          msg.text.trim().length > 0 &&
                          msg.text !== '_(Response stopped)_' && (
                            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--vn-border)]/70 pt-2">
                              <button
                                type="button"
                                onClick={() => toggleMessageSpeech(msg.id, msg.text)}
                                aria-pressed={speakingMessageId === msg.id}
                                aria-label={
                                  speakingMessageId === msg.id
                                    ? 'Stop reading answer aloud'
                                    : 'Listen to answer aloud'
                                }
                                className={`inline-flex min-h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                                  speakingMessageId === msg.id
                                    ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[#FF557F] hover:bg-[#FF557F] hover:text-[#09070D]'
                                    : 'border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-muted)] hover:border-[#9272FF]/55 hover:text-[var(--vn-ink)]'
                                }`}
                              >
                                {speakingMessageId === msg.id ? (
                                  <>
                                    <Square className="h-3 w-3 fill-current" />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="h-3 w-3 text-[#9272FF]" />
                                    <span>Listen</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                      </>
                    )}
                  </div>
                </div>
              ))}

              {/* Typing indicator before first streamed token */}
              {isTypingWaiting && (
                <div className="flex items-center gap-2 px-1 text-xs text-[var(--vn-muted)]">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2 w-2 rounded-full bg-[#FF557F] ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`}
                  />
                  <span>Ask Vignesh is thinking...</span>
                </div>
              )}

              {/* Suggested Starter Questions when chat is fresh */}
              {messages.length <= 1 && !isStreaming && (
                <div className="pt-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--vn-muted)]">
                    Starter Questions
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="min-h-[34px] rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3 py-1.5 text-left text-xs text-[var(--vn-muted)] transition-colors hover:border-[#FF557F]/55 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Input Footer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[var(--vn-border)] bg-[var(--vn-canvas)] p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={1000}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask anything (Maths, Python, Physics, Vignesh)..."
                  aria-label="Ask a question"
                  className="w-full rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-3.5 py-2.5 text-base sm:text-xs text-[var(--vn-ink)] placeholder:text-[var(--vn-muted)]/70 focus:border-[#FF557F] focus:outline-none"
                />
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop generating response"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#FF557F]/60 bg-[#FF557F]/15 px-3 text-xs font-semibold text-[#FF557F] hover:bg-[#FF557F] hover:text-[#09070D]"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!question.trim()}
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] text-[#09070D] transition-all hover:brightness-110 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--vn-muted)]">
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onJumpToContact();
                  }}
                  className="underline-offset-2 hover:text-[#FF557F] hover:underline"
                >
                  Contact Vignesh directly
                </button>
                <span className="font-mono tabular-nums">{question.length}/1000</span>
              </div>
              <p className="mt-1.5 text-[10px] leading-snug text-[var(--vn-muted)]/85">
                Don&apos;t share personal information. Answers are AI-generated and may contain mistakes.
              </p>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
