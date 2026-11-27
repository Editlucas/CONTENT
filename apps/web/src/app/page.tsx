import { redirect } from 'next/navigation';
import { getMemberships, requireUser } from '@/lib/auth';

/** Ponto de entrada: leva ao primeiro workspace ou ao onboarding. */
export default async function Home() {
  // (Códigos de confirmação na raiz são tratados em lib/supabase/proxy.ts.)
  await requireUser();
  const memberships = await getMemberships();
  const first = memberships[0];
  if (!first) redirect('/onboarding');
  redirect(`/w/${first.slug}`);
}
