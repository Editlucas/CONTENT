import type { WorkspaceRole } from '@content-os/types';
import type { IconName, ModuleStatus } from '@/lib/navigation';

/** Dados serializáveis enviados do servidor para o shell (cliente). */
export interface ShellNavItem {
  key: string;
  label: string;
  href: string;
  icon: IconName;
  status: ModuleStatus;
}
export interface ShellNavGroup {
  label: string;
  items: ShellNavItem[];
}
export interface ShellWorkspace {
  name: string;
  slug: string;
  role: WorkspaceRole;
}
export interface ShellBrand {
  id: string;
  name: string;
  color: string | null;
}
export interface ShellProps {
  nav: ShellNavGroup[];
  workspace: ShellWorkspace;
  workspaces: ShellWorkspace[];
  brands: ShellBrand[];
  activeBrandId: string | null;
  user: { name: string; email: string; roleLabel: string };
}
