import process from 'node:process';
import { AIProvider, ProviderCallError, ProviderStreamParams } from './types.js';

function getOpenAiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || key === 'MY_OPENAI_API_KEY') return null;
  return key;
}

export const openaiProvider: AIProvider = {
  id: 'openai',
  label: 'OpenAI',

  isConfigured() {
    return getOpenAiKey() !== null;
  },

  async streamReply({
    systemInstruction,
    messages,
    signal,
    onToken,
  }: ProviderStreamParams): Promise<void> {
    const apiKey = getOpenAiKey();
    if (!apiKey) {
      throw new ProviderCallError('OpenAI key not configured.', 'bad_key', false);
    }

    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

    let response: globalThis.Response;
    try {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          stream: true,
          messages: [
            { role: 'system', content: systemInstruction },
            ...messages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
        signal,
      });
    } catch (err) {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw new ProviderCallError('OpenAI request timed out.', 'timeout', true);
      }
      throw new ProviderCallError('OpenAI network error.', 'upstream', true);
    }

    if (!response.ok || !response.body) {
      if (response.status === 401 || response.status === 403) {
        throw new ProviderCallError('OpenAI authentication failed.', 'bad_key', false);
      }
      if (response.status === 429) {
        throw new ProviderCallError('OpenAI quota/rate limit reached.', 'quota', false);
      }
      throw new ProviderCallError(`OpenAI upstream HTTP ${response.status}.`, 'upstream', response.status >= 500);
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
          if (!payload || payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const text = parsed.choices?.[0]?.delta?.content;
            if (typeof text === 'string' && text.length > 0) {
              onToken(text);
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }
    } catch (err) {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw new ProviderCallError('OpenAI stream timed out.', 'timeout', true);
      }
      throw new ProviderCallError('OpenAI stream interrupted.', 'upstream', true);
    } finally {
      reader.releaseLock();
    }
  },
};
