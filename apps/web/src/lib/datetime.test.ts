import { describe, expect, it } from 'vitest';
import { isoToZonedLocal, monthGrid, monthRangeIso, shiftMonth, zonedLocalToIso } from './datetime';

describe('datetime', () => {
  it('converte horário local de São Paulo (UTC-3) para UTC', () => {
    expect(zonedLocalToIso('2026-11-28T10:00', 'America/Sao_Paulo')).toBe('2026-11-28T13:00:00.000Z');
  });
  it('ida e volta preservam o valor', () => {
    // 02:30 não existe em NY no início do horário de verão: avança para 03:30.
    const gap = zonedLocalToIso('2026-03-08T02:30', 'America/New_York')!;
    expect(isoToZonedLocal(gap, 'America/New_York')).toBe('2026-03-08T03:30');
    // 01:30 ocorre duas vezes no fim do horário de verão: qualquer uma é válida.
    const overlap = zonedLocalToIso('2026-11-01T01:30', 'America/New_York')!;
    expect(isoToZonedLocal(overlap, 'America/New_York')).toBe('2026-11-01T01:30');
    expect(isoToZonedLocal('2026-07-01T12:00:00Z', 'Europe/Lisbon')).toBe('2026-07-01T13:00');
  });
  it('rejeita entradas inválidas', () => {
    expect(zonedLocalToIso('28/11/2026 10:00', 'America/Sao_Paulo')).toBeNull();
  });
  it('grade de novembro/2026 começa no domingo 1º', () => {
    const grid = monthGrid('2026-11');
    expect(grid[0]).toEqual({ key: '2026-11-01', day: 1, inMonth: true });
    expect(grid.length % 7).toBe(0);
    expect(grid.filter((d) => d.inMonth)).toHaveLength(30);
  });
  it('intervalo do mês cobre a grade no fuso', () => {
    const r = monthRangeIso('2026-11', 'America/Sao_Paulo');
    expect(r.from).toBe('2026-11-01T03:00:00.000Z');
  });
  it('navega entre meses e anos', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
});
