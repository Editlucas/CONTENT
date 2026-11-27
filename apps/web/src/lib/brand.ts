import 'server-only';
import { cookies } from 'next/headers';

/** Cookie (httpOnly) com a marca ativa por workspace. */
export const brandCookieName = (workspaceId: string) => `cos_brand_${workspaceId}`;

/** Marca ativa (cookie httpOnly) do workspace, se houver. */
export async function getActiveBrandId(workspaceId: string): Promise<string | null> {
  const store = await cookies();
  return store.get(brandCookieName(workspaceId))?.value ?? null;
}
