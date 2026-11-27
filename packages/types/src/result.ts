/** Resultado explícito para operações que podem falhar sem lançar exceção. */
export type Result<T, E = AppError> = { ok: true; data: T } | { ok: false; error: E };

export interface AppError {
  code: string;
  message: string;
  /** Detalhes seguros para exibição/log — nunca incluir segredos. */
  details?: Record<string, unknown>;
}

export const ok = <T>(data: T): Result<T, never> => ({ ok: true, data });
export const err = <E extends AppError>(error: E): Result<never, E> => ({ ok: false, error });
