import type { Metadata } from 'next';
import { can } from '@content-os/permissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { getProfile, requireWorkspace } from '@/lib/auth';
import { DeleteWorkspaceForm, ProfileForm, WorkspaceForm } from './forms';

export const metadata: Metadata = { title: 'Configurações' };

/** Configurações pessoais são acessíveis a todos; as do workspace, por papel. */
export default async function SettingsPage({ params }: PageProps<'/w/[slug]/settings'>) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug);
  const profile = await getProfile();
  const timezones = Intl.supportedValuesOf('timeZone');

  return (
    <>
      <PageHeader title="Configurações" description="Seu perfil e os dados deste workspace." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="animate-rise self-start">
          <CardHeader><div><CardTitle>Seu perfil</CardTitle><CardDescription>Vale para todos os workspaces.</CardDescription></div></CardHeader>
          <CardContent>
            <ProfileForm slug={slug} fullName={profile?.full_name ?? ''} timezone={profile?.timezone ?? 'America/Sao_Paulo'} timezones={timezones} />
          </CardContent>
        </Card>
        <Card className="animate-rise self-start [animation-delay:60ms]">
          <CardHeader><div><CardTitle>Workspace</CardTitle><CardDescription>Somente proprietários e administradores editam.</CardDescription></div></CardHeader>
          <CardContent>
            <WorkspaceForm slug={slug} name={workspace.name} readOnly={!can(workspace.role, 'workspace.update')} />
          </CardContent>
        </Card>
        {can(workspace.role, 'workspace.delete') ? (
          <Card className="animate-rise ring-danger/30 lg:col-span-2 [animation-delay:120ms]">
            <CardHeader><div><CardTitle className="text-danger">Zona de perigo</CardTitle><CardDescription>Ação irreversível.</CardDescription></div></CardHeader>
            <CardContent><DeleteWorkspaceForm slug={slug} name={workspace.name} /></CardContent>
          </Card>
        ) : null}
      </div>
    </>
  );
}
