import process from 'node:process';
import { AIProvider, ProviderCallError, ProviderStreamParams } from './types.js';

export interface OpenAICompatibleConfig {
  id: AIProvider['id'];
  label: string;
  envKey: string;
  placeholderValue: string;
  endpointUrl: string;
  modelEnvKey?: string;
  defaultModel: string;
  extraHeaders?: Record<string, string>;
}

export function createOpenAICompatibleProvider(config: OpenAICompatibleConfig): AIProvider {
  const getApiKey = (): string | null => {
    const key = process.env[config.envKey]?.trim();
    if (!key || key === config.placeholderValue) return null;
    return key;
  };

  return {
    id: config.id,
    label: config.label,

    isConfigured() {
      return getApiKey() !== null;
    },

    async streamReply({
      systemInstruction,
      messages,
      signal,
      onToken,
    }: ProviderStreamParams): Promise<void> {
      const apiKey = getApiKey();
      if (!apiKey) {
        throw new ProviderCallError(`${config.label} key not configured.`, 'bad_key', false);
      }

      const model =
        (config.modelEnvKey ? process.env[config.modelEnvKey]?.trim() : '') || config.defaultModel;

      let response: globalThis.Response;
      try {
        response = await fetch(config.endpointUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            ...config.extraHeaders,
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
          throw new ProviderCallError(`${config.label} request timed out.`, 'timeout', true);
        }
        throw new ProviderCallError(`${config.label} network error.`, 'upstream', true);
      }

      if (!response.ok || !response.body) {
        if (response.status === 401 || response.status === 403) {
          throw new ProviderCallError(`${config.label} authentication failed.`, 'bad_key', false);
        }
        if (response.status === 429) {
          throw new ProviderCallError(`${config.label} quota/rate limit reached.`, 'quota', false);
        }
        throw new ProviderCallError(
          `${config.label} upstream HTTP ${response.status}.`,
          'upstream',
          response.status >= 500
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') return;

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
      };

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            if (buffer.trim().length > 0) {
              processLine(buffer);
            }
            break;
          }
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            processLine(rawLine);
          }
        }
      } catch (err) {
        if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          throw new ProviderCallError(`${config.label} stream timed out.`, 'timeout', true);
        }
        throw new ProviderCallError(`${config.label} stream interrupted.`, 'upstream', true);
      } finally {
        reader.releaseLock();
      }
    },
  };
}
