import { buildAskVigneshSystemInstruction } from '../../api/_lib/portfolioFacts.js';
import {
  getConfiguredProvidersStatus,
  runProviderChainStream,
} from '../../api/_lib/providers/chain.js';
import { AIProvider, ChatTurn, GroundingSource } from '../../api/_lib/providers/types.js';

export interface AskAIOptions {
  messages: ChatTurn[];
  signal: AbortSignal;
  onMeta?: (providerId: AIProvider['id']) => void;
  onToken?: (text: string) => void;
  onSources?: (sources: GroundingSource[]) => void;
}

export interface AskAIResult {
  ok: boolean;
  reply: string;
  provider?: AIProvider['id'];
  sources: GroundingSource[];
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

  const result = await runProviderChainStream({
    systemInstruction,
    messages: options.messages.slice(-10),
    clientSignal: options.signal,
    onMeta: options.onMeta,
    onToken: (text) => options.onToken?.(text),
    onSources: (sources) => options.onSources?.(sources),
  });

  return {
    ok: result.ok,
    reply: result.fullText,
    provider: result.providerId,
    sources: result.sources,
    partialOnFailure: result.partialOnFailure,
  };
}
