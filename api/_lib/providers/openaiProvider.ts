import { createOpenAICompatibleProvider } from './openaiCompatibleProvider.js';

export const openaiProvider = createOpenAICompatibleProvider({
  id: 'openai',
  label: 'OpenAI',
  envKey: 'OPENAI_API_KEY',
  placeholderValue: 'MY_OPENAI_API_KEY',
  endpointUrl: 'https://api.openai.com/v1/chat/completions',
  modelEnvKey: 'OPENAI_MODEL',
  defaultModel: 'gpt-4o-mini',
});
