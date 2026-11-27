import 'server-only';
import { providerStatuses, resolveProvider, type AIEnv } from '@content-os/ai-engine';

function env(): AIEnv {
  return {
    AI_PROVIDER: process.env.AI_PROVIDER,
    AI_MODEL: process.env.AI_MODEL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    OPENAI_COMPATIBLE_BASE_URL: process.env.OPENAI_COMPATIBLE_BASE_URL,
    OPENAI_COMPATIBLE_API_KEY: process.env.OPENAI_COMPATIBLE_API_KEY,
  };
}

export const getAIProvider = () => resolveProvider(env());
export const getAIProviderStatuses = () => providerStatuses(env());
