import { createBrowserClient as createSsrBrowserClient } from '@supabase/ssr';
import type { Database } from './generated/database.types';
import { AUTH_COOKIE_NAME } from './constants';
import { publicSupabaseEnv, type PublicSupabaseEnv } from './env';

/** Cliente para componentes de navegador. Usa apenas a chave publishable; RLS se aplica. */
export function createBrowserClient(env: PublicSupabaseEnv) {
  const { url, publishableKey } = publicSupabaseEnv.parse(env);
  return createSsrBrowserClient<Database>(url, publishableKey, { cookieOptions: { name: AUTH_COOKIE_NAME } });
}
