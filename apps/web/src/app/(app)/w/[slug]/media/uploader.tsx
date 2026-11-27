'use client';

import { CheckCircle2, CloudUpload, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Spinner, cn } from '@content-os/ui';
import { ACCEPTED_MIME, formatBytes } from '@/lib/media';
import { getBrowserClient } from '@/lib/supabase/browser';
import { completeUpload, prepareUpload } from './actions';

type ItemState = { id: string; name: string; size: number; status: 'uploading' | 'done' | 'error'; message?: string };

async function readDimensions(file: File): Promise<{ width: number | null; height: number | null; durationMs: number | null }> {
  const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { width: img.naturalWidth || null, height: img.naturalHeight || null, durationMs: null };
    }
    if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
      const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
      el.preload = 'metadata';
      el.src = url;
      await new Promise<void>((resolve) => {
        el.onloadedmetadata = () => resolve();
        el.onerror = () => resolve();
      });
      const v = el as HTMLVideoElement;
      return {
        width: v.videoWidth || null,
        height: v.videoHeight || null,
        durationMs: Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : null,
      };
    }
  } catch {
    // Metadados são opcionais.
  } finally {
    URL.revokeObjectURL(url);
  }
  return { width: null, height: null, durationMs: null };
}

export function Uploader({ workspaceSlug }: { workspaceSlug: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<ItemState[]>([]);

  const update = (id: string, patch: Partial<ItemState>) =>
    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  async function uploadOne(file: File) {
    const id = crypto.randomUUID();
    setItems((cur): ItemState[] => [{ id, name: file.name, size: file.size, status: 'uploading' as const }, ...cur].slice(0, 20));
    const prep = await prepareUpload({ slug: workspaceSlug, name: file.name, size: file.size, mime: file.type });
    if (!prep.ok) return update(id, { status: 'error', message: prep.message });

    const { error } = await getBrowserClient().storage.from('media').upload(prep.data.path, file, {
      contentType: file.type,
      upsert: false,
      cacheControl: '3600',
    });
    if (error) return update(id, { status: 'error', message: 'Falha no envio. Verifique a conexão e tente novamente.' });

    const dims = await readDimensions(file);
    const done = await completeUpload({ slug: workspaceSlug, path: prep.data.path, name: file.name, size: file.size, mime: file.type, ...dims });
    update(id, done.ok ? { status: 'done' } : { status: 'error', message: done.message });
  }

  async function handleFiles(list: FileList | null) {
    if (!list?.length) return;
    // Envia em sequência para não saturar a conexão.
    for (const file of Array.from(list)) await uploadOne(file);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300',
          dragging ? 'border-accent bg-accent-muted' : 'border-border-strong/60 bg-surface-sunken/50 hover:border-border-strong hover:bg-surface-sunken',
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-surface-raised ring-1 ring-border">
          <CloudUpload className="size-5 text-accent" />
        </span>
        <span className="font-display text-sm font-semibold">Arraste arquivos ou clique para enviar</span>
        <span className="text-xs text-muted-foreground">Imagens, vídeos, áudios e PDF · até 500 MB por arquivo</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={Object.keys(ACCEPTED_MIME).join(',')}
        className="sr-only"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      {items.length ? (
        <ul className="flex flex-col gap-1.5" aria-live="polite">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 rounded-2xl bg-surface-sunken px-3 py-2 text-sm ring-1 ring-border">
              {i.status === 'uploading' ? <Spinner className="text-accent" /> : i.status === 'done' ? (
                <CheckCircle2 className="size-4 text-accent" />
              ) : (
                <XCircle className="size-4 text-danger" />
              )}
              <span className="min-w-0 flex-1 truncate">{i.name}</span>
              <span className={cn('text-xs', i.status === 'error' ? 'text-danger' : 'text-subtle-foreground')}>
                {i.status === 'error' ? i.message : formatBytes(i.size)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
