import {
  ClipboardEvent as ReactClipboardEvent,
  DragEvent as ReactDragEvent,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  Bot,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Mail,
  Maximize2,
  Minimize2,
  Paperclip,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  ZoomIn,
} from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';
import { SPEECH_RATES, useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import {
  Attachment,
  AttachmentMetadata,
  fileToAttachment,
  MAX_ATTACHMENTS,
} from '../lib/attachments';
import { safeStorageGet, safeStorageSet } from '../utils/safeBrowser';
import CameraCaptureModal from './CameraCaptureModal';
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

interface ChatImageItem {
  url: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachments?: AttachmentMetadata[];
  sources?: SourceLink[];
  images?: ChatImageItem[];
  error?: string;
  canRetry?: boolean;
  retryPrompt?: string;
  retryAttachments?: Attachment[];
}

interface ChatThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

const LEGACY_HISTORY_STORAGE_KEY = 'vn_ask_history_v1';
const THREADS_STORAGE_KEY = 'vn_ask_threads_v2';
const ACTIVE_THREAD_STORAGE_KEY = 'vn_ask_active_thread_v2';
const MAX_SAVED_THREADS = 25;
const MAX_MESSAGES_PER_THREAD = 40;

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm **Ask Vignesh**, developed by Vignesh. Ask me any question—**Maths, Physics, Chemistry, Biology diagrams, coding, or Vignesh Nalla's portfolio**—with unlimited question length.",
};

const STARTER_QUESTIONS = [
  'Explain the structure of Heart',
  'Who developed you?',
  "Explain Newton's laws simply",
  'Help me learn Python',
];

function createEmptyThread(): ChatThread {
  const now = Date.now();
  return {
    id: `thread-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Chat',
    createdAt: now,
    updatedAt: now,
    messages: [WELCOME_MESSAGE],
  };
}

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sanitizeAttachmentMetadata(rawList: unknown): AttachmentMetadata[] | undefined {
  if (!Array.isArray(rawList) || rawList.length === 0) return undefined;
  const cleaned = rawList
    .filter(
      (a): a is AttachmentMetadata =>
        Boolean(a) &&
        typeof a === 'object' &&
        typeof (a as AttachmentMetadata).id === 'string' &&
        typeof (a as AttachmentMetadata).name === 'string' &&
        ((a as AttachmentMetadata).kind === 'image' ||
          (a as AttachmentMetadata).kind === 'pdf' ||
          (a as AttachmentMetadata).kind === 'text')
    )
    .slice(0, MAX_ATTACHMENTS)
    .map((a) => ({
      id: a.id,
      name: a.name,
      mimeType: typeof a.mimeType === 'string' ? a.mimeType : 'application/octet-stream',
      kind: a.kind,
      size: typeof a.size === 'number' ? a.size : 0,
      ...(typeof a.previewUrl === 'string' && a.previewUrl.startsWith('blob:')
        ? { previewUrl: a.previewUrl }
        : {}),
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeMessages(rawList: unknown): ChatMessage[] {
  if (!Array.isArray(rawList)) return [WELCOME_MESSAGE];
  const valid = rawList
    .filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        typeof m === 'object' &&
        ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
        typeof (m as ChatMessage).text === 'string' &&
        (m as ChatMessage).text.trim().length > 0 &&
        !(m as ChatMessage).error
    )
    .slice(-MAX_MESSAGES_PER_THREAD)
    .map((m) => ({
      id: typeof m.id === 'string' ? m.id : `msg-${Date.now()}`,
      role: m.role,
      text: m.text,
      ...(m.sources ? { sources: m.sources } : {}),
      ...(m.images ? { images: m.images } : {}),
      ...(m.attachments ? { attachments: sanitizeAttachmentMetadata(m.attachments) } : {}),
    }));
  return valid.length > 0 ? valid : [WELCOME_MESSAGE];
}

function deriveThreadTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim().length > 0);
  if (!firstUser) return 'New Chat';
  const cleaned = firstUser.text.replace(/\s+/g, ' ').trim();
  return cleaned.length > 56 ? `${cleaned.slice(0, 56)}...` : cleaned;
}

function loadSavedThreads(): { threads: ChatThread[]; activeId: string } {
  const rawThreads = safeStorageGet('local', THREADS_STORAGE_KEY);
  const savedActiveId = safeStorageGet('local', ACTIVE_THREAD_STORAGE_KEY) || '';

  if (rawThreads) {
    try {
      const parsed = JSON.parse(rawThreads) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleanThreads = parsed
          .filter(
            (t): t is ChatThread =>
              Boolean(t) &&
              typeof t === 'object' &&
              typeof (t as ChatThread).id === 'string' &&
              Array.isArray((t as ChatThread).messages)
          )
          .map((t) => {
            const messages = sanitizeMessages(t.messages);
            return {
              id: t.id,
              title: typeof t.title === 'string' && t.title.trim() ? t.title : deriveThreadTitle(messages),
              createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
              updatedAt: typeof t.updatedAt === 'number' ? t.updatedAt : Date.now(),
              messages,
            };
          })
          .slice(0, MAX_SAVED_THREADS);

        if (cleanThreads.length > 0) {
          const activeExists = cleanThreads.some((t) => t.id === savedActiveId);
          return {
            threads: cleanThreads,
            activeId: activeExists ? savedActiveId : cleanThreads[0].id,
          };
        }
      }
    } catch {
      // Fall through to legacy migration or fresh thread
    }
  }

  // Migrate any legacy v1 history seamlessly so previous chats are preserved
  const legacyRaw = safeStorageGet('local', LEGACY_HISTORY_STORAGE_KEY);
  if (legacyRaw) {
    try {
      const legacyParsed = JSON.parse(legacyRaw) as unknown;
      const legacyMessages = sanitizeMessages(legacyParsed);
      const hasUserTurn = legacyMessages.some((m) => m.role === 'user');
      if (hasUserTurn) {
        const now = Date.now();
        const migrated: ChatThread = {
          id: `thread-${now}`,
          title: deriveThreadTitle(legacyMessages),
          createdAt: now,
          updatedAt: now,
          messages: legacyMessages,
        };
        return { threads: [migrated], activeId: migrated.id };
      }
    } catch {
      // Ignore malformed legacy storage
    }
  }

  const initial = createEmptyThread();
  return { threads: [initial], activeId: initial.id };
}

function formatThreadTimestamp(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function AskVigneshWidget({
  open,
  onOpenChange,
  onJumpToContact,
}: AskVigneshWidgetProps) {
  const { reducedMotion, hasFinePointer, isCompactViewport } = useDeviceCapabilities();

  const initialStore = useMemo(() => loadSavedThreads(), []);
  const [threads, setThreads] = useState<ChatThread[]>(initialStore.threads);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialStore.activeId);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [activeThreadId, threads]
  );
  const messages = activeThread?.messages ?? [WELCOME_MESSAGE];

  const [question, setQuestion] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [attachError, setAttachError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isTypingWaiting, setIsTypingWaiting] = useState(false);
  const [speechSettingsOpen, setSpeechSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<ChatImageItem | null>(null);
  const [brokenImageUrls, setBrokenImageUrls] = useState<Record<string, boolean>>({});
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

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const prevOpenRef = useRef(open);
  const prevHistoryOpenRef = useRef(historyOpen);
  const prevThreadIdRef = useRef(activeThread?.id ?? '');
  const prevMessagesLengthRef = useRef(messages.length);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const lightboxImageRef = useRef(lightboxImage);
  lightboxImageRef.current = lightboxImage;
  const cameraOpenRef = useRef(cameraOpen);
  cameraOpenRef.current = cameraOpen;
  const createdPreviewUrlsRef = useRef<Set<string>>(new Set());
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingAutoReadIdRef = useRef<string | null>(null);

  // Smooth reading-pace reveal queue refs
  const revealQueueRef = useRef('');
  const revealTargetRef = useRef<{ threadId: string; messageId: string } | null>(null);
  const networkDoneRef = useRef(false);
  const revealTimerRef = useRef<number | null>(null);

  const updateThreadMessages = useCallback(
    (targetThreadId: string, updater: (prev: ChatMessage[]) => ChatMessage[]) => {
      setThreads((prevThreads) =>
        prevThreads.map((t) => {
          if (t.id !== targetThreadId) return t;
          const nextMessages = updater(t.messages);
          return {
            ...t,
            title: deriveThreadTitle(nextMessages),
            updatedAt: Date.now(),
            messages: nextMessages,
          };
        })
      );
    },
    []
  );

  // Persist multi-conversation history safely in localStorage (never store base64 data)
  useEffect(() => {
    const compact = threads
      .map((t) => ({
        ...t,
        messages: t.messages
          .filter((m) => !m.error && m.text.trim().length > 0)
          .slice(-MAX_MESSAGES_PER_THREAD)
          .map(({ retryAttachments: _omitRetry, ...rest }) => ({
            ...rest,
            ...(rest.attachments
              ? {
                  attachments: rest.attachments.map(
                    ({ id, name, mimeType, kind, previewUrl, size }) => ({
                      id,
                      name,
                      mimeType,
                      kind,
                      previewUrl,
                      size,
                    })
                  ),
                }
              : {}),
          })),
      }))
      .filter((t) => t.messages.length > 0)
      .slice(0, MAX_SAVED_THREADS);

    safeStorageSet('local', THREADS_STORAGE_KEY, JSON.stringify(compact));
    safeStorageSet('local', ACTIVE_THREAD_STORAGE_KEY, activeThreadId);
  }, [activeThreadId, threads]);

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

  // Keep textarea compact on mobile & desktop, growing only as needed
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (!question) {
      if (el.style.height !== '40px') {
        el.style.height = '40px';
      }
      return;
    }
    el.style.height = '40px';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 40), 108)}px`;
  }, [question, open]);

  // Check /api/ask-status and focus input strictly when panel opens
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

    const t = window.setTimeout(() => textareaRef.current?.focus(), 50);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cameraOpenRef.current) return;
        if (lightboxImageRef.current) {
          setLightboxImage(null);
        } else {
          onOpenChangeRef.current(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleMessagesScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    isNearBottomRef.current = distanceFromBottom <= 80;
  }, []);

  // Scroll messages container without scrolling ancestor containers or smooth-scrolling streamed chunks
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    const wasHistoryOpen = prevHistoryOpenRef.current;
    const prevThreadId = prevThreadIdRef.current;
    const prevCount = prevMessagesLengthRef.current;

    const currentThreadId = activeThread?.id ?? '';
    const currentCount = messages.length;

    prevOpenRef.current = open;
    prevHistoryOpenRef.current = historyOpen;
    prevThreadIdRef.current = currentThreadId;
    prevMessagesLengthRef.current = currentCount;

    if (!open || historyOpen) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const justOpenedOrSwitched =
      !wasOpen || wasHistoryOpen || prevThreadId !== currentThreadId;
    const newMessageAdded = !justOpenedOrSwitched && currentCount > prevCount;

    if (justOpenedOrSwitched) {
      isNearBottomRef.current = true;
      container.scrollTo({ top: container.scrollHeight, behavior: 'auto' });
      return;
    }

    if (newMessageAdded) {
      isNearBottomRef.current = true;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      return;
    }

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (isNearBottomRef.current || distanceFromBottom <= 80) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'auto' });
    }
  }, [activeThread?.id, historyOpen, messages, open, reducedMotion]);

  const clearRevealPacer = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    revealQueueRef.current = '';
    revealTargetRef.current = null;
    networkDoneRef.current = false;
  }, []);

  // Abort active stream, reveal pacer, and created preview object URLs on unmount
  useEffect(() => {
    const previewUrls = createdPreviewUrlsRef.current;
    return () => {
      abortControllerRef.current?.abort();
      clearRevealPacer();
      for (const url of previewUrls) {
        URL.revokeObjectURL(url);
      }
      previewUrls.clear();
    };
  }, [clearRevealPacer]);

  // Stop speech and reset transient modals cleanly when widget closes
  useEffect(() => {
    if (!open) {
      stopSpeech();
      clearSpeechError();
      setLightboxImage(null);
      setCameraOpen(false);
      setIsDragOver(false);
    }
  }, [clearSpeechError, open, stopSpeech]);

  // Trigger Auto-Read once a freshly streamed response finishes revealing cleanly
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

  const startRevealPacer = useCallback(
    (targetThreadId: string, assistantMsgId: string) => {
      if (revealTimerRef.current !== null) {
        window.clearInterval(revealTimerRef.current);
        revealTimerRef.current = null;
      }

      revealTargetRef.current = { threadId: targetThreadId, messageId: assistantMsgId };

      const finishReveal = () => {
        if (revealTimerRef.current !== null) {
          window.clearInterval(revealTimerRef.current);
          revealTimerRef.current = null;
        }
        revealTargetRef.current = null;
        setIsStreaming(false);
        setStreamingMessageId(null);
        setIsTypingWaiting(false);
      };

      // Comfortable calm reading-pace cadence (~48ms per step, 1-2 words / small slice at a time)
      revealTimerRef.current = window.setInterval(() => {
        const queued = revealQueueRef.current;
        if (queued.length > 0) {
          setIsTypingWaiting(false);

          // Base calm speed: ~10-16 chars ending on a clean word boundary where available
          // Gentle acceleration only if a huge multi-thousand character backlog builds up
          const backlogBoost = queued.length > 1800 ? 32 : queued.length > 700 ? 18 : 11;
          let take = Math.min(queued.length, reducedMotion ? Math.max(40, backlogBoost * 3) : backlogBoost);

          if (take < queued.length) {
            const nextSpace = queued.indexOf(' ', take);
            if (nextSpace !== -1 && nextSpace - take <= 10) {
              take = nextSpace + 1;
            }
          }

          const slice = queued.slice(0, take);
          revealQueueRef.current = queued.slice(take);

          updateThreadMessages(targetThreadId, (prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, text: m.text + slice } : m))
          );
          return;
        }

        if (networkDoneRef.current) {
          finishReveal();
        }
      }, 48);
    },
    [reducedMotion, updateThreadMessages]
  );

  const handleStop = useCallback(() => {
    pendingAutoReadIdRef.current = null;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    clearRevealPacer();
    setIsStreaming(false);
    setStreamingMessageId(null);
    setIsTypingWaiting(false);
  }, [clearRevealPacer]);

  const handleNewChat = useCallback(() => {
    stopSpeech();
    clearSpeechError();
    handleStop();
    setHistoryOpen(false);

    // If current thread has no user messages yet, reuse it instead of cluttering history
    const hasUserTurns = activeThread?.messages.some((m) => m.role === 'user');
    if (!hasUserTurns && activeThread) {
      updateThreadMessages(activeThread.id, () => [WELCOME_MESSAGE]);
      textareaRef.current?.focus();
      return;
    }

    const fresh = createEmptyThread();
    setThreads((prev) => [fresh, ...prev].slice(0, MAX_SAVED_THREADS));
    setActiveThreadId(fresh.id);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, [activeThread, clearSpeechError, handleStop, stopSpeech, updateThreadMessages]);

  const handleSelectThread = useCallback(
    (threadId: string) => {
      if (isStreaming) {
        handleStop();
      }
      stopSpeech();
      clearSpeechError();
      setActiveThreadId(threadId);
      setHistoryOpen(false);
      window.setTimeout(() => textareaRef.current?.focus(), 40);
    },
    [clearSpeechError, handleStop, isStreaming, stopSpeech]
  );

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      if (threadId === activeThreadId && isStreaming) {
        handleStop();
      }
      if (threadId === activeThreadId) {
        stopSpeech();
      }
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (remaining.length === 0) {
          const fresh = createEmptyThread();
          setActiveThreadId(fresh.id);
          return [fresh];
        }
        if (threadId === activeThreadId) {
          setActiveThreadId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeThreadId, handleStop, isStreaming, stopSpeech]
  );

  const handleClearAllHistory = useCallback(() => {
    stopSpeech();
    clearSpeechError();
    handleStop();
    const fresh = createEmptyThread();
    setThreads([fresh]);
    setActiveThreadId(fresh.id);
    setHistoryOpen(false);
    safeStorageSet('local', THREADS_STORAGE_KEY, '');
    safeStorageSet('local', LEGACY_HISTORY_STORAGE_KEY, '');
  }, [clearSpeechError, handleStop, stopSpeech]);

  const handleCopyFullAnswer = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(msgId);
      window.setTimeout(() => {
        setCopiedMessageId((curr) => (curr === msgId ? null : curr));
      }, 1800);
    } catch {
      // Clipboard blocked in unsupported context
    }
  };

  const addFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setAttachError('');
      const availableSlots = MAX_ATTACHMENTS - attachments.length;
      if (availableSlots <= 0) {
        setAttachError(`You can attach up to ${MAX_ATTACHMENTS} files per question.`);
        return;
      }

      const selected = files.slice(0, availableSlots);
      const skippedOverflow = files.length > availableSlots;
      const added: Attachment[] = [];
      const errors: string[] = [];

      for (const file of selected) {
        try {
          const att = await fileToAttachment(file);
          if (att.previewUrl) {
            createdPreviewUrlsRef.current.add(att.previewUrl);
          }
          added.push(att);
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Could not attach ${file.name}.`);
        }
      }

      if (added.length > 0) {
        setAttachments((prev) => [...prev, ...added].slice(0, MAX_ATTACHMENTS));
      }
      if (errors.length > 0) {
        setAttachError(errors[0]);
      } else if (skippedOverflow) {
        setAttachError(`Only the first ${MAX_ATTACHMENTS} attachments were kept (max ${MAX_ATTACHMENTS}).`);
      }
    },
    [attachments.length]
  );

  const handleRemoveAttachment = useCallback((id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        createdPreviewUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((a) => a.id !== id);
    });
    setAttachError('');
  }, []);

  const handleCameraButtonClick = useCallback(() => {
    if (isStreaming) return;
    setAttachError('');
    if (!hasFinePointer && isCompactViewport && nativeCameraInputRef.current) {
      nativeCameraInputRef.current.click();
      return;
    }
    setCameraOpen(true);
  }, [hasFinePointer, isCompactViewport, isStreaming]);

  const handlePaste = useCallback(
    (e: ReactClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items;
      const files: File[] = [];
      if (items) {
        for (const item of Array.from(items)) {
          if (item.kind === 'file') {
            const f = item.getAsFile();
            if (f) files.push(f);
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        void addFiles(files);
      }
    },
    [addFiles]
  );

  const handleDragOver = useCallback((e: ReactDragEvent<HTMLDivElement>) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: ReactDragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setIsDragOver(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: ReactDragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      if (isStreaming) return;
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (dropped.length > 0) {
        void addFiles(dropped);
      }
    },
    [addFiles, isStreaming]
  );

  const sendQuestion = async (
    rawPrompt: string,
    isRetry = false,
    retryAttachments?: Attachment[]
  ) => {
    const trimmed = rawPrompt.trim();
    const outgoingAttachments = isRetry ? (retryAttachments ?? []) : attachments;
    if ((!trimmed && outgoingAttachments.length === 0) || isStreaming || !activeThread) return;

    const effectivePrompt = trimmed || 'What is in this image? Explain it in detail.';
    const targetThreadId = activeThread.id;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      updateThreadMessages(targetThreadId, (prev) => [
        ...prev,
        {
          id: `err-offline-${Date.now()}`,
          role: 'assistant',
          text: '',
          error: 'You appear to be offline. Reconnect to the internet and try again.',
          canRetry: true,
          retryPrompt: effectivePrompt,
          ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
        },
      ]);
      return;
    }

    const now = Date.now();
    const userMsgId = `u-${now}`;
    const assistantMsgId = `a-${now + 1}`;

    const attachmentMeta: AttachmentMetadata[] | undefined =
      outgoingAttachments.length > 0
        ? outgoingAttachments.map(({ id, name, mimeType, kind, previewUrl, size }) => ({
            id,
            name,
            mimeType,
            kind,
            previewUrl,
            size,
          }))
        : undefined;

    // Build follow-up context from last 12 valid turns in active thread
    const historyTurns = messages
      .filter((m) => m.id !== 'welcome' && !m.error && m.text.trim().length > 0)
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.text,
      }));

    updateThreadMessages(targetThreadId, (prev) => {
      const cleaned = isRetry ? prev.filter((m) => !m.error) : prev;
      const next = isRetry
        ? cleaned
        : [
            ...cleaned,
            {
              id: userMsgId,
              role: 'user' as const,
              text: effectivePrompt,
              ...(attachmentMeta ? { attachments: attachmentMeta } : {}),
            },
          ];
      return [...next, { id: assistantMsgId, role: 'assistant' as const, text: '' }];
    });

    if (!isRetry) {
      setQuestion('');
      setAttachments([]);
      setAttachError('');
    }
    setHistoryOpen(false);
    stopSpeech();
    clearSpeechError();
    clearRevealPacer();

    pendingAutoReadIdRef.current = assistantMsgId;
    setStreamingMessageId(assistantMsgId);
    setIsStreaming(true);
    setIsTypingWaiting(true);
    startRevealPacer(targetThreadId, assistantMsgId);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const payloadBody: Record<string, unknown> = {
        messages: [...historyTurns, { role: 'user' as const, content: effectivePrompt }],
      };
      if (outgoingAttachments.length > 0) {
        payloadBody.attachments = outgoingAttachments.map(({ name, mimeType, kind, data }) => ({
          name,
          mimeType,
          kind,
          data,
        }));
      }

      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify(payloadBody),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('application/json')) {
        const jsonPayload = (await response.json().catch(() => null)) as {
          reply?: string;
          sources?: SourceLink[];
          images?: ChatImageItem[];
          error?: string;
        } | null;

        if (jsonPayload && typeof jsonPayload.reply === 'string' && jsonPayload.reply.trim()) {
          const safeSources = Array.isArray(jsonPayload.sources)
            ? jsonPayload.sources.filter(
                (s) =>
                  Boolean(s) &&
                  typeof s.title === 'string' &&
                  isSafeHttpUrl(s.url)
              )
            : undefined;
          const safeImages = Array.isArray(jsonPayload.images)
            ? jsonPayload.images.filter(
                (img) =>
                  Boolean(img) &&
                  typeof img.title === 'string' &&
                  typeof img.sourceName === 'string' &&
                  isSafeHttpUrl(img.url) &&
                  isSafeHttpUrl(img.sourceUrl)
              )
            : undefined;

          updateThreadMessages(targetThreadId, (prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, sources: safeSources, images: safeImages }
                : m
            )
          );
          revealQueueRef.current += jsonPayload.reply;
          networkDoneRef.current = true;
          return;
        }

        clearRevealPacer();
        setIsStreaming(false);
        setStreamingMessageId(null);
        setIsTypingWaiting(false);
        updateThreadMessages(targetThreadId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error:
                    jsonPayload?.error ||
                    "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: effectivePrompt,
                  ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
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

        clearRevealPacer();
        setIsStreaming(false);
        setStreamingMessageId(null);
        setIsTypingWaiting(false);
        updateThreadMessages(targetThreadId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error: msg,
                  canRetry: !isDailyLimit,
                  retryPrompt: effectivePrompt,
                  ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
                }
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
      let streamErrorReceived = false;

      const processEvent = (eventType: string, rawData: string) => {
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          return;
        }

        if (eventType === 'token' && typeof parsed.text === 'string') {
          receivedAnyText = true;
          revealQueueRef.current += parsed.text;
        } else if (eventType === 'sources' && Array.isArray(parsed.sources)) {
          const safeSources = (parsed.sources as SourceLink[]).filter(
            (s) => Boolean(s) && typeof s.title === 'string' && isSafeHttpUrl(s.url)
          );
          if (safeSources.length > 0) {
            updateThreadMessages(targetThreadId, (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, sources: safeSources } : m
              )
            );
          }
        } else if (eventType === 'images' && Array.isArray(parsed.images)) {
          const safeImages = (parsed.images as ChatImageItem[]).filter(
            (img) =>
              Boolean(img) &&
              typeof img.title === 'string' &&
              typeof img.sourceName === 'string' &&
              isSafeHttpUrl(img.url) &&
              isSafeHttpUrl(img.sourceUrl)
          );
          if (safeImages.length > 0) {
            updateThreadMessages(targetThreadId, (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, images: safeImages } : m
              )
            );
          }
        } else if (eventType === 'error') {
          streamErrorReceived = true;
          const errMsg =
            typeof parsed.error === 'string'
              ? parsed.error
              : "I'm busy right now. Please try again in a minute, or email Vignesh.";
          clearRevealPacer();
          setIsStreaming(false);
          setStreamingMessageId(null);
          setIsTypingWaiting(false);
          updateThreadMessages(targetThreadId, (prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    error: errMsg,
                    canRetry: true,
                    retryPrompt: effectivePrompt,
                    ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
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

      if (!receivedAnyText && !streamErrorReceived) {
        clearRevealPacer();
        setIsStreaming(false);
        setStreamingMessageId(null);
        setIsTypingWaiting(false);
        updateThreadMessages(targetThreadId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && !m.error
              ? {
                  ...m,
                  error: "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: effectivePrompt,
                  ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
                }
              : m
          )
        );
      } else if (!streamErrorReceived) {
        // Let the calm reading-pace reveal pacer drain remaining buffered tokens smoothly
        networkDoneRef.current = true;
      }
    } catch (err) {
      clearRevealPacer();
      setIsStreaming(false);
      setStreamingMessageId(null);
      setIsTypingWaiting(false);

      if (err instanceof Error && err.name === 'AbortError') {
        updateThreadMessages(targetThreadId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && !m.text.trim()
              ? { ...m, text: '_(Response stopped)_' }
              : m
          )
        );
      } else {
        updateThreadMessages(targetThreadId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error:
                    "I'm busy right now. Please try again in a minute, or email Vignesh.",
                  canRetry: true,
                  retryPrompt: effectivePrompt,
                  ...(outgoingAttachments.length > 0 ? { retryAttachments: outgoingAttachments } : {}),
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(question);
  };

  const handleTextareaKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendQuestion(question);
    }
  };

  const savedThreadsCount = threads.filter((t) => t.messages.some((m) => m.role === 'user')).length;

  return (
    <>
      {/* Bottom-Right Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Ask Vignesh AI Assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex h-12 items-center gap-2.5 rounded-2xl border border-[#FF557F]/50 bg-gradient-to-r from-[#FF557F]/18 to-[#9272FF]/20 px-4 text-sm font-semibold text-[var(--vn-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all hover:border-[#FF557F] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
        >
          <Bot className="h-4 w-4 text-[#FF557F]" />
          <span>Ask Vignesh</span>
        </button>
      )}

      {/* Large Mobile Full-Screen + Spacious Expandable Desktop Chat Board */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-vignesh-title"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`fixed inset-0 z-50 flex h-[100dvh] w-full flex-col ${
            isExpanded
              ? 'sm:inset-4 md:inset-6 sm:h-[calc(100dvh-2rem)] md:h-[calc(100dvh-3rem)] sm:w-auto'
              : 'sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(820px,92dvh)] sm:w-[min(700px,94vw)]'
          }`}
        >
          <div
            className={`relative flex min-h-0 flex-1 w-full flex-col overflow-hidden border-[var(--vn-border)] bg-[var(--vn-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:rounded-2xl sm:border ${
              isDragOver ? 'ring-2 ring-[#FF557F]' : ''
            }`}
          >
            {isDragOver && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#09070D]/75 backdrop-blur-xs">
                <div className="rounded-2xl border border-[#FF557F]/70 bg-[var(--vn-canvas)] px-5 py-3 text-sm font-semibold text-[var(--vn-ink)] shadow-xl">
                  Drop image, PDF, or code/text files to attach
                </div>
              </div>
            )}
            {/* Fixed Header */}
            <div className="shrink-0 border-b border-[var(--vn-border)] bg-[var(--vn-canvas)]/95">
              <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FF557F]/40 bg-[#FF557F]/12">
                    <Bot className="h-5 w-5 text-[#FF557F]" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="ask-vignesh-title"
                      className="truncate font-display text-base sm:text-lg font-bold text-[var(--vn-ink)]"
                    >
                      Ask Vignesh
                    </h2>
                    <p className="truncate text-xs text-[var(--vn-muted)]">
                      Study helper, diagrams, coding &amp; portfolio guide
                    </p>
                  </div>
                </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNewChat}
                  aria-label="Start new chat"
                  title="New chat"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vn-border)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--vn-muted)] transition-colors hover:border-[#FF557F]/50 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                >
                  <SquarePen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  aria-expanded={historyOpen}
                  aria-label="Open chat history"
                  title="Chat history"
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                    historyOpen
                      ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[#9272FF]'
                      : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#9272FF]/50 hover:text-[var(--vn-ink)]'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    History{savedThreadsCount > 0 ? ` (${savedThreadsCount})` : ''}
                  </span>
                </button>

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
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                        autoRead
                          ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[#FF557F]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F]/50 hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      {autoRead ? (
                        <Volume2 className="h-4 w-4" />
                      ) : (
                        <VolumeX className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpeechSettingsOpen((prev) => !prev)}
                      aria-expanded={speechSettingsOpen}
                      aria-controls="ask-vignesh-speech-settings"
                      aria-label="Voice and reading speed settings"
                      title="Voice and reading speed"
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
                        speechSettingsOpen
                          ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[#9272FF]'
                          : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#9272FF]/50 hover:text-[var(--vn-ink)]'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-pressed={isExpanded}
                  aria-label={isExpanded ? 'Restore chat board size' : 'Expand chat board size'}
                  title={isExpanded ? 'Compact size' : 'Expand workspace'}
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] transition-colors hover:border-[#9272FF]/50 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                >
                  {isExpanded ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close Ask Vignesh assistant"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] transition-colors hover:border-[#FF557F]/50 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              </div>
            </div>

            {/* Collapsible Voice & Speed Settings Bar */}
            {speechSupported && speechSettingsOpen && (
              <div
                id="ask-vignesh-speech-settings"
                className="shrink-0 space-y-2.5 border-b border-[var(--vn-border)] bg-[var(--vn-canvas)]/90 px-4 py-3 text-xs sm:px-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--vn-ink)]">Auto-read replies</span>
                  <button
                    type="button"
                    onClick={toggleAutoRead}
                    aria-pressed={autoRead}
                    className={`inline-flex min-h-[30px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
                      autoRead
                        ? 'border-[#FF557F]/60 bg-[#FF557F]/15 text-[#FF557F]'
                        : 'border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
                    }`}
                  >
                    {autoRead ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>On</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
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
                    className="w-full max-w-[260px] truncate rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2.5 py-1.5 text-xs text-[var(--vn-ink)] focus:border-[#9272FF] focus:outline-none"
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
                        className={`min-h-[28px] whitespace-nowrap rounded-md px-2.5 py-0.5 font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#9272FF] ${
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
                className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-200"
              >
                <span>{speechError}</span>
                <button
                  type="button"
                  onClick={clearSpeechError}
                  aria-label="Dismiss speech notice"
                  className="shrink-0 rounded p-0.5 hover:opacity-80"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Offline Notice */}
            {!isOnline && (
              <div
                role="status"
                className="flex shrink-0 items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-200"
              >
                <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
                <span>You are offline. Reconnect to ask a question.</span>
              </div>
            )}

            {/* Status Notice if server reported zero configured providers */}
            {anyProviderConfigured === false && (
              <div
                role="status"
                className="flex shrink-0 items-center justify-between gap-2 border-b border-[#9272FF]/30 bg-[#9272FF]/10 px-4 py-2 text-xs text-[var(--vn-ink)]"
              >
                <span>AI keys are not configured yet on this server.</span>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onJumpToContact();
                  }}
                  className="shrink-0 font-semibold text-[#FF557F] underline underline-offset-2"
                >
                  Contact Vignesh
                </button>
              </div>
            )}

            {/* Saved Chat History View OR Active Conversation Log */}
            {historyOpen ? (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--vn-canvas)]/40">
                <div className="flex shrink-0 items-center justify-between border-b border-[var(--vn-border)] px-4 py-3 sm:px-5">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[var(--vn-ink)]">
                      Saved Chat History
                    </h3>
                    <p className="text-xs text-[var(--vn-muted)]">
                      Switch between your past study sessions or start fresh
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleNewChat}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-3 py-1.5 text-xs font-semibold text-[#09070D]"
                    >
                      <SquarePen className="h-3.5 w-3.5" />
                      <span>New Chat</span>
                    </button>
                    {threads.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllHistory}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--vn-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--vn-muted)] hover:border-[#FF557F]/50 hover:text-[#FF557F]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Clear All</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain [overflow-anchor:none] p-4 sm:p-5">
                  {threads.map((thread) => {
                    const isActive = thread.id === activeThread?.id;
                    const msgCount = thread.messages.filter((m) => m.id !== 'welcome').length;
                    return (
                      <div
                        key={thread.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          isActive
                            ? 'border-[#FF557F]/60 bg-[#FF557F]/8'
                            : 'border-[var(--vn-border)] bg-[var(--vn-surface)] hover:border-[#9272FF]/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectThread(thread.id)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                        >
                          <p className="truncate text-sm sm:text-[15px] font-semibold text-[var(--vn-ink)]">
                            {thread.title}
                          </p>
                          <p className="mt-1 text-xs text-[var(--vn-muted)]">
                            {msgCount} {msgCount === 1 ? 'message' : 'messages'} ·{' '}
                            {formatThreadTimestamp(thread.updatedAt)}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteThread(thread.id)}
                          aria-label={`Delete conversation ${thread.title}`}
                          title="Delete conversation"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F]/50 hover:text-[#FF557F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                ref={scrollContainerRef}
                onScroll={handleMessagesScroll}
                role="log"
                aria-live="polite"
                aria-label="Conversation messages"
                className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain [overflow-anchor:none] p-4 sm:p-5"
              >
                {messages.map((msg) => {
                  const visibleImages = (msg.images ?? []).filter(
                    (img) => !brokenImageUrls[img.url]
                  );

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[94%] sm:max-w-[88%] rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 ${
                          msg.role === 'user'
                            ? 'bg-gradient-to-r from-[#FF557F] to-[#C44D9E] text-[15px] sm:text-base font-medium leading-[1.6] text-[#09070D]'
                            : 'border border-[var(--vn-border)] bg-[var(--vn-canvas)] text-[var(--vn-ink)]'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <div className="space-y-2">
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {msg.attachments.map((att) =>
                                  att.kind === 'image' &&
                                  att.previewUrl &&
                                  !brokenImageUrls[att.previewUrl] ? (
                                    <button
                                      key={att.id}
                                      type="button"
                                      onClick={() =>
                                        setLightboxImage({
                                          url: att.previewUrl!,
                                          title: att.name,
                                          sourceName: 'Attached photo',
                                          sourceUrl: '',
                                        })
                                      }
                                      aria-label={`Preview attached photo ${att.name}`}
                                      className="overflow-hidden rounded-lg border border-black/20 bg-black/15 focus-visible:outline-2 focus-visible:outline-[#09070D]"
                                    >
                                      <img
                                        src={att.previewUrl}
                                        alt={att.name}
                                        onError={() =>
                                          setBrokenImageUrls((prev) => ({
                                            ...prev,
                                            [att.previewUrl!]: true,
                                          }))
                                        }
                                        className="h-16 w-16 object-cover"
                                      />
                                    </button>
                                  ) : (
                                    <span
                                      key={att.id}
                                      className="inline-flex max-w-[190px] items-center gap-1.5 rounded-lg border border-black/20 bg-black/15 px-2.5 py-1 text-xs font-medium text-[#09070D]"
                                    >
                                      <FileText className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate">{att.name}</span>
                                    </span>
                                  )
                                )}
                              </div>
                            )}
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          </div>
                        ) : (
                          <>
                            {msg.text.trim().length > 0 && (
                              <MarkdownMathRenderer content={msg.text} />
                            )}

                            {/* Educational Diagrams & Verified Reference Images */}
                            {visibleImages.length > 0 && (
                              <div className="mt-3.5 border-t border-[var(--vn-border)] pt-3">
                                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--vn-muted)]">
                                  <ImageIcon className="h-3.5 w-3.5 text-[#9272FF]" />
                                  <span>Visual Diagrams &amp; Reference Photos</span>
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                  {visibleImages.map((img) => (
                                    <div
                                      key={img.url}
                                      className="overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)]"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setLightboxImage(img)}
                                        aria-label={`View larger diagram: ${img.title}`}
                                        className="group relative block w-full bg-[#F8F6FB] focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                                      >
                                        <img
                                          src={img.url}
                                          alt={img.title}
                                          loading="lazy"
                                          referrerPolicy="no-referrer"
                                          onError={() =>
                                            setBrokenImageUrls((prev) => ({
                                              ...prev,
                                              [img.url]: true,
                                            }))
                                          }
                                          className="h-44 w-full object-contain p-2 transition-transform duration-200 group-hover:scale-[1.02]"
                                        />
                                        <span className="absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#09070D]/75 text-white opacity-85 transition-opacity group-hover:opacity-100">
                                          <ZoomIn className="h-3.5 w-3.5" />
                                        </span>
                                      </button>
                                      <div className="flex items-center justify-between gap-2 border-t border-[var(--vn-border)] px-3 py-2">
                                        <p className="truncate text-xs font-medium text-[var(--vn-ink)]">
                                          {img.title}
                                        </p>
                                        <a
                                          href={img.sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#9272FF] hover:underline"
                                        >
                                          <span>{img.sourceName}</span>
                                          <ExternalLink className="h-3 w-3" />
                                        </a>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Grounded Web Sources */}
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="mt-3 border-t border-[var(--vn-border)] pt-2.5">
                                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--vn-muted)]">
                                  Sources
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {msg.sources.map((src, srcIdx) => (
                                    <a
                                      key={`${src.url}-${srcIdx}`}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2.5 py-1 text-xs text-[var(--vn-ink)] hover:border-[#9272FF]/60"
                                    >
                                      <span className="max-w-[200px] truncate">{src.title}</span>
                                      <ExternalLink className="h-3 w-3 shrink-0 text-[#9272FF]" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            {msg.error && (
                              <div className="mt-1 space-y-3">
                                <div className="flex items-start gap-2 text-sm text-[var(--vn-ink)]">
                                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF557F]" />
                                  <span>{msg.error}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {msg.canRetry && msg.retryPrompt && (
                                    <button
                                      type="button"
                                      disabled={isStreaming}
                                      onClick={() =>
                                        void sendQuestion(
                                          msg.retryPrompt!,
                                          true,
                                          msg.retryAttachments
                                        )
                                      }
                                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#FF557F]/50 bg-[#FF557F]/12 px-3 py-1.5 text-xs font-semibold text-[var(--vn-ink)] hover:bg-[#FF557F] hover:text-[#09070D]"
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" />
                                      <span>Retry</span>
                                    </button>
                                  )}
                                  <a
                                    href={`mailto:${portfolioConfig.social.email}`}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] px-3 py-1.5 text-xs font-medium text-[var(--vn-muted)] hover:text-[var(--vn-ink)]"
                                  >
                                    <Mail className="h-3.5 w-3.5 text-[#9272FF]" />
                                    <span>Email Vignesh</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onOpenChange(false);
                                      onJumpToContact();
                                    }}
                                    className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#FF557F] underline underline-offset-2"
                                  >
                                    Contact Form
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Per-Message Actions (Speech Listen/Stop + Copy Answer) */}
                            {!msg.error &&
                              msg.id !== streamingMessageId &&
                              msg.text.trim().length > 0 &&
                              msg.text !== '_(Response stopped)_' && (
                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--vn-border)]/70 pt-2.5">
                                  {speechSupported && (
                                    <button
                                      type="button"
                                      onClick={() => toggleMessageSpeech(msg.id, msg.text)}
                                      aria-pressed={speakingMessageId === msg.id}
                                      aria-label={
                                        speakingMessageId === msg.id
                                          ? 'Stop reading answer aloud'
                                          : 'Listen to answer aloud'
                                      }
                                      className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#FF557F] ${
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
                                          <Volume2 className="h-3.5 w-3.5 text-[#9272FF]" />
                                          <span>Listen</span>
                                        </>
                                      )}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => void handleCopyFullAnswer(msg.id, msg.text)}
                                    aria-label="Copy complete answer"
                                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--vn-border)] bg-[var(--vn-surface)] px-2.5 py-1 text-xs font-medium text-[var(--vn-muted)] transition-colors hover:border-[#9272FF]/55 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                                  >
                                    {copiedMessageId === msg.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                        <span>Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 text-[#9272FF]" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Typing indicator before first revealed text */}
                {isTypingWaiting && (
                  <div className="flex items-center gap-2.5 px-1 text-sm text-[var(--vn-muted)]">
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2.5 w-2.5 rounded-full bg-[#FF557F] ${
                        reducedMotion ? '' : 'animate-pulse'
                      }`}
                    />
                    <span>Ask Vignesh is thinking...</span>
                  </div>
                )}

                {/* Suggested Starter Questions when chat is fresh */}
                {messages.length <= 1 && !isStreaming && (
                  <div className="pt-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--vn-muted)]">
                      Starter Questions
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {STARTER_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void sendQuestion(q)}
                          className="min-h-[38px] rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3.5 py-2 text-left text-xs sm:text-sm text-[var(--vn-muted)] transition-colors hover:border-[#FF557F]/55 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Compact Unlimited Input Composer with Camera & File Attachments */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-[var(--vn-border)] bg-[var(--vn-canvas)] px-3 py-2 sm:px-4 sm:py-2.5"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.heic,.heif,application/pdf,text/*,.md,.csv,.json,.js,.ts,.tsx,.jsx,.py,.java,.c,.cpp,.html,.css,.xml,.yml,.yaml,.log"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = '';
                  if (files.length > 0) void addFiles(files);
                }}
              />
              <input
                ref={nativeCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = '';
                  if (files.length > 0) void addFiles(files);
                }}
              />

              {attachError && (
                <div
                  role="alert"
                  className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#FF557F]/45 bg-[#FF557F]/12 px-2.5 py-1.5 text-xs text-[#FF557F]"
                >
                  <span>{attachError}</span>
                  <button
                    type="button"
                    onClick={() => setAttachError('')}
                    aria-label="Dismiss attachment error"
                    className="shrink-0 rounded p-0.5 hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="group relative flex items-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-1.5 pr-7 text-xs text-[var(--vn-ink)]"
                    >
                      {att.kind === 'image' && att.previewUrl ? (
                        <img
                          src={att.previewUrl}
                          alt={att.name}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#9272FF]/15 text-[#9272FF]">
                          <FileText className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 max-w-[130px]">
                        <p className="truncate font-medium">{att.name}</p>
                        <p className="text-[10px] text-[var(--vn-muted)]">
                          {formatBytes(att.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        disabled={isStreaming}
                        aria-label={`Remove attachment ${att.name}`}
                        className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-white hover:bg-[#FF557F] disabled:opacity-40"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-1.5 sm:gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  onPaste={handlePaste}
                  placeholder="Ask anything"
                  aria-label="Ask anything"
                  className="max-h-28 min-h-[40px] w-full resize-none rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] px-3 py-2 text-sm sm:text-[15px] leading-snug text-[var(--vn-ink)] placeholder:text-[var(--vn-muted)]/70 focus:border-[#FF557F] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={handleCameraButtonClick}
                  disabled={isStreaming}
                  aria-label="Take a photo with camera"
                  title="Take photo"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-muted)] transition-colors hover:border-[#9272FF]/60 hover:text-[var(--vn-ink)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                >
                  <Camera className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAttachError('');
                    fileInputRef.current?.click();
                  }}
                  disabled={isStreaming}
                  aria-label="Attach files"
                  title="Attach image, PDF or text file"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-muted)] transition-colors hover:border-[#9272FF]/60 hover:text-[var(--vn-ink)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#9272FF]"
                >
                  <Paperclip className="h-4 w-4" />
                </button>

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
                    disabled={!question.trim() && attachments.length === 0}
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] text-[#09070D] transition-all hover:brightness-110 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#FF557F]"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </div>

              <p className="mt-1 text-center text-[10px] leading-tight text-[var(--vn-muted)]/85">
                developed by Vignesh , AI can make mistakes
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Live Desktop Camera Capture Modal */}
      {cameraOpen && (
        <CameraCaptureModal
          onCapture={(file) => {
            setCameraOpen(false);
            void addFiles([file]);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {/* Fullscreen Image Lightbox Preview */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[var(--vn-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--vn-border)] px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--vn-ink)]">
                  {lightboxImage.title}
                </p>
                {isSafeHttpUrl(lightboxImage.sourceUrl) ? (
                  <a
                    href={lightboxImage.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#9272FF] hover:underline"
                  >
                    <span>Source: {lightboxImage.sourceName}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="text-xs text-[var(--vn-muted)]">{lightboxImage.sourceName}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close diagram preview"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F] hover:text-[var(--vn-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#F8F6FB] p-4">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
