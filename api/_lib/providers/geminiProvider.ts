import process from 'node:process';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  AIProvider,
  GroundingSource,
  isSafeHttpUrl,
  ProviderCallError,
  ProviderStreamParams,
} from './types.js';

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function classifyGeminiError(err: unknown): ProviderCallError {
  if (err instanceof ProviderCallError) return err;
  const status = (err as { status?: number })?.status;
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/abort|timed out|timeout/i.test(raw)) {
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

    const attempts: Array<{ model: string; useSearch: boolean }> = [
      { model: 'gemini-4-hydrogen', useSearch: true },
      { model: 'gemini-4-hydrogen', useSearch: false },
      { model: 'gemini-3.1-flash-lite', useSearch: false },
    ];

    let lastErr: unknown;

    for (const attempt of attempts) {
      if (signal.aborted) {
        throw new ProviderCallError('Request aborted.', 'timeout', false);
      }

      const seenUrls = new Set<string>();
      const collectedSources: GroundingSource[] = [];
      let emittedAny = false;

      try {
        const stream = await ai.models.generateContentStream({
          model: attempt.model,
          contents,
          config: {
            systemInstruction,
            ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
            ...(attempt.model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            abortSignal: signal,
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

        if (collectedSources.length > 0) {
          onSources(collectedSources.slice(0, 5));
        }
        return;
      } catch (err) {
        lastErr = err;

        if (emittedAny || signal.aborted) {
          throw classifyGeminiError(err);
        }

        const classified = classifyGeminiError(err);
        // If auth failed outright, no point trying another Gemini model with the same key
        if (classified.code === 'bad_key') {
          throw classified;
        }
        // Otherwise (e.g. grounding quota 429 or transient 503), try the next Gemini fallback
      }
    }

    throw classifyGeminiError(lastErr);
  },
};
