import type { Metadata } from 'next';
import { Mail, Users } from 'lucide-react';
import { ROLE_LABELS, can, canManageRole } from '@content-os/permissions';
import { Avatar, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { requireWorkspace } from '@/lib/auth';
import { formatRelative } from '@/lib/format';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { InviteDialog } from './invite-dialog';
import { MemberControls, RevokeInvitationButton } from './member-controls';

export const metadata: Metadata = { title: 'Equipe' };

export default async function TeamPage({ params }: PageProps<'/w/[slug]/team'>) {
  const { slug } = await params;
  const { user, workspace } = await requireWorkspace(slug);
  const supabase = await createClient();
  const canInvite = can(workspace.role, 'members.invite');

  const [{ data: members }, invitationsResult] = await Promise.all([
    supabase
      .from('workspace_members')
      .select('id, user_id, role, created_at')
      .eq('workspace_id', workspace.workspaceId)
      .order('created_at'),
    canInvite
      ? supabase
          .from('invitations')
          .select('id, email, role, expires_at, created_at')
          .eq('workspace_id', workspace.workspaceId)
          .eq('status', 'pending')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: null }),
  ]);

  const userIds = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = userIds.length
    ? await supabase.from('profiles').select('id, full_name, email').in('id', userIds)
    : { data: [] };
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const invitations = invitationsResult.data ?? [];
  const item = navItem('team');

  return (
    <>
      <PageHeader
        title={item.label}
        description="Gerencie quem participa deste workspace e o que cada pessoa pode fazer."
        actions={canInvite ? <InviteDialog slug={slug} actorRole={workspace.role} /> : null}
      />

      <Card className="animate-rise">
        <CardHeader>
          <div>
            <CardTitle>Membros</CardTitle>
            <CardDescription>{members?.length ?? 0} no workspace</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {!members?.length ? (
            <EmptyState icon={<Users />} title="Nenhum membro encontrado" />
          ) : (
            <ul className="flex flex-col divide-y divide-border/60">
              {members.map((m) => {
                const profile = profileById.get(m.user_id);
                const isSelf = m.user_id === user.id;
                const manageable = !isSelf && canManageRole(workspace.role, m.role);
                return (
                  <li key={m.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={profile?.full_name ?? profile?.email} tone={m.role === 'owner' ? 'accent' : 'neutral'} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {profile?.full_name || profile?.email || 'Membro'}
                          {isSelf ? <span className="ml-2 text-xs text-subtle-foreground">(você)</span> : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:justify-end">
                      {!manageable ? (
                        <Badge tone={m.role === 'owner' ? 'inverse' : 'neutral'}>{ROLE_LABELS[m.role].label}</Badge>
                      ) : null}
                      <MemberControls
                        slug={slug}
                        memberId={m.id}
                        role={m.role}
                        actorRole={workspace.role}
                        canManage={manageable}
                        isSelf={isSelf}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {canInvite ? (
        <Card className="mt-6 animate-rise [animation-delay:80ms]">
          <CardHeader>
            <div>
              <CardTitle>Convites pendentes</CardTitle>
              <CardDescription>Convites expiram em 7 dias e só podem ser aceitos pelo e-mail convidado.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {invitations.length === 0 ? (
              <EmptyState icon={<Mail />} title="Nenhum convite pendente" className="py-8" />
            ) : (
              <ul className="flex flex-col divide-y divide-border/60">
                {invitations.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="grid size-9 place-items-center rounded-full ring-1 ring-border ring-dashed">
                      <Mail className="size-4 text-subtle-foreground" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{inv.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {ROLE_LABELS[inv.role].label} · expira {formatRelative(inv.expires_at)}
                      </p>
                    </div>
                    <RevokeInvitationButton slug={slug} invitationId={inv.id} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card className="mt-6 animate-rise [animation-delay:140ms]">
        <CardHeader>
          <div>
            <CardTitle>Papéis</CardTitle>
            <CardDescription>As permissões são aplicadas também no banco de dados.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(ROLE_LABELS).map(([role, info]) => (
            <div key={role} className="rounded-2xl bg-surface-sunken p-4 ring-1 ring-border">
              <p className="text-sm font-semibold">{info.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{info.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
