import { describe, expect, it } from 'vitest';
import { createCampaignSchema, inviteMemberSchema, signUpSchema, slugify, updatePasswordSchema } from './index';

describe('schemas', () => {
  it('rejeita senha fraca no cadastro', () => {
    const r = signUpSchema.safeParse({ fullName: 'Ana', email: 'a@b.com', password: 'abc' });
    expect(r.success).toBe(false);
  });
  it('aceita cadastro válido e normaliza e-mail', () => {
    const r = signUpSchema.parse({ fullName: 'Ana Lima', email: ' Ana@Exemplo.com ', password: 'Segura12345' });
    expect(r.email).toBe('ana@exemplo.com');
  });
  it('confirmação de senha deve coincidir', () => {
    expect(updatePasswordSchema.safeParse({ password: 'Segura12345', confirmPassword: 'x' }).success).toBe(false);
  });
  it('convite não permite papel owner', () => {
    expect(inviteMemberSchema.safeParse({ email: 'a@b.com', role: 'owner' }).success).toBe(false);
    expect(inviteMemberSchema.safeParse({ email: 'a@b.com', role: 'editor' }).success).toBe(true);
  });
  it('campanha valida intervalo de datas', () => {
    const base = { brandId: crypto.randomUUID(), name: 'Lançamento' };
    expect(createCampaignSchema.safeParse({ ...base, startsOn: '2026-05-10', endsOn: '2026-05-01' }).success).toBe(false);
  });
  it('slugify remove acentos e símbolos', () => {
    expect(slugify('Agência São João & Cia!')).toBe('agencia-sao-joao-cia');
  });
});
