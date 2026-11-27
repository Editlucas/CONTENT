import { describe, expect, it } from 'vitest';
import { formatRelative, greeting } from './format';

describe('format', () => {
  it('saudação respeita o fuso horário', () => {
    const d = new Date('2026-05-10T12:00:00Z'); // 09:00 em São Paulo
    expect(greeting('America/Sao_Paulo', d)).toBe('Bom dia');
    expect(greeting('Asia/Tokyo', d)).toBe('Boa noite');
  });
  it('tempo relativo em português', () => {
    const now = Date.parse('2026-05-10T12:00:00Z');
    expect(formatRelative('2026-05-10T10:00:00Z', now)).toBe('há 2 horas');
    expect(formatRelative('2026-05-12T12:00:00Z', now)).toBe('depois de amanhã');
  });
});
