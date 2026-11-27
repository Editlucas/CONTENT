import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { getMemberships, getProfile, requireUser } from '@/lib/auth';
import { OnboardingForm } from './onboarding-form';

export const metadata: Metadata = { title: 'Configurar workspace' };

export default async function OnboardingPage() {
  await requireUser('/onboarding');
  const [profile, memberships] = await Promise.all([getProfile(), getMemberships()]);
  const isAdditional = memberships.length > 0;
  return (
    <AuthShell
      title={isAdditional ? 'Novo workspace' : 'Vamos configurar seu espaço'}
      description="Workspaces separam clientes, equipes e cobrança. Cada um pode ter várias marcas."
    >
      <OnboardingForm defaultName={profile?.full_name ?? ''} />
    </AuthShell>
  );
}
