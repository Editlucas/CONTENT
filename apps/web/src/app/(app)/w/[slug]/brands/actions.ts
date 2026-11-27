'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { brandGuidelinesSchema, createBrandSchema, slugify } from '@content-os/schemas';
import { actionContext } from '@/lib/action-context';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';
import { linesToList } from '@/lib/lists';

const BRAND_FIELDS = ['name', 'slug', 'description', 'primaryColor', 'website'];

function parseBrand(formData: FormData) {
  const values = formValues(formData, BRAND_FIELDS);
  const parsed = createBrandSchema.safeParse({
    name: values.name,
    slug: values.slug || slugify(values.name ?? ''),
    description: values.description || undefined,
    primaryColor: values.primaryColor || undefined,
    website: values.website || undefined,
  });
  return { values, parsed };
}

export async function createBrand(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, user, slug } = await actionContext(formData.get('slug_ws'), 'brands.manage');
  const { values, parsed } = parseBrand(formData);
  if (!parsed.success) return fromZodError(parsed.error, values);

  const { data, error } = await supabase
    .from('brands')
    .insert({
      workspace_id: workspace.workspaceId,
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      primary_color: parsed.data.primaryColor ?? null,
      website: parsed.data.website || null,
      created_by: user.id,
    })
    .select('id')
    .single();
  if (error || !data) {
    const e = toAppError(error);
    if (e.code === 'conflict') return { status: 'error', values, fieldErrors: { slug: ['Já existe uma marca com este endereço.'] } };
    return { status: 'error', message: e.message, values };
  }
  revalidatePath(`/w/${slug}`, 'layout');
  redirect(`/w/${slug}/brands/${data.id}`);
}

export async function updateBrand(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'brands.manage');
  const brandId = z.uuid().parse(formData.get('brandId'));
  const { values, parsed } = parseBrand(formData);
  if (!parsed.success) return fromZodError(parsed.error, values);

  const { error } = await supabase
    .from('brands')
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      primary_color: parsed.data.primaryColor ?? null,
      website: parsed.data.website || null,
    })
    .eq('id', brandId)
    .eq('workspace_id', workspace.workspaceId);
  if (error) {
    const e = toAppError(error);
    if (e.code === 'conflict') return { status: 'error', values, fieldErrors: { slug: ['Já existe uma marca com este endereço.'] } };
    return { status: 'error', message: e.message, values };
  }
  revalidatePath(`/w/${slug}`, 'layout');
  return { status: 'success', message: 'Marca atualizada.' };
}

export async function saveGuidelines(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, user, slug } = await actionContext(formData.get('slug_ws'), 'brands.manage');
  const brandId = z.uuid().parse(formData.get('brandId'));
  const parsed = brandGuidelinesSchema.safeParse({
    voiceTone: String(formData.get('voiceTone') ?? '') || undefined,
    audience: String(formData.get('audience') ?? '') || undefined,
    pillars: linesToList(formData.get('pillars'), { max: 12, maxLength: 80 }),
    doList: linesToList(formData.get('doList'), { max: 30 }),
    dontList: linesToList(formData.get('dontList'), { max: 30 }),
    hashtags: linesToList(formData.get('hashtags'), { max: 50, maxLength: 60 }).map((h) => h.replace(/^#?/, '#')),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const { error } = await supabase.from('brand_guidelines').upsert(
    {
      workspace_id: workspace.workspaceId,
      brand_id: brandId,
      voice_tone: parsed.data.voiceTone ?? null,
      audience: parsed.data.audience ?? null,
      pillars: parsed.data.pillars,
      do_list: parsed.data.doList,
      dont_list: parsed.data.dontList,
      hashtags: parsed.data.hashtags,
      updated_by: user.id,
    },
    { onConflict: 'brand_id' },
  );
  if (error) return { status: 'error', message: toAppError(error).message };
  revalidatePath(`/w/${slug}/brands/${brandId}`);
  return { status: 'success', message: 'Diretrizes salvas.' };
}

export async function setBrandArchived(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'brands.manage');
  const brandId = z.uuid().parse(formData.get('brandId'));
  const archived = formData.get('archived') === 'true';
  await supabase
    .from('brands')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', brandId)
    .eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}`, 'layout');
  redirect(`/w/${slug}/brands`);
}
