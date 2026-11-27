/** Contratos do AI Engine — independentes de fornecedor. */

export type ProviderId = 'gemini' | 'openai_compatible' | 'anthropic';

export interface ProviderRequest {
  /** Instruções do sistema (papel, regras, contexto da marca). */
  system: string;
  /** Mensagem do usuário (tarefa + dados delimitados). */
  prompt: string;
  /** JSON Schema da resposta esperada (subconjunto portável). */
  jsonSchema: Record<string, unknown>;
  maxOutputTokens: number;
}

export interface ProviderResponse {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AIProvider {
  readonly id: ProviderId;
  readonly label: string;
  readonly model: string;
  generate(request: ProviderRequest, signal?: AbortSignal): Promise<ProviderResponse>;
}

/** Contexto da marca injetado nos prompts. */
export interface BrandContext {
  name: string;
  description?: string | null;
  voiceTone?: string | null;
  audience?: string | null;
  pillars?: string[];
  doList?: string[];
  dontList?: string[];
  hashtags?: string[];
}
