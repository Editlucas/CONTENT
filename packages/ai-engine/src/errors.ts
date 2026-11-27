export type AIErrorCode =
  | 'not_configured'
  | 'auth'
  | 'rate_limited'
  | 'bad_request'
  | 'model_not_found'
  | 'unavailable'
  | 'refused'
  | 'timeout'
  | 'invalid_output'
  | 'invalid_input';

const MESSAGES: Record<AIErrorCode, string> = {
  not_configured: 'Nenhum provedor de IA está configurado.',
  auth: 'A chave de API do provedor de IA é inválida ou foi revogada.',
  rate_limited: 'Limite de uso do provedor de IA atingido. Aguarde alguns minutos e tente novamente.',
  bad_request: 'O provedor de IA recusou a requisição.',
  model_not_found: 'O modelo de IA configurado não está disponível para esta chave.',
  unavailable: 'O provedor de IA está indisponível no momento. Tente novamente.',
  refused: 'O provedor de IA recusou gerar este conteúdo. Reformule o pedido.',
  timeout: 'A geração demorou demais. Tente novamente com um pedido mais curto.',
  invalid_output: 'A IA respondeu em um formato inesperado. Tente novamente.',
  invalid_input: 'Os dados do pedido são inválidos.',
};

/** Erro normalizado — mensagens seguras para o usuário, sem detalhes do provedor. */
export class AIError extends Error {
  constructor(
    readonly code: AIErrorCode,
    readonly retryable = false,
    readonly detail?: string,
  ) {
    super(MESSAGES[code]);
    this.name = 'AIError';
  }
}

/** Mapeia status HTTP comuns para códigos normalizados. */
export function errorFromStatus(status: number, detail?: string): AIError {
  if (status === 401 || status === 403) return new AIError('auth', false, detail);
  if (status === 404) return new AIError('model_not_found', false, detail);
  if (status === 408) return new AIError('timeout', true, detail);
  if (status === 429) return new AIError('rate_limited', true, detail);
  if (status >= 500) return new AIError('unavailable', true, detail);
  return new AIError('bad_request', false, detail);
}
