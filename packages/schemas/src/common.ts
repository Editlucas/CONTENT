import { z } from 'zod';

export const uuid = z.uuid({ message: 'Identificador inválido.' });

export const slug = z
  .string()
  .trim()
  .min(3, 'Use ao menos 3 caracteres.')
  .max(48, 'Use no máximo 48 caracteres.')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífens.');

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor hexadecimal inválida (ex.: #B8F52B).');

/** Converte um nome livre em slug válido. */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}
