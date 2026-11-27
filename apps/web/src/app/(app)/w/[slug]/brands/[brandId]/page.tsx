import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { can } from '@content-os/permissions';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { requireModule } from '@/lib/module-access';
import { createClient } from '@/lib/supabase/server';
import { setBrandArchived, updateBrand } from '../actions';
import { BrandForm } from '../brand-form';
import { GuidelinesForm } from './guidelines-form';

export const metadata: Metadata = { title: 'Marca' };

export default async function BrandPage({ params }: PageProps<'/w/[slug]/brands/[brandId]'>) {
  const { slug, brandId } = await params;
  if (!z.uuid().safeParse(brandId).success) notFound();
  const { workspace } = await requireModule(slug, 'brands');
  const canManage = can(workspace.role, 'brands.manage');
  const supabase = await createClient();

  const [{ data: brand }, { data: guide }] = await Promise.all([
    supabase.from('brands').select('*').eq('id', brandId).eq('workspace_id', workspace.workspaceId).maybeSingle(),
    supabase.from('brand_guidelines').select('*').eq('brand_id', brandId).maybeSingle(),
  ]);
  if (!brand) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={`/w/${slug}/brands` as never} className="inline-flex items-center gap-1.5 hover:text-foreground">
            <ArrowLeft className="size-4" /> Brand Center
          </Link>
        }
        title={brand.name}
        description={brand.description ?? undefined}
        actions={
          <>
            {brand.archived_at ? <Badge tone="warning">Arquivada</Badge> : null}
            {canManage ? (
              <form action={setBrandArchived}>
                <input type="hidden" name="slug_ws" value={slug} />
                <input type="hidden" name="brandId" value={brand.id} />
                <input type="hidden" name="archived" value={brand.archived_at ? 'false' : 'true'} />
                <Button type="submit" variant="secondary">
                  {brand.archived_at ? 'Restaurar' : 'Arquivar'}
                </Button>
              </form>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <Card className="animate-rise self-start">
          <CardHeader>
            <div>
              <CardTitle>Identidade</CardTitle>
              <CardDescription>A cor principal vira a cor ambiente quando a marca está ativa.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <BrandForm
              workspaceSlug={slug}
              action={updateBrand}
              submitLabel="Salvar"
              readOnly={!canManage}
              initial={{
                id: brand.id,
                name: brand.name,
                slug: brand.slug,
                description: brand.description ?? '',
                primaryColor: brand.primary_color ?? '#B8F52B',
                website: brand.website ?? '',
              }}
            />
          </CardContent>
        </Card>
        <Card className="animate-rise [animation-delay:80ms]">
          <CardHeader>
            <div>
              <CardTitle>Diretrizes da marca</CardTitle>
              <CardDescription>Contexto usado pela equipe — e pelo AI Studio — para manter a consistência.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <GuidelinesForm
              workspaceSlug={slug}
              brandId={brand.id}
              readOnly={!canManage}
              initial={{
                voiceTone: guide?.voice_tone ?? '',
                audience: guide?.audience ?? '',
                pillars: guide?.pillars ?? [],
                doList: guide?.do_list ?? [],
                dontList: guide?.dont_list ?? [],
                hashtags: guide?.hashtags ?? [],
              }}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
