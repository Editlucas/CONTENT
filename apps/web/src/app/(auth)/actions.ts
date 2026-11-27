'use server';

import { redirect } from 'next/navigation';
import { forgotPasswordSchema, signInSchema, signUpSchema, updatePasswordSchema } from '@content-os/schemas';
import { getSiteUrl } from '@/lib/env';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';
import { safeNextPath } from '@/lib/safe-redirect';
import { createClient } from '@/lib/supabase/server';

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, ['email']);
  const parsed = signInSchema.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return fromZodError(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Mensagem genérica: não revela se o e-mail existe.
    const message =
      error.code === 'email_not_confirmed'
        ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
        : error.status === 429
          ? 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
          : 'E-mail ou senha incorretos.';
    return { status: 'error', message, values };
  }
  redirect(safeNextPath(formData.get('next')));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, ['fullName', 'email']);
  const parsed = signUpSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return fromZodError(parsed.error, values);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) {
    const message =
      error.code === 'weak_password'
        ? 'Escolha uma senha mais forte.'
        : error.status === 429
          ? 'Muitas tentativas. Aguarde alguns minutos.'
          : 'Não foi possível criar sua conta. Tente novamente.';
    return { status: 'error', message, values };
  }
  // Com confirmação de e-mail ativa, não há sessão até o usuário clicar no link.
  if (data.session) redirect('/onboarding');
  return {
    status: 'success',
    message: `Enviamos um link de confirmação para ${parsed.data.email}. Abra-o para ativar sua conta.`,
  };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, ['email']);
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) return fromZodError(parsed.error, values);

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });
  // Resposta idêntica exista ou não a conta (evita enumeração de usuários).
  return {
    status: 'success',
    message: 'Se houver uma conta com este e-mail, você receberá um link para redefinir a senha.',
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return { status: 'error', message: 'O link expirou. Solicite uma nova redefinição de senha.' };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message =
      error.code === 'same_password'
        ? 'A nova senha precisa ser diferente da anterior.'
        : error.code === 'reauthentication_needed'
          ? 'Por segurança, solicite um novo link de redefinição.'
          : 'Não foi possível atualizar a senha.';
    return { status: 'error', message };
  }
  redirect('/?password=updated');
}
