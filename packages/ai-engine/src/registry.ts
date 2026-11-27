import { AIError } from './errors';
import { AnthropicProvider } from './providers/anthropic';
import { GeminiProvider } from './providers/gemini';
import { OpenAICompatibleProvider } from './providers/openai-compatible';
import type { AIProvider, ProviderId } from './types';

/** Variáveis de ambiente do servidor (nunca expostas ao navegador). */
export interface AIEnv {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  OPENAI_COMPATIBLE_BASE_URL?: string;
  OPENAI_COMPATIBLE_API_KEY?: string;
}

export interface ProviderStatus {
  id: ProviderId;
  label: string;
  configured: boolean;
  free: boolean;
}

const configured = (env: AIEnv): Record<ProviderId, boolean> => ({
  gemini: Boolean(env.GEMINI_API_KEY),
  openai_compatible: Boolean(env.OPENAI_COMPATIBLE_BASE_URL && env.AI_MODEL),
  anthropic: Boolean(env.ANTHROPIC_API_KEY),
});

/** Situação de cada provedor (sem revelar chaves) — usada na interface. */
export function providerStatuses(env: AIEnv): ProviderStatus[] {
  const c = configured(env);
  return [
    { id: 'gemini', label: 'Google Gemini', configured: c.gemini, free: true },
    { id: 'openai_compatible', label: 'Compatível com OpenAI (Groq, OpenRouter...)', configured: c.openai_compatible, free: true },
    { id: 'anthropic', label: 'Anthropic Claude', configured: c.anthropic, free: false },
  ];
}

/**
 * Escolhe o provedor: AI_PROVIDER, se definido; senão o primeiro configurado,
 * priorizando os gratuitos. Retorna null quando nenhum está configurado —
 * nunca simula respostas.
 */
export function resolveProvider(env: AIEnv): AIProvider | null {
  const c = configured(env);
  const order: ProviderId[] = ['gemini', 'openai_compatible', 'anthropic'];
  const wanted = env.AI_PROVIDER as ProviderId | undefined;
  if (wanted && !order.includes(wanted)) throw new AIError('not_configured', false, `AI_PROVIDER inválido: ${wanted}`);
  const id = wanted ?? order.find((p) => c[p]);
  if (!id || !c[id]) return null;

  switch (id) {
    case 'gemini':
      return new GeminiProvider(env.GEMINI_API_KEY!, env.AI_MODEL || undefined);
    case 'openai_compatible':
      return new OpenAICompatibleProvider(env.OPENAI_COMPATIBLE_BASE_URL!, env.OPENAI_COMPATIBLE_API_KEY ?? '', env.AI_MODEL!);
    case 'anthropic':
      return new AnthropicProvider(env.ANTHROPIC_API_KEY!, env.AI_MODEL || undefined);
  }
}
