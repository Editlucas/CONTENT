'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireWorkspace } from '@/lib/auth';
import { brandCookieName } from '@/lib/brand';
import { createClient } from '@/lib/supabase/server';

const input = z.object({ slug: z.string().min(1).max(64), brandId: z.uuid().nullable() });

/** Define a marca ativa (cor ambiente e filtro padrão dos módulos). */
export async function selectBrand(slug: string, brandId: string | null) {
  const parsed = input.parse({ slug, brandId });
  const { workspace } = await requireWorkspace(parsed.slug);
  const store = await cookies();
  const name = brandCookieName(workspace.workspaceId);

  if (!parsed.brandId) {
    store.delete(name);
  } else {
    // Confirma (via RLS) que a marca pertence a este workspace.
    const supabase = await createClient();
    const { data } = await supabase
      .from('brands')
      .select('id')
      .eq('id', parsed.brandId)
      .eq('workspace_id', workspace.workspaceId)
      .maybeSingle();
    if (!data) return;
    store.set(name, data.id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  revalidatePath(`/w/${parsed.slug}`, 'layout');
}
