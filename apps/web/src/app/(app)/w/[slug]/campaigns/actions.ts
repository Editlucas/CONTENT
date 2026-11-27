'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { createCampaignSchema } from '@content-os/schemas';
import { actionContext } from '@/lib/action-context';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';

const FIELDS = ['brandId', 'name', 'objective', 'status', 'startsOn', 'endsOn'];

function parse(formData: FormData) {
  const values = formValues(formData, FIELDS);
  const parsed = createCampaignSchema.safeParse({
    brandId: values.brandId,
    name: values.name,
    objective: values.objective || undefined,
    status: values.status || undefined,
    startsOn: values.startsOn || undefined,
    endsOn: values.endsOn || undefined,
  });
  return { values, parsed };
}

export async function createCampaign(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, user, slug } = await actionContext(formData.get('slug_ws'), 'campaigns.manage');
  const { values, parsed } = parse(formData);
  if (!parsed.success) return fromZodError(parsed.error, values);
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      workspace_id: workspace.workspaceId,
      brand_id: parsed.data.brandId,
      name: parsed.data.name,
      objective: parsed.data.objective ?? null,
      status: parsed.data.status,
      starts_on: parsed.data.startsOn ?? null,
      ends_on: parsed.data.endsOn ?? null,
      created_by: user.id,
    })
    .select('id')
    .single();
  if (error || !data) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${slug}/campaigns`);
  redirect(`/w/${slug}/campaigns/${data.id}`);
}

export async function updateCampaign(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'campaigns.manage');
  const campaignId = z.uuid().parse(formData.get('campaignId'));
  const { values, parsed } = parse(formData);
  if (!parsed.success) return fromZodError(parsed.error, values);
  const { error } = await supabase
    .from('campaigns')
    .update({
      brand_id: parsed.data.brandId,
      name: parsed.data.name,
      objective: parsed.data.objective ?? null,
      status: parsed.data.status,
      starts_on: parsed.data.startsOn ?? null,
      ends_on: parsed.data.endsOn ?? null,
    })
    .eq('id', campaignId)
    .eq('workspace_id', workspace.workspaceId);
  if (error) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${slug}/campaigns`, 'layout');
  return { status: 'success', message: 'Campanha atualizada.' };
}

export async function linkContent(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'campaigns.manage');
  const campaignId = z.uuid().parse(formData.get('campaignId'));
  const contentId = z.uuid().safeParse(formData.get('contentId'));
  if (!contentId.success) return;
  // FK composta garante que conteúdo e campanha são do mesmo workspace.
  await supabase.from('campaign_contents').upsert(
    { workspace_id: workspace.workspaceId, campaign_id: campaignId, content_id: contentId.data },
    { onConflict: 'campaign_id,content_id', ignoreDuplicates: true },
  );
  revalidatePath(`/w/${slug}/campaigns/${campaignId}`);
}

export async function unlinkContent(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'campaigns.manage');
  const campaignId = z.uuid().parse(formData.get('campaignId'));
  const contentId = z.uuid().parse(formData.get('contentId'));
  await supabase
    .from('campaign_contents')
    .delete()
    .eq('campaign_id', campaignId)
    .eq('content_id', contentId)
    .eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}/campaigns/${campaignId}`);
}

export async function deleteCampaign(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'campaigns.manage');
  const campaignId = z.uuid().parse(formData.get('campaignId'));
  await supabase.from('campaigns').delete().eq('id', campaignId).eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}/campaigns`);
  redirect(`/w/${slug}/campaigns`);
}
