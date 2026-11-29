import { fetchEducationalImages } from '../../api/_lib/imageSearch.js';
import { buildAskVigneshSystemInstruction } from '../../api/_lib/portfolioFacts.js';
import {
  getConfiguredProvidersStatus,
  runProviderChainStream,
} from '../../api/_lib/providers/chain.js';
import {
  AIProvider,
  ChatImage,
  ChatTurn,
  GroundingSource,
} from '../../api/_lib/providers/types.js';

export interface AskAIOptions {
  messages: ChatTurn[];
  signal: AbortSignal;
  onMeta?: (providerId: AIProvider['id']) => void;
  onToken?: (text: string) => void;
  onSources?: (sources: GroundingSource[]) => void;
  onImages?: (images: ChatImage[]) => void;
}

export interface AskAIResult {
  ok: boolean;
  reply: string;
  provider?: AIProvider['id'];
  sources: GroundingSource[];
  images: ChatImage[];
  partialOnFailure: boolean;
}

export function getAskStatus() {
  return getConfiguredProvidersStatus();
}

/**
 * Server-side multi-provider AI runner with automatic failover:
 * Gemini (free) -> Groq (free) -> OpenRouter (free) -> OpenAI -> Claude -> Mistral -> DeepSeek.
 */
export async function askAI(options: AskAIOptions): Promise<AskAIResult> {
  const systemInstruction = buildAskVigneshSystemInstruction();
  const recentMessages = options.messages.slice(-12);
  const latestQuestion = recentMessages[recentMessages.length - 1]?.content ?? '';

  let collectedSources: GroundingSource[] = [];

  // Start educational diagram/image discovery early so visual answers feel fast
  const initialImagePromise = fetchEducationalImages(latestQuestion, [], options.signal).catch(
    () => [] as ChatImage[]
  );

  const result = await runProviderChainStream({
    systemInstruction,
    messages: recentMessages,
    clientSignal: options.signal,
    onMeta: options.onMeta,
    onToken: (text) => options.onToken?.(text),
    onSources: (sources) => {
      collectedSources = sources;
      options.onSources?.(sources);
    },
  });

  let images: ChatImage[] = [];
  if (result.ok && !options.signal.aborted) {
    images = await initialImagePromise;
    // If web grounding returned external websites and we don't yet have 4 images, enrich from grounded sites
    if (collectedSources.length > 0 && images.length < 4 && !options.signal.aborted) {
      const groundedEnriched = await fetchEducationalImages(
        latestQuestion,
        collectedSources,
        options.signal
      ).catch(() => [] as ChatImage[]);
      if (groundedEnriched.length > images.length) {
        images = groundedEnriched;
      }
    }
    if (images.length > 0 && !options.signal.aborted) {
      options.onImages?.(images);
    }
  }

  return {
    ok: result.ok,
    reply: result.fullText,
    provider: result.providerId,
    sources: result.sources,
    images,
    partialOnFailure: result.partialOnFailure,
  };
}
