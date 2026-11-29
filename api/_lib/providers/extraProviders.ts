import { createOpenAICompatibleProvider } from './openaiCompatibleProvider.js';

export const groqProvider = createOpenAICompatibleProvider({
  id: 'groq',
  label: 'Groq',
  envKey: 'GROQ_API_KEY',
  placeholderValue: 'MY_GROQ_API_KEY',
  endpointUrl: 'https://api.groq.com/openai/v1/chat/completions',
  modelEnvKey: 'GROQ_MODEL',
  defaultModel: 'llama-3.3-70b-versatile',
});

export const openrouterProvider = createOpenAICompatibleProvider({
  id: 'openrouter',
  label: 'OpenRouter',
  envKey: 'OPENROUTER_API_KEY',
  placeholderValue: 'MY_OPENROUTER_API_KEY',
  endpointUrl: 'https://openrouter.ai/api/v1/chat/completions',
  modelEnvKey: 'OPENROUTER_MODEL',
  defaultModel: 'openrouter/free',
  extraHeaders: {
    'HTTP-Referer': 'https://vigneshnalla.vercel.app',
    'X-Title': 'Ask Vignesh',
  },
});

export const mistralProvider = createOpenAICompatibleProvider({
  id: 'mistral',
  label: 'Mistral',
  envKey: 'MISTRAL_API_KEY',
  placeholderValue: 'MY_MISTRAL_API_KEY',
  endpointUrl: 'https://api.mistral.ai/v1/chat/completions',
  modelEnvKey: 'MISTRAL_MODEL',
  defaultModel: 'mistral-small-latest',
});

export const deepseekProvider = createOpenAICompatibleProvider({
  id: 'deepseek',
  label: 'DeepSeek',
  envKey: 'DEEPSEEK_API_KEY',
  placeholderValue: 'MY_DEEPSEEK_API_KEY',
  endpointUrl: 'https://api.deepseek.com/chat/completions',
  modelEnvKey: 'DEEPSEEK_MODEL',
  defaultModel: 'deepseek-chat',
});
