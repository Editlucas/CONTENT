import 'server-only';
import { z } from 'zod';
import { can, type Permission } from '@content-os/permissions';
import { requireWorkspace } from './auth';
import { createClient } from './supabase/server';

const slugSchema = z.string().min(1).max(64);

export class ForbiddenError extends Error {
  constructor(message = 'Você não tem permissão para esta ação.') {
    super(message);
  }
}

/**
 * Contexto de uma Server Action: valida o slug, a sessão, a participação no
 * workspace e a permissão. O banco revalida tudo via RLS.
 */
export async function actionContext(slugInput: unknown, permission: Permission) {
  const slug = slugSchema.parse(slugInput);
  const ctx = await requireWorkspace(slug);
  if (!can(ctx.workspace.role, permission)) throw new ForbiddenError();
  const supabase = await createClient();
  return { ...ctx, slug, supabase };
}
