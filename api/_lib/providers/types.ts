export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface ChatImage {
  url: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
}

export interface ProviderStreamParams {
  systemInstruction: string;
  messages: ChatTurn[];
  signal: AbortSignal;
  onToken: (text: string) => void;
  onSources: (sources: GroundingSource[]) => void;
}

export interface AIProvider {
  id: 'gemini' | 'groq' | 'openai' | 'anthropic' | 'openrouter' | 'mistral' | 'deepseek';
  label: string;
  isConfigured: () => boolean;
  streamReply: (params: ProviderStreamParams) => Promise<void>;
}

export class ProviderCallError extends Error {
  readonly code: 'bad_key' | 'quota' | 'timeout' | 'upstream';
  readonly retryable: boolean;

  constructor(
    message: string,
    code: 'bad_key' | 'quota' | 'timeout' | 'upstream',
    retryable: boolean
  ) {
    super(message);
    this.name = 'ProviderCallError';
    this.code = code;
    this.retryable = retryable;
  }
}

export function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
