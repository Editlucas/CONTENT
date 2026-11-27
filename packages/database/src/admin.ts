import { createClient } from '@supabase/supabase-js';
import type { Database } from './generated/database.types';
import { secretSupabaseEnv, type SecretSupabaseEnv } from './env';

/**
 * Cliente com a chave SECRETA (ignora RLS). Uso exclusivo em servidor/worker,
 * SEMPRE após verificar a permissão do usuário na camada de aplicação.
 */
export function createAdminClient(env: SecretSupabaseEnv) {
  if ('window' in globalThis) {
    throw new Error('createAdminClient não pode ser usado no navegador.');
  }
  const { url, secretKey } = secretSupabaseEnv.parse(env);
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
