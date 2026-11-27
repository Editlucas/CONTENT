import { describe, expect, it } from 'vitest';
import { toAppError } from './errors';

describe('toAppError', () => {
  it('não vaza mensagens internas do Postgres', () => {
    const e = toAppError({ code: '42501', message: 'new row violates row-level security policy for table "brands"' });
    expect(e).toEqual({ code: 'forbidden', message: 'Você não tem permissão para esta ação.' });
  });
  it('repassa mensagens das RPCs', () => {
    expect(toAppError({ code: 'P0001', message: 'Somente conteúdo aprovado pode ser agendado.' }).message).toBe(
      'Somente conteúdo aprovado pode ser agendado.',
    );
  });
  it('trata erro desconhecido', () => {
    expect(toAppError({ code: 'XX000', message: 'internal' }).code).toBe('unknown');
  });
});
