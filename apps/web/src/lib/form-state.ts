import type { z } from 'zod';

/** Estado devolvido pelas Server Actions de formulário. */
export interface FormState {
  status: 'idle' | 'error' | 'success';
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Valores enviados, para repovoar o formulário após erro (nunca senhas). */
  values?: Record<string, string>;
}

export const initialFormState: FormState = { status: 'idle' };

export function fromZodError(error: z.ZodError, values?: Record<string, string>): FormState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { status: 'error', message: 'Revise os campos destacados.', fieldErrors, values };
}

export function formValues(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? '')]));
}
