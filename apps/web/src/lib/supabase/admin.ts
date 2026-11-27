import 'server-only';
import { createAdminClient } from '@content-os/database/admin';
import { getSecretEnv } from '../env.server';

/**
 * Cliente com chave secreta (ignora RLS). Use SOMENTE depois de validar a
 * permissão do usuário — ex.: registrar consumo de IA.
 */
export function getAdminClient() {
  return createAdminClient(getSecretEnv());
}
