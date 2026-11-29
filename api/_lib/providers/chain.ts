import { anthropicProvider } from './anthropicProvider.js';
import {
  deepseekProvider,
  groqProvider,
  mistralProvider,
  openrouterProvider,
} from './extraProviders.js';
import { geminiProvider } from './geminiProvider.js';
import { openaiProvider } from './openaiProvider.js';
import { AIProvider, ChatTurn, GroundingSource, ProviderCallError } from './types.js';

const PROVIDERS: readonly AIProvider[] = [
  geminiProvider,
  groqProvider,
  openrouterProvider,
  openaiProvider,
  anthropicProvider,
  mistralProvider,
  deepseekProvider,
];

function estimateChainTimeoutMs(messages: ChatTurn[]): number {
  const latest = messages[messages.length - 1]?.content ?? '';
  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  if (latest.length > 900 || totalChars > 3000) return 90000;
  if (
    latest.length > 260 ||
    totalChars > 1200 ||
    /\b(explain|structure|anatomy|step by step|proof|derive|solve|detailed|code|python|java|physics|chemistry)\b/i.test(
      latest
    )
  ) {
    return 65000;
  }
  return 38000;
}

const RETRY_BACKOFF_MS = 350;

export function getConfiguredProvidersStatus(): {
  configured: string[];
  providers: {
    gemini: boolean;
    groq: boolean;
    openrouter: boolean;
    openai: boolean;
    anthropic: boolean;
    mistral: boolean;
    deepseek: boolean;
  };
  anyConfigured: boolean;
} {
  const status = {
    gemini: geminiProvider.isConfigured(),
    groq: groqProvider.isConfigured(),
    openrouter: openrouterProvider.isConfigured(),
    openai: openaiProvider.isConfigured(),
    anthropic: anthropicProvider.isConfigured(),
    mistral: mistralProvider.isConfigured(),
    deepseek: deepseekProvider.isConfigured(),
  };
  const configured = PROVIDERS.filter((p) => p.isConfigured()).map((p) => p.label);
  return {
    configured,
    providers: status,
    anyConfigured: configured.length > 0,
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

export interface ChainStreamResult {
  ok: boolean;
  providerId?: AIProvider['id'];
  fullText: string;
  sources: GroundingSource[];
  partialOnFailure: boolean;
}

export async function runProviderChainStream(options: {
  systemInstruction: string;
  messages: ChatTurn[];
  clientSignal: AbortSignal;
  timeoutMs?: number;
  providersOverride?: readonly AIProvider[];
  onMeta?: (providerId: AIProvider['id']) => void;
  onToken: (text: string) => void;
  onSources: (sources: GroundingSource[]) => void;
}): Promise<ChainStreamResult> {
  const activeProviders = (options.providersOverride ?? PROVIDERS).filter((p) => p.isConfigured());
  const timeoutMs = options.timeoutMs ?? estimateChainTimeoutMs(options.messages);

  if (activeProviders.length === 0) {
    return {
      ok: false,
      fullText: '',
      sources: [],
      partialOnFailure: false,
    };
  }

  for (const provider of activeProviders) {
    if (options.clientSignal.aborted) {
      return { ok: false, fullText: '', sources: [], partialOnFailure: false };
    }

    // Up to 2 attempts per provider (1 initial + 1 retry with backoff if no tokens emitted)
    for (let attempt = 0; attempt < 2; attempt++) {
      if (options.clientSignal.aborted) {
        return { ok: false, fullText: '', sources: [], partialOnFailure: false };
      }

      const attemptController = new AbortController();
      let timedOut = false;

      const onClientAbort = () => attemptController.abort();
      options.clientSignal.addEventListener('abort', onClientAbort, { once: true });

      const timeoutHandle = setTimeout(() => {
        timedOut = true;
        attemptController.abort();
      }, timeoutMs);

      let emittedAnyToken = false;
      let providerFullText = '';
      let providerSources: GroundingSource[] = [];

      try {
        await provider.streamReply({
          systemInstruction: options.systemInstruction,
          messages: options.messages,
          signal: attemptController.signal,
          onToken: (chunk) => {
            if (!emittedAnyToken) {
              emittedAnyToken = true;
              options.onMeta?.(provider.id);
            }
            providerFullText += chunk;
            options.onToken(chunk);
          },
          onSources: (sources) => {
            providerSources = sources;
            options.onSources(sources);
          },
        });

        clearTimeout(timeoutHandle);
        options.clientSignal.removeEventListener('abort', onClientAbort);

        if (providerFullText.trim().length > 0) {
          return {
            ok: true,
            providerId: provider.id,
            fullText: providerFullText,
            sources: providerSources,
            partialOnFailure: false,
          };
        }

        // Empty response with no tokens: retry once or move to next provider
        if (attempt === 0) {
          await sleep(RETRY_BACKOFF_MS, options.clientSignal);
          continue;
        }
        break;
      } catch (err) {
        clearTimeout(timeoutHandle);
        options.clientSignal.removeEventListener('abort', onClientAbort);

        if (options.clientSignal.aborted) {
          return {
            ok: false,
            providerId: provider.id,
            fullText: providerFullText,
            sources: providerSources,
            partialOnFailure: emittedAnyToken,
          };
        }

        // If stream already emitted tokens mid-answer, report partial failure without splicing another provider's text
        if (emittedAnyToken) {
          return {
            ok: false,
            providerId: provider.id,
            fullText: providerFullText,
            sources: providerSources,
            partialOnFailure: true,
          };
        }

        const classified =
          err instanceof ProviderCallError
            ? err
            : timedOut
              ? new ProviderCallError('Provider timeout.', 'timeout', true)
              : new ProviderCallError('Provider error.', 'upstream', true);

        if (classified.retryable && attempt === 0) {
          await sleep(RETRY_BACKOFF_MS, options.clientSignal);
          continue;
        }
        break;
      }
    }
  }

  return {
    ok: false,
    fullText: '',
    sources: [],
    partialOnFailure: false,
  };
}
