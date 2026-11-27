import 'server-only';
import { notFound } from 'next/navigation';
import { can } from '@content-os/permissions';
import { requireWorkspace } from './auth';
import { navItem } from './navigation';

/** Garante que o usuário pertence ao workspace e pode ver o módulo (404 caso contrário). */
export async function requireModule(slug: string, moduleKey: string) {
  const context = await requireWorkspace(slug);
  if (!can(context.workspace.role, navItem(moduleKey).permission)) notFound();
  return context;
}
