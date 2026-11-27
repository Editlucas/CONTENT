/**
 * Paridade entre a camada de EXPERIÊNCIA (packages/permissions, packages/types)
 * e a camada de SEGURANÇA (enums e políticas RLS do PostgreSQL).
 * Se alguém alterar um lado sem o outro, este teste falha.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { can, type Permission } from '@content-os/permissions';
import * as Types from '@content-os/types';
import { WORKSPACE_ROLES, type WorkspaceRole } from '@content-os/types';
import { Db, type TestUser } from './harness';

let db: Db;
let ws: string;
let brand: string;
const members = {} as Record<WorkspaceRole, TestUser>;

beforeAll(async () => {
  db = await Db.connect();
  members.owner = await db.createUser('p-owner');
  const [w] = await db.as<{ id: string }>(members.owner, `select id from public.create_workspace('Paridade', $1)`, [
    `paridade-${crypto.randomUUID().slice(0, 6)}`,
  ]);
  ws = w!.id;
  await db.as('service_role', `update public.subscriptions set plan_id = 'agency' where workspace_id = $1`, [ws]);
  for (const role of WORKSPACE_ROLES.filter((r) => r !== 'owner')) {
    members[role] = await db.createUser(`p-${role}`);
    const [inv] = await db.as<{ token: string }>(
      members.owner, `select token from public.create_invitation($1, $2, $3)`, [ws, members[role].email, role]);
    await db.as(members[role], `select public.accept_invitation($1)`, [inv!.token]);
  }
  const [b] = await db.as<{ id: string }>(
    members.owner, `insert into public.brands (workspace_id, name, slug) values ($1, 'Marca', 'marca') returning id`, [ws]);
  brand = b!.id;
  await db.as('service_role', `insert into public.social_accounts (workspace_id, platform, external_account_id) values ($1, 'youtube', 'yt')`, [ws]);
  await db.as('service_role', `insert into public.audit_logs (workspace_id, action, entity_type) values ($1, 'test', 'parity')`, [ws]);
});

afterAll(async () => {
  await db?.close();
});

/** Tenta a operação como o papel; true = o banco permitiu. */
async function allowed(role: WorkspaceRole, sql: string, params: unknown[] = []): Promise<boolean> {
  try {
    const rows = await db.as(members[role], sql, params);
    return rows.length > 0;
  } catch (e) {
    // Apenas negação de permissão conta como "negado"; outros erros são bugs do teste.
    if ((e as { code?: string }).code === '42501') return false;
    throw e;
  }
}

const probes: Record<string, { permission: Permission; sql: () => [string, unknown[]] }> = {
  'brands.manage (insert)': {
    permission: 'brands.manage',
    sql: () => [`insert into public.brands (workspace_id, name, slug) values ($1, 'Marca B', $2) returning id`, [ws, `b-${crypto.randomUUID().slice(0, 8)}`]],
  },
  'content.create (insert)': {
    permission: 'content.create',
    sql: () => [`insert into public.contents (workspace_id, brand_id, title) values ($1, $2, 'T') returning id`, [ws, brand]],
  },
  'campaigns.manage (insert)': {
    permission: 'campaigns.manage',
    sql: () => [`insert into public.campaigns (workspace_id, brand_id, name) values ($1, $2, 'Camp') returning id`, [ws, brand]],
  },
  'media.view (select bucket policy)': {
    permission: 'media.view',
    sql: () => [`select private.has_role($1, '{owner,admin,editor,creator,analyst}') where private.has_role($1, '{owner,admin,editor,creator,analyst}')`, [ws]],
  },
  'social.view (select)': {
    permission: 'social.view',
    sql: () => [`select id from public.social_accounts where workspace_id = $1`, [ws]],
  },
  'billing.view (select subscription)': {
    permission: 'billing.view',
    sql: () => [`select id from public.subscriptions where workspace_id = $1`, [ws]],
  },
  'members.invite (rpc)': {
    permission: 'members.invite',
    sql: () => [`select token from public.create_invitation($1, $2, 'client')`, [ws, `x${crypto.randomUUID().slice(0, 8)}@teste.local`]],
  },
  'audit.view (select)': {
    permission: 'audit.view',
    sql: () => [`select id from public.audit_logs where workspace_id = $1`, [ws]],
  },
  'workspace.update': {
    permission: 'workspace.update',
    sql: () => [`update public.workspaces set name = 'Paridade' where id = $1 returning id`, [ws]],
  },
};

describe('paridade matriz de permissões × RLS', () => {
  for (const [label, probe] of Object.entries(probes)) {
    it(label, async () => {
      const result: Record<string, boolean> = {};
      const expected: Record<string, boolean> = {};
      for (const role of WORKSPACE_ROLES) {
        const [sql, params] = probe.sql();
        result[role] = await allowed(role, sql, params);
        expected[role] = can(role, probe.permission);
      }
      expect(result).toEqual(expected);
    });
  }
});

describe('paridade de enums TypeScript × PostgreSQL', () => {
  const pairs: [string, readonly string[]][] = [
    ['workspace_role', Types.WORKSPACE_ROLES],
    ['social_platform', Types.SOCIAL_PLATFORMS],
    ['content_status', Types.CONTENT_STATUSES],
    ['content_format', Types.CONTENT_FORMATS],
    ['publication_status', Types.PUBLICATION_STATUSES],
    ['publish_job_status', Types.PUBLISH_JOB_STATUSES],
    ['approval_status', Types.APPROVAL_STATUSES],
    ['campaign_status', Types.CAMPAIGN_STATUSES],
    ['social_account_status', Types.SOCIAL_ACCOUNT_STATUSES],
    ['media_kind', Types.MEDIA_KINDS],
    ['ai_task', Types.AI_TASKS],
    ['subscription_status', Types.SUBSCRIPTION_STATUSES],
    ['invitation_status', Types.INVITATION_STATUSES],
  ];
  for (const [pgName, tsValues] of pairs) {
    it(pgName, async () => {
      const rows = await db.admin<{ v: string }>(
        `select e.enumlabel as v from pg_enum e join pg_type t on t.oid = e.enumtypid
         where t.typname = $1 order by e.enumsortorder`, [pgName]);
      expect(rows.map((r) => r.v)).toEqual([...tsValues]);
    });
  }
});
