import { describe, expect, it } from 'vitest';
import { WORKSPACE_ROLES } from '@content-os/types';
import { assignableRoles, can, canManageRole, PERMISSIONS } from './index';

describe('can', () => {
  it('nega tudo para papel ausente', () => {
    expect(can(null, 'content.view')).toBe(false);
    expect(can(undefined, 'members.view')).toBe(false);
  });

  it('owner possui todas as permissões', () => {
    for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(can('owner', p)).toBe(true);
    }
  });

  it('apenas owner gerencia cobrança e exclui workspace', () => {
    for (const r of WORKSPACE_ROLES.filter((r) => r !== 'owner')) {
      expect(can(r, 'billing.manage')).toBe(false);
      expect(can(r, 'workspace.delete')).toBe(false);
    }
  });

  it('client aprova conteúdo mas não cria nem usa IA', () => {
    expect(can('client', 'content.approve')).toBe(true);
    expect(can('client', 'content.create')).toBe(false);
    expect(can('client', 'ai.use')).toBe(false);
    expect(can('client', 'media.view')).toBe(false);
  });

  it('analyst lê, mas não altera', () => {
    expect(can('analyst', 'analytics.view')).toBe(true);
    expect(can('analyst', 'content.create')).toBe(false);
    expect(can('analyst', 'publishing.schedule')).toBe(false);
  });

  it('somente owner/admin conectam redes sociais', () => {
    expect(WORKSPACE_ROLES.filter((r) => can(r, 'social.connect'))).toEqual(['owner', 'admin']);
  });
});

describe('canManageRole', () => {
  it('admin não gerencia owner nem outro admin', () => {
    expect(canManageRole('admin', 'owner')).toBe(false);
    expect(canManageRole('admin', 'admin')).toBe(false);
    expect(canManageRole('admin', 'editor')).toBe(true);
  });
  it('editor não gerencia ninguém', () => {
    expect(canManageRole('editor', 'client')).toBe(false);
  });
  it('papéis atribuíveis nunca incluem owner', () => {
    expect(assignableRoles('owner')).not.toContain('owner');
    expect(assignableRoles('admin')).toEqual(['editor', 'creator', 'analyst', 'client']);
  });
});
