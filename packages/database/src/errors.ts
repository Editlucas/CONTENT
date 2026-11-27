import type { AppError } from '@content-os/types';

export interface PostgresErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

/**
 * Converte erros do PostgREST/Postgres em AppError seguro para a UI.
 * Mensagens das RPCs (P0001/P0002/22023/42501) já são escritas para o usuário.
 */
export function toAppError(error: PostgresErrorLike | null | undefined): AppError {
  if (!error) return { code: 'unknown', message: 'Erro inesperado. Tente novamente.' };
  switch (error.code) {
    case '42501':
      return { code: 'forbidden', message: friendly(error.message) ?? 'Você não tem permissão para esta ação.' };
    case 'P0002':
      return { code: 'not_found', message: friendly(error.message) ?? 'Registro não encontrado.' };
    case '23505':
      return { code: 'conflict', message: friendly(error.message) ?? 'Este registro já existe.' };
    case 'P0001':
    case '22023':
      return { code: 'invalid', message: error.message ?? 'Operação inválida.' };
    case '23514':
      return { code: 'invalid', message: 'Algum dado está fora do formato permitido.' };
    default:
      return { code: 'unknown', message: 'Erro inesperado. Tente novamente.' };
  }
}

/** Usa a mensagem do banco apenas se for uma das nossas (em português, sem detalhes internos). */
function friendly(message?: string): string | undefined {
  if (!message) return undefined;
  if (/row-level security|permission denied|duplicate key|violates/i.test(message)) return undefined;
  return message;
}
