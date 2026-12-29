import process from 'node:process';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  AIProvider,
  ChatTurn,
  GroundingSource,
  isSafeHttpUrl,
  ProviderCallError,
  ProviderStreamParams,
} from './types.js';

function getGeminiApiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

// Cooldown circuit-breakers so failing endpoints don't stall 1000+ users on every request
let searchCooldownUntil = 0;
let hydrogenCooldownUntil = 0;

const SEARCH_COOLDOWN_MS = 10 * 60 * 1000;
const HYDROGEN_COOLDOWN_MS = 3 * 60 * 1000;

export function resetGeminiCooldownsForTests(): void {
  searchCooldownUntil = 0;
  hydrogenCooldownUntil = 0;
}

const AUTHORITATIVE_DOMAINS = [
  'wikipedia.org',
  'wikidata.org',
  'britannica.com',
  'pubmed.ncbi.nlm.nih.gov',
  'mayoclinic.org',
  'my.clevelandclinic.org',
  'arxiv.org',
  'semanticscholar.org',
  'docs.python.org',
  'developer.mozilla.org',
  'learn.microsoft.com',
  'cloud.google.com',
  'stackoverflow.com',
  'github.com',
  'reuters.com',
  'apnews.com',
  'investopedia.com',
  'sec.gov',
  'data.worldbank.org',
  'stackexchange.com',
  'reddit.com',
  'quora.com',
];

function getSourceAuthorityRank(url: string): number {
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (let i = 0; i < AUTHORITATIVE_DOMAINS.length; i += 1) {
      const domain = AUTHORITATIVE_DOMAINS[i];
      if (host === domain || host.endsWith(`.${domain}`)) {
        return i;
      }
    }
  } catch {
    // Ignore malformed URLs
  }
  return AUTHORITATIVE_DOMAINS.length;
}

function shouldUseWebSearch(messages: ChatTurn[]): boolean {
  const latest = (messages[messages.length - 1]?.content ?? '').trim().toLowerCase();
  if (!latest || latest.length < 4) return false;

  // Skip external web search for simple greetings, developer identity, or Vignesh portfolio questions
  if (
    /^(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank you|ok|okay)[!.\s]*$/i.test(
      latest
    ) ||
    /\b(who\s+(developed|built|created|made)\s+you|who\s+is\s+vignesh|vignesh\s+nalla|contact\s+vignesh|vignesh'?s\s+(founder|studio|story|gallery|contact|email|github|instagram|website))\b/i.test(
      latest
    )
  ) {
    return false;
  }

  return true;
}

function estimateQuestionBudget(
  messages: ChatTurn[],
  useSearch: boolean
): {
  hydrogenTimeoutMs: number;
  liteTimeoutMs: number;
  thinkingLevel: ThinkingLevel;
} {
  const latest = messages[messages.length - 1]?.content ?? '';
  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  const isComplex =
    latest.length > 260 ||
    totalChars > 1200 ||
    useSearch ||
    /\b(explain|structure|anatomy|step by step|steps|proof|derive|derivation|solve|equation|compare|difference|essay|detailed|thorough|code|program|debug|algorithm|python|java|javascript|typescript|react|physics|chemistry|calculus|integral)\b/i.test(
      latest
    );

  if (latest.length > 900 || totalChars > 3000) {
    return {
      hydrogenTimeoutMs: 65000,
      liteTimeoutMs: 45000,
      thinkingLevel: ThinkingLevel.MEDIUM,
    };
  }

  if (isComplex) {
    return {
      hydrogenTimeoutMs: 45000,
      liteTimeoutMs: 32000,
      thinkingLevel: ThinkingLevel.MEDIUM,
    };
  }

  return {
    hydrogenTimeoutMs: 22000,
    liteTimeoutMs: 20000,
    thinkingLevel: ThinkingLevel.LOW,
  };
}

function createAttemptSignal(
  parentSignal: AbortSignal,
  timeoutMs: number
): { signal: AbortSignal; timedOut: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let didTimeout = false;

  const onParentAbort = () => controller.abort();
  if (parentSignal.aborted) {
    controller.abort();
  } else {
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
  }

  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    timedOut: () => didTimeout,
    cleanup: () => {
      clearTimeout(timer);
      parentSignal.removeEventListener('abort', onParentAbort);
    },
  };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

function classifyGeminiError(err: unknown, timedOut = false): ProviderCallError {
  if (err instanceof ProviderCallError) return err;
  const status = (err as { status?: number })?.status;
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (timedOut || /abort|timed out|timeout/i.test(raw)) {
    return new ProviderCallError('Gemini request timed out.', 'timeout', true);
  }
  if (
    status === 401 ||
    status === 403 ||
    /401|403|API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED/i.test(raw)
  ) {
    return new ProviderCallError('Gemini authentication error.', 'bad_key', false);
  }
  if (status === 429 || /429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return new ProviderCallError('Gemini quota reached.', 'quota', false);
  }
  return new ProviderCallError('Gemini upstream error.', 'upstream', true);
}

export const geminiProvider: AIProvider = {
  id: 'gemini',
  label: 'Gemini',

  isConfigured() {
    return getGeminiApiKey() !== null;
  },

  async streamReply({
    systemInstruction,
    messages,
    signal,
    onToken,
    onSources,
  }: ProviderStreamParams): Promise<void> {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      throw new ProviderCallError('Gemini key not configured.', 'bad_key', false);
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const now = Date.now();
    const wantSearch = shouldUseWebSearch(messages) && now >= searchCooldownUntil;
    const allowHydrogen = now >= hydrogenCooldownUntil;
    const budget = estimateQuestionBudget(messages, wantSearch);

    const attempts: Array<{ model: string; useSearch: boolean; timeoutMs: number }> = [];
    if (allowHydrogen) {
      if (wantSearch) {
        attempts.push({
          model: 'gemini-4-hydrogen',
          useSearch: true,
          timeoutMs: budget.hydrogenTimeoutMs,
        });
      }
      attempts.push({
        model: 'gemini-4-hydrogen',
        useSearch: false,
        timeoutMs: budget.hydrogenTimeoutMs,
      });
    }
    // Include fast, high-throughput fallback + one quick retry on transient blips
    attempts.push({
      model: 'gemini-3.1-flash-lite',
      useSearch: false,
      timeoutMs: budget.liteTimeoutMs,
    });
    attempts.push({
      model: 'gemini-3.1-flash-lite',
      useSearch: false,
      timeoutMs: budget.liteTimeoutMs,
    });

    let lastErr: unknown;

    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      if (signal.aborted) {
        throw new ProviderCallError('Request aborted.', 'timeout', false);
      }

      // Brief jittered backoff before retrying the same fallback model
      if (i > 0 && attempts[i - 1].model === attempt.model) {
        await sleep(350 + Math.floor(Math.random() * 300), signal);
        if (signal.aborted) {
          throw new ProviderCallError('Request aborted.', 'timeout', false);
        }
      }

      const seenUrls = new Set<string>();
      const collectedSources: GroundingSource[] = [];
      let emittedAny = false;
      const scoped = createAttemptSignal(signal, attempt.timeoutMs);

      try {
        const stream = await ai.models.generateContentStream({
          model: attempt.model,
          contents,
          config: {
            systemInstruction,
            ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
            ...(attempt.model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: budget.thinkingLevel } }
              : {}),
            abortSignal: scoped.signal,
          },
        });

        for await (const chunk of stream) {
          if (signal.aborted) {
            throw new ProviderCallError('Request aborted.', 'timeout', false);
          }

          const text = chunk.text;
          if (text) {
            emittedAny = true;
            onToken(text);
          }

          if (attempt.useSearch) {
            const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (Array.isArray(groundingChunks)) {
              for (const item of groundingChunks) {
                const uri = item?.web?.uri;
                const title = item?.web?.title;
                if (isSafeHttpUrl(uri) && !seenUrls.has(uri)) {
                  seenUrls.add(uri);
                  collectedSources.push({
                    title:
                      typeof title === 'string' && title.trim() ? title.trim().slice(0, 120) : uri,
                    url: uri,
                  });
                }
              }
            }
          }
        }

        scoped.cleanup();
        if (collectedSources.length > 0) {
          const prioritized = [...collectedSources].sort(
            (a, b) => getSourceAuthorityRank(a.url) - getSourceAuthorityRank(b.url)
          );
          onSources(prioritized.slice(0, 6));
        }
        return;
      } catch (err) {
        const didTimeout = scoped.timedOut();
        scoped.cleanup();
        lastErr = err;

        if (emittedAny || signal.aborted) {
          throw classifyGeminiError(err, didTimeout);
        }

        const classified = classifyGeminiError(err, didTimeout);
        if (classified.code === 'bad_key') {
          throw classified;
        }

        // Trip short cooldowns so thousands of visitors route immediately to working models
        if (attempt.useSearch && classified.code === 'quota') {
          searchCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
        } else if (
          attempt.model === 'gemini-4-hydrogen' &&
          (classified.code === 'quota' || classified.code === 'timeout' || classified.code === 'upstream')
        ) {
          hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
        }
      }
    }

    throw classifyGeminiError(lastErr);
  },
};
