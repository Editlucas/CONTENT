'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createWorkspaceSchema, slug as slugSchema, slugify } from '@content-os/schemas';
import { toAppError } from '@content-os/database';
import { requireUser } from '@/lib/auth';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';
import { createClient } from '@/lib/supabase/server';

const onboardingSchema = createWorkspaceSchema.extend({
  fullName: z.string().trim().min(2, 'Informe seu nome.').max(80),
  brandName: z.string().trim().max(80).optional(),
});

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser('/onboarding');
  const values = formValues(formData, ['fullName', 'name', 'slug', 'brandName']);
  const parsed = onboardingSchema.safeParse({
    fullName: values.fullName,
    name: values.name,
    slug: values.slug || slugify(values.name ?? ''),
    brandName: values.brandName || undefined,
  });
  if (!parsed.success) return fromZodError(parsed.error, values);
  const input = parsed.data;

  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ full_name: input.fullName, onboarded_at: new Date().toISOString() })
    .eq('id', user.id);
  if (profileError) return { status: 'error', message: toAppError(profileError).message, values };

  const { data: workspace, error } = await supabase.rpc('create_workspace', { p_name: input.name, p_slug: input.slug });
  if (error || !workspace) {
    const appError = toAppError(error);
    if (appError.code === 'conflict') {
      return { status: 'error', values, fieldErrors: { slug: ['Este endereço já está em uso. Escolha outro.'] } };
    }
    return { status: 'error', message: appError.message, values };
  }

  if (input.brandName && input.brandName.length >= 2) {
    const brandSlug = slugSchema.safeParse(slugify(input.brandName));
    await supabase.from('brands').insert({
      workspace_id: workspace.id,
      name: input.brandName,
      slug: brandSlug.success ? brandSlug.data : `marca-${workspace.id.slice(0, 6)}`,
      created_by: user.id,
    });
  }

  redirect(`/w/${workspace.slug}`);
}
