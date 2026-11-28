import process from 'node:process';
import { AIProvider, ProviderCallError, ProviderStreamParams } from './types.js';

function getAnthropicKey(): string | null {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key || key === 'MY_ANTHROPIC_API_KEY') return null;
  return key;
}

export const anthropicProvider: AIProvider = {
  id: 'anthropic',
  label: 'Claude',

  isConfigured() {
    return getAnthropicKey() !== null;
  },

  async streamReply({
    systemInstruction,
    messages,
    signal,
    onToken,
  }: ProviderStreamParams): Promise<void> {
    const apiKey = getAnthropicKey();
    if (!apiKey) {
      throw new ProviderCallError('Anthropic key not configured.', 'bad_key', false);
    }

    const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-haiku-latest';

    let response: globalThis.Response;
    try {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          temperature: 0.3,
          stream: true,
          system: systemInstruction,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
        signal,
      });
    } catch (err) {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw new ProviderCallError('Anthropic request timed out.', 'timeout', true);
      }
      throw new ProviderCallError('Anthropic network error.', 'upstream', true);
    }

    if (!response.ok || !response.body) {
      if (response.status === 401 || response.status === 403) {
        throw new ProviderCallError('Anthropic authentication failed.', 'bad_key', false);
      }
      if (response.status === 429 || response.status === 529) {
        throw new ProviderCallError('Anthropic quota/capacity reached.', 'quota', false);
      }
      throw new ProviderCallError(`Anthropic upstream HTTP ${response.status}.`, 'upstream', response.status >= 500);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;

          try {
            const parsed = JSON.parse(payload) as {
              type?: string;
              delta?: { type?: string; text?: string };
            };
            if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
              const text = parsed.delta.text;
              if (typeof text === 'string' && text.length > 0) {
                onToken(text);
              }
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }
    } catch (err) {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw new ProviderCallError('Anthropic stream timed out.', 'timeout', true);
      }
      throw new ProviderCallError('Anthropic stream interrupted.', 'upstream', true);
    } finally {
      reader.releaseLock();
    }
  },
};
