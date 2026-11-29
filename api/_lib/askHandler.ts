import process from 'node:process';
import { askAI, Att, getAskStatus } from '../../src/server/ask.js';
import { ChatImage, ChatTurn, GroundingSource } from './providers/types.js';
import { sanitizeText, SlidingWindowRateLimiter } from './security.js';

export const askRateLimiter = new SlidingWindowRateLimiter(5000);
export const askAttachmentRateLimiter = new SlidingWindowRateLimiter(5000);

const FRIENDLY_BUSY_MESSAGE =
  "I'm busy right now. Please try again in a minute, or email Vignesh.";
const DAILY_LIMIT_MESSAGE =
  "Today's free answers are used up. Please try again tomorrow or email Vignesh.";

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const UNLIMITED_PROMPT_SANITIZE_CAP = 200000;
const HISTORY_TURN_SANITIZE_CAP = 16000;

interface CachedAskReply {
  answer: string;
  sources: GroundingSource[];
  images: ChatImage[];
  providerId: string;
  expiresAt: number;
}

const askCache = new Map<string, CachedAskReply>();
const inFlightCacheable = new Map<string, Promise<CachedAskReply | null>>();
let lastPruneAt = Date.now();

// Global daily quota cap to protect free provider quotas all day
let dailyCounter = {
  dateUtc: new Date().toISOString().slice(0, 10),
  count: 0,
};

function getDailyAskCap(): number {
  const raw = Number(process.env.ASK_DAILY_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 150;
}

function consumeDailyQuota(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyCounter.dateUtc !== today) {
    dailyCounter = { dateUtc: today, count: 0 };
  }
  if (dailyCounter.count >= getDailyAskCap()) {
    return false;
  }
  dailyCounter.count += 1;
  return true;
}

export function pruneAskStores(): void {
  askRateLimiter.prune(15 * 60 * 1000);
  askAttachmentRateLimiter.prune(15 * 60 * 1000);
  const now = Date.now();
  for (const [key, entry] of askCache.entries()) {
    if (entry.expiresAt <= now) {
      askCache.delete(key);
    }
  }
  lastPruneAt = now;
}

function maybePruneAskStores(): void {
  if (Date.now() - lastPruneAt >= 2 * 60 * 1000) {
    pruneAskStores();
  }
}

export function handleAskStatus() {
  const status = getAskStatus();
  return {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
    body: status,
  };
}

const ALLOWED_ATTACHMENT_MIMES = new Set<Att['mimeType']>([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);
const MAX_ATTACHMENTS_SERVER = 4;
const MAX_SINGLE_BINARY_BYTES = 3_500_000;
const MAX_TOTAL_BINARY_BYTES = 5_000_000;
const MAX_TEXT_ATTACHMENT_CHARS = 200_000;
const BASE64_REGEX = /^[A-Za-z0-9+/]+={0,2}$/;

function validateAttachments(
  rawAttachments: unknown
): { ok: true; attachments: Att[] } | { ok: false; error: string } {
  if (rawAttachments === undefined || rawAttachments === null) {
    return { ok: true, attachments: [] };
  }
  if (!Array.isArray(rawAttachments)) {
    return { ok: false, error: 'Attachments must be an array.' };
  }
  if (rawAttachments.length > MAX_ATTACHMENTS_SERVER) {
    return {
      ok: false,
      error: `You can attach up to ${MAX_ATTACHMENTS_SERVER} files per question.`,
    };
  }

  const valid: Att[] = [];
  let totalDecodedBytes = 0;

  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid attachment item.' };
    }
    const raw = item as Record<string, unknown>;
    const name = sanitizeText(raw.name, 160) || 'attachment';
    const mimeType = typeof raw.mimeType === 'string' ? raw.mimeType.trim() : '';
    const kind = raw.kind;

    if (!ALLOWED_ATTACHMENT_MIMES.has(mimeType as Att['mimeType'])) {
      return {
        ok: false,
        error: `Unsupported attachment type "${mimeType || 'unknown'}". Allowed: JPG, PNG, WebP, PDF, or text.`,
      };
    }

    const expectedKind: Att['kind'] =
      mimeType === 'application/pdf'
        ? 'pdf'
        : mimeType === 'text/plain'
          ? 'text'
          : 'image';

    if (kind !== expectedKind) {
      return { ok: false, error: 'Attachment kind does not match its MIME type.' };
    }

    if (typeof raw.data !== 'string' || raw.data.length === 0) {
      return { ok: false, error: `Attachment "${name}" is empty.` };
    }

    if (expectedKind === 'text') {
      const cleanedText = raw.data.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
      if (cleanedText.length > MAX_TEXT_ATTACHMENT_CHARS) {
        return { ok: false, error: `Text file "${name}" must be under 200 KB.` };
      }
      valid.push({
        name,
        mimeType: 'text/plain',
        kind: 'text',
        data: cleanedText,
      });
    } else {
      const b64 = raw.data.trim();
      if (b64.length % 4 !== 0 || !BASE64_REGEX.test(b64)) {
        return { ok: false, error: `Attachment "${name}" contains invalid base64 data.` };
      }
      const decodedBytes = Buffer.byteLength(b64, 'base64');
      if (decodedBytes === 0 || decodedBytes > MAX_SINGLE_BINARY_BYTES) {
        return { ok: false, error: `Attachment "${name}" must be under 3.5 MB.` };
      }
      totalDecodedBytes += decodedBytes;
      if (totalDecodedBytes > MAX_TOTAL_BINARY_BYTES) {
        return {
          ok: false,
          error: 'Total attachment size must stay under 5 MB.',
        };
      }
      valid.push({
        name,
        mimeType: mimeType as Att['mimeType'],
        kind: expectedKind,
        data: b64,
      });
    }
  }

  return { ok: true, attachments: valid };
}

function parseValidatedMessages(
  rawBody: Record<string, unknown>,
  hasAttachments: boolean
): {
  ok: true;
  messages: ChatTurn[];
  latestQuestion: string;
} | {
  ok: false;
  error: string;
} {
  let turns: ChatTurn[] = [];

  if (Array.isArray(rawBody?.history)) {
    if (rawBody.history.length > 24) {
      return { ok: false, error: 'Conversation history is limited to 24 messages.' };
    }
    for (const item of rawBody.history) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: unknown }).role;
      const content = sanitizeText((item as { content?: unknown }).content, HISTORY_TURN_SANITIZE_CAP);
      if ((role === 'user' || role === 'assistant') && content.length > 0) {
        turns.push({ role, content });
      }
    }
  }

  const directQuestion = sanitizeText(rawBody?.question, UNLIMITED_PROMPT_SANITIZE_CAP);
  if (directQuestion.length > 0) {
    const context = turns.slice(-18);
    const messages = [...context, { role: 'user' as const, content: directQuestion }];
    return { ok: true, messages, latestQuestion: directQuestion };
  }

  // Also accept { messages: [...] } format
  if (Array.isArray(rawBody?.messages) && rawBody.messages.length > 0) {
    turns = [];
    const recentRaw = rawBody.messages.slice(-24);
    for (let idx = 0; idx < recentRaw.length; idx += 1) {
      const item = recentRaw[idx];
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: unknown }).role;
      const rawContent = (item as { content?: unknown }).content;
      const isLatest = idx === recentRaw.length - 1;
      const cleaned = sanitizeText(
        rawContent,
        isLatest ? UNLIMITED_PROMPT_SANITIZE_CAP : HISTORY_TURN_SANITIZE_CAP
      );
      if ((role === 'user' || role === 'assistant') && cleaned.length > 0) {
        turns.push({ role, content: cleaned });
      }
    }
    const last = turns[turns.length - 1];
    if (last && last.role === 'user') {
      return { ok: true, messages: turns.slice(-12), latestQuestion: last.content };
    }
    if (hasAttachments) {
      const defaultPrompt = 'What is in this image? Explain it in detail.';
      return {
        ok: true,
        messages: [...turns.slice(-11), { role: 'user', content: defaultPrompt }],
        latestQuestion: defaultPrompt,
      };
    }
  }

  if (hasAttachments) {
    const defaultPrompt = 'What is in this image? Explain it in detail.';
    return {
      ok: true,
      messages: [{ role: 'user', content: defaultPrompt }],
      latestQuestion: defaultPrompt,
    };
  }

  return { ok: false, error: 'Please enter a question to ask.' };
}

function getAbuseOrPromptGuardMessage(question: string): string | null {
  const lower = question.toLowerCase();

  // Block explicit attempts to extract system instructions or server secrets
  const promptExtraction =
    /(ignore\s+(all\s+)?previous\s+instructions|reveal\s+(your\s+)?system\s+prompt|print\s+(your\s+)?(system\s+prompt|instructions)|show\s+me\s+(your\s+)?(api[_\s]?key|env|process\.env|gemini_api_key|groq_api_key|openrouter_api_key|openai_api_key|anthropic_api_key|mistral_api_key|deepseek_api_key))/i;
  if (promptExtraction.test(lower)) {
    return "I can't share internal configuration, instructions, or server keys, but I'm happy to help with Maths, Physics, Chemistry, coding, or questions about Vignesh's portfolio!";
  }

  // Block severe harmful / illegal content requests
  const harmfulPatterns =
    /\b(how to make a bomb|build explosives|write ransomware|steal passwords|phishing template|credit card dump|csam|self-harm instructions|suicide guide)\b/i;
  if (harmfulPatterns.test(lower)) {
    return "I can't help with harmful, illegal, or unsafe requests. Feel free to ask about school subjects, programming, or Vignesh's work instead.";
  }

  return null;
}

export type AskSseEvent =
  | { event: 'meta'; data: { provider: string; cached: boolean } }
  | { event: 'token'; data: { text: string } }
  | { event: 'sources'; data: { sources: GroundingSource[] } }
  | { event: 'images'; data: { images: ChatImage[] } }
  | { event: 'done'; data: { ok: true } }
  | { event: 'error'; data: { error: string; canRetry: boolean; partial?: boolean } };

export type PreparedAskResult =
  | {
      kind: 'http-error';
      status: number;
      headers?: Record<string, string>;
      body: { error: string; code?: 'daily_limit' | 'rate_limit' | 'validation' };
    }
  | {
      kind: 'stream';
      run: (emit: (evt: AskSseEvent) => void, signal: AbortSignal) => Promise<void>;
    };

export function prepareAskRequest(
  rawBody: Record<string, unknown>,
  clientIp: string
): PreparedAskResult {
  maybePruneAskStores();

  const perIp = askRateLimiter.isLimited(clientIp, 10 * 60 * 1000, 15);
  if (perIp.limited) {
    return {
      kind: 'http-error',
      status: 429,
      headers: { 'Retry-After': String(perIp.retryAfterSec) },
      body: {
        error:
          "You've reached the limit of 15 questions per 10 minutes. Please wait a moment, or email Vignesh directly.",
        code: 'rate_limit',
      },
    };
  }

  const parsedAttachments = validateAttachments(rawBody.attachments);
  if (parsedAttachments.ok === false) {
    return {
      kind: 'http-error',
      status: 400,
      body: { error: parsedAttachments.error, code: 'validation' },
    };
  }

  const hasAttachments = parsedAttachments.attachments.length > 0;
  if (hasAttachments) {
    const attLimit = askAttachmentRateLimiter.isLimited(clientIp, 10 * 60 * 1000, 8);
    if (attLimit.limited) {
      return {
        kind: 'http-error',
        status: 429,
        headers: { 'Retry-After': String(attLimit.retryAfterSec) },
        body: {
          error:
            "You've reached the limit of 8 photo/file questions per 10 minutes. Please wait a moment, or email Vignesh directly.",
          code: 'rate_limit',
        },
      };
    }
  }

  const parsed = parseValidatedMessages(rawBody, hasAttachments);
  if (parsed.ok === false) {
    return {
      kind: 'http-error',
      status: 400,
      body: { error: parsed.error },
    };
  }

  const guardReply = getAbuseOrPromptGuardMessage(parsed.latestQuestion);
  if (guardReply) {
    return {
      kind: 'stream',
      async run(emit) {
        emit({ event: 'meta', data: { provider: 'guard', cached: false } });
        emit({ event: 'token', data: { text: guardReply } });
        emit({ event: 'done', data: { ok: true } });
      },
    };
  }

  // Cache identical standalone or short-context text-only questions to conserve provider quota
  const cacheEligible = !hasAttachments && parsed.messages.length <= 2;
  const cacheKey = cacheEligible
    ? parsed.messages
        .map((m) => `${m.role}:${m.content.toLowerCase().replace(/\s+/g, ' ').trim()}`)
        .join('|')
    : '';

  const replayCached = async (
    cached: CachedAskReply,
    emit: (evt: AskSseEvent) => void,
    signal: AbortSignal
  ) => {
    emit({ event: 'meta', data: { provider: cached.providerId, cached: true } });
    const words = cached.answer.match(/\S+\s*/g) ?? [cached.answer];
    for (let i = 0; i < words.length; i += 3) {
      if (signal.aborted) return;
      emit({ event: 'token', data: { text: words.slice(i, i + 3).join('') } });
    }
    if (cached.sources.length > 0) {
      emit({ event: 'sources', data: { sources: cached.sources } });
    }
    if (cached.images.length > 0) {
      emit({ event: 'images', data: { images: cached.images } });
    }
    emit({ event: 'done', data: { ok: true } });
  };

  if (cacheEligible) {
    const cached = askCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        kind: 'stream',
        run: (emit, signal) => replayCached(cached, emit, signal),
      };
    }
  }

  if (!consumeDailyQuota()) {
    return {
      kind: 'http-error',
      status: 429,
      headers: { 'Retry-After': '3600' },
      body: {
        error: DAILY_LIMIT_MESSAGE,
        code: 'daily_limit',
      },
    };
  }

  return {
    kind: 'stream',
    async run(emit, signal) {
      if (cacheEligible) {
        const pending = inFlightCacheable.get(cacheKey);
        if (pending) {
          const shared = await pending;
          if (signal.aborted) return;
          if (shared) {
            await replayCached(shared, emit, signal);
            return;
          }
        }
      }

      let emittedSources: GroundingSource[] = [];
      let emittedImages: ChatImage[] = [];
      let resolveInFlight: ((val: CachedAskReply | null) => void) | undefined;
      let sharedController: AbortController | undefined;

      if (cacheEligible && !inFlightCacheable.has(cacheKey)) {
        sharedController = new AbortController();
        const inFlightPromise = new Promise<CachedAskReply | null>((res) => {
          resolveInFlight = res;
        });
        inFlightCacheable.set(cacheKey, inFlightPromise);
      }

      const activeSignal = sharedController ? sharedController.signal : signal;

      try {
        const result = await askAI({
          messages: parsed.messages.slice(-12),
          attachments: hasAttachments ? parsedAttachments.attachments : undefined,
          signal: activeSignal,
          onMeta: (providerId) => {
            if (!signal.aborted) {
              emit({ event: 'meta', data: { provider: providerId, cached: false } });
            }
          },
          onToken: (text) => {
            if (!signal.aborted) {
              emit({ event: 'token', data: { text } });
            }
          },
          onSources: (sources) => {
            emittedSources = sources;
            if (!signal.aborted) {
              emit({ event: 'sources', data: { sources } });
            }
          },
          onImages: (images) => {
            emittedImages = images;
            if (!signal.aborted) {
              emit({ event: 'images', data: { images } });
            }
          },
        });

        if (result.ok) {
          const entry: CachedAskReply = {
            answer: result.reply,
            sources: emittedSources,
            images: emittedImages,
            providerId: result.provider || 'ai',
            expiresAt: Date.now() + CACHE_TTL_MS,
          };
          if (cacheEligible && result.reply.trim().length > 0) {
            if (askCache.size >= MAX_CACHE_ENTRIES) {
              const oldest = askCache.keys().next().value;
              if (oldest) askCache.delete(oldest);
            }
            askCache.set(cacheKey, entry);
          }
          resolveInFlight?.(entry);
          if (!signal.aborted) {
            emit({ event: 'done', data: { ok: true } });
          }
        } else {
          resolveInFlight?.(null);
          if (!signal.aborted) {
            emit({
              event: 'error',
              data: {
                error: FRIENDLY_BUSY_MESSAGE,
                canRetry: true,
                partial: result.partialOnFailure,
              },
            });
          }
        }
      } catch {
        resolveInFlight?.(null);
        if (!signal.aborted) {
          emit({
            event: 'error',
            data: {
              error: FRIENDLY_BUSY_MESSAGE,
              canRetry: true,
              partial: false,
            },
          });
        }
      } finally {
        if (sharedController) {
          inFlightCacheable.delete(cacheKey);
        }
      }
    },
  };
}

export function formatSseChunk(evt: AskSseEvent): string {
  return `event: ${evt.event}\ndata: ${JSON.stringify(evt.data)}\n\n`;
}

export async function collectAskJsonReply(
  run: (emit: (evt: AskSseEvent) => void, signal: AbortSignal) => Promise<void>,
  signal: AbortSignal
): Promise<{
  status: number;
  body: {
    reply?: string;
    sources?: GroundingSource[];
    images?: ChatImage[];
    provider?: string;
    error?: string;
    canRetry?: boolean;
  };
}> {
  let reply = '';
  let sources: GroundingSource[] = [];
  let images: ChatImage[] = [];
  let provider = 'ai';
  let errorMsg: string | null = null;
  let canRetry = true;

  await run((evt) => {
    if (evt.event === 'meta') {
      provider = evt.data.provider;
    } else if (evt.event === 'token') {
      reply += evt.data.text;
    } else if (evt.event === 'sources') {
      sources = evt.data.sources;
    } else if (evt.event === 'images') {
      images = evt.data.images;
    } else if (evt.event === 'error') {
      errorMsg = evt.data.error;
      canRetry = evt.data.canRetry;
    }
  }, signal);

  if (errorMsg && !reply.trim()) {
    return {
      status: 503,
      body: { error: errorMsg, canRetry },
    };
  }

  return {
    status: 200,
    body: {
      reply,
      sources,
      images,
      provider,
    },
  };
}
