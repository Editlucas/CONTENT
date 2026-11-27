'use client';

import { Check, Copy, Lightbulb, Sparkles } from 'lucide-react';
import { useActionState, useState, useTransition } from 'react';
import { toast } from 'sonner';
import type { TaskId, TaskOutput } from '@content-os/ai-engine';
import { SOCIAL_PLATFORMS } from '@content-os/types';
import { Alert, Badge, Button, Card, CardContent, Field, Input, Select, Textarea, cn } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { PLATFORM_LABELS } from '@/lib/format';
import { generate, saveAsIdea, type StudioState } from './actions';

const TASK_TABS: { id: TaskId; label: string; hint: string }[] = [
  { id: 'caption', label: 'Legendas', hint: 'Variações com CTA e hashtags' },
  { id: 'ideas', label: 'Ideias', hint: 'Pautas a partir dos pilares' },
  { id: 'script', label: 'Roteiro', hint: 'Vídeo curto com cenas' },
  { id: 'campaign', label: 'Campanha', hint: 'Conceito e fases' },
];

function PlatformSelect() {
  return (
    <Field label="Rede" htmlFor="platform">
      <Select id="platform" name="platform" defaultValue="">
        <option value="">Qualquer</option>
        {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p].name}</option>)}
      </Select>
    </Field>
  );
}

function TaskFields({ task }: { task: TaskId }) {
  switch (task) {
    case 'caption':
      return (
        <>
          <Field label="Sobre o que é o post?" htmlFor="brief">
            <Textarea id="brief" name="brief" rows={4} required maxLength={2000} placeholder="Ex.: lançamento do café gelado de caramelo, disponível a partir de sexta." />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <PlatformSelect />
            <Field label="Objetivo" htmlFor="objective"><Input id="objective" name="objective" maxLength={300} placeholder="Ex.: levar à loja" /></Field>
            <Field label="Variações" htmlFor="variations">
              <Select id="variations" name="variations" defaultValue="3">{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</Select>
            </Field>
          </div>
        </>
      );
    case 'ideas':
      return (
        <>
          <Field label="Tema (opcional)" htmlFor="theme">
            <Textarea id="theme" name="theme" rows={3} maxLength={500} placeholder="Ex.: verão, volta às aulas, bastidores da produção" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <PlatformSelect />
            <Field label="Quantidade" htmlFor="count">
              <Select id="count" name="count" defaultValue="6">{[3, 6, 10].map((n) => <option key={n}>{n}</option>)}</Select>
            </Field>
          </div>
        </>
      );
    case 'script':
      return (
        <>
          <Field label="Assunto do vídeo" htmlFor="topic">
            <Textarea id="topic" name="topic" rows={3} required maxLength={1000} placeholder="Ex.: como preparamos o cold brew em 3 passos" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <PlatformSelect />
            <Field label="Duração" htmlFor="durationSeconds">
              <Select id="durationSeconds" name="durationSeconds" defaultValue="45">
                {[15, 30, 45, 60, 90].map((n) => <option key={n} value={n}>{n} segundos</option>)}
              </Select>
            </Field>
          </div>
        </>
      );
    case 'campaign':
      return (
        <>
          <Field label="Objetivo da campanha" htmlFor="goal">
            <Textarea id="goal" name="goal" rows={4} required maxLength={1000} placeholder="Ex.: aumentar as vendas do novo cardápio de verão em 20%" />
          </Field>
          <Field label="Período (opcional)" htmlFor="period"><Input id="period" name="period" maxLength={100} placeholder="Ex.: dezembro a fevereiro" /></Field>
        </>
      );
  }
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" size="sm" variant="ghost" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); }}>
      {done ? <Check /> : <Copy />} {done ? 'Copiado' : 'Copiar'}
    </Button>
  );
}

function SaveIdeaButton({ slug, brandId, title, body }: { slug: string; brandId: string; title: string; body: string }) {
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  return (
    <Button
      type="button" size="sm" variant="secondary" loading={pending} disabled={saved}
      onClick={() => start(async () => {
        const r = await saveAsIdea(slug, { brandId, title: title.slice(0, 160), body });
        if (r.ok) { setSaved(true); toast.success(r.message); } else toast.error(r.message);
      })}
    >
      <Lightbulb /> {saved ? 'Salvo' : 'Salvar como ideia'}
    </Button>
  );
}

function ResultView({ slug, task, output, brandId, canCreate }: { slug: string; task: TaskId; output: TaskOutput<TaskId>; brandId: string; canCreate: boolean }) {
  if (task === 'caption') {
    const o = output as TaskOutput<'caption'>;
    return (
      <div className="flex flex-col gap-4">
        {o.variations.map((v, i) => {
          const full = `${v.caption}\n\n${v.cta}\n\n${v.hashtags.join(' ')}`;
          return (
            <Card key={i} className="animate-rise" style={{ animationDelay: `${i * 70}ms` }}>
              <CardContent className="p-5">
                <Badge>Variação {i + 1}</Badge>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{v.caption}</p>
                <p className="mt-3 text-sm font-medium text-accent">{v.cta}</p>
                <p className="mt-2 text-xs text-muted-foreground">{v.hashtags.join(' ')}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <CopyButton text={full} />
                  {canCreate ? <SaveIdeaButton slug={slug} brandId={brandId} title={v.caption.split('\n')[0]!} body={full} /> : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }
  if (task === 'ideas') {
    const o = output as TaskOutput<'ideas'>;
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {o.ideas.map((idea, i) => (
          <li key={i} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
            <Card className="h-full">
              <CardContent className="flex h-full flex-col gap-2 p-5">
                <div className="flex flex-wrap gap-1.5"><Badge>{idea.format}</Badge>{idea.pillar ? <Badge tone="info">{idea.pillar}</Badge> : null}</div>
                <p className="font-display text-sm font-semibold">{idea.title}</p>
                <p className="flex-1 text-sm text-muted-foreground">{idea.angle}</p>
                {canCreate ? <div><SaveIdeaButton slug={slug} brandId={brandId} title={idea.title} body={idea.angle} /></div> : null}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    );
  }
  if (task === 'script') {
    const o = output as TaskOutput<'script'>;
    const full = [o.title, `Gancho: ${o.hook}`, ...o.scenes.map((s) => `[${s.timestamp}] ${s.visual}\n${s.voiceover}`), `CTA: ${o.cta}`].join('\n\n');
    return (
      <Card className="animate-rise">
        <CardContent className="p-6">
          <p className="font-display text-lg font-semibold">{o.title}</p>
          <p className="mt-2 text-sm"><span className="text-accent">Gancho:</span> {o.hook}</p>
          <ol className="mt-5 flex flex-col gap-3">
            {o.scenes.map((s, i) => (
              <li key={i} className="grid gap-1 rounded-2xl bg-surface-sunken p-4 ring-1 ring-border sm:grid-cols-[80px_1fr]">
                <span className="font-mono text-xs text-accent">{s.timestamp}</span>
                <div><p className="text-xs text-muted-foreground">{s.visual}</p><p className="mt-1 text-sm">{s.voiceover}</p></div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm font-medium text-accent">{o.cta}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyButton text={full} />
            {canCreate ? <SaveIdeaButton slug={slug} brandId={brandId} title={o.title} body={full} /> : null}
          </div>
        </CardContent>
      </Card>
    );
  }
  const o = output as TaskOutput<'campaign'>;
  return (
    <Card className="animate-rise">
      <CardContent className="p-6">
        <p className="font-display text-xl font-semibold">{o.name}</p>
        <p className="mt-2 text-sm text-muted-foreground">{o.concept}</p>
        <p className="mt-5 text-xs font-medium tracking-wide text-subtle-foreground uppercase">Mensagens-chave</p>
        <ul className="mt-2 flex flex-col gap-1 text-sm">{o.keyMessages.map((m, i) => <li key={i}>• {m}</li>)}</ul>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {o.phases.map((p, i) => (
            <div key={i} className="rounded-2xl bg-surface-sunken p-4 ring-1 ring-border">
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{p.objective}</p>
              <ul className="mt-2 flex flex-col gap-1 text-xs">{p.contentIdeas.map((c, j) => <li key={j}>• {c}</li>)}</ul>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function Studio({ slug, brands, defaultBrandId, canCreate, providerLabel }: {
  slug: string; brands: { id: string; name: string }[]; defaultBrandId: string; canCreate: boolean; providerLabel: string;
}) {
  const [task, setTask] = useState<TaskId>('caption');
  const [state, action] = useActionState<StudioState, FormData>(generate, { status: 'idle' });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <Card className="animate-rise self-start">
        <CardContent className="p-6">
          <nav aria-label="Tarefa" className="glass mb-6 grid grid-cols-2 gap-1 rounded-3xl p-1 sm:grid-cols-4 lg:grid-cols-2">
            {TASK_TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTask(t.id)} aria-pressed={task === t.id}
                className={cn('rounded-full px-3 py-2 text-xs font-medium transition-all duration-300',
                  task === t.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>
                {t.label}
              </button>
            ))}
          </nav>
          <form key={task} action={action} className="flex flex-col gap-4" noValidate>
            <input type="hidden" name="slug_ws" value={slug} />
            <input type="hidden" name="task" value={task} />
            <p className="text-xs text-muted-foreground">{TASK_TABS.find((t) => t.id === task)?.hint}</p>
            <Field label="Marca" htmlFor="brandId" hint="o tom de voz e as diretrizes são usados">
              <Select id="brandId" name="brandId" defaultValue={defaultBrandId}>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </Field>
            <TaskFields task={task} />
            <SubmitButton size="lg" className="mt-2 w-full"><Sparkles /> Gerar</SubmitButton>
            <p className="text-center text-[11px] text-subtle-foreground">Gerado por {providerLabel}. Revise antes de publicar.</p>
          </form>
        </CardContent>
      </Card>
      <div className="min-w-0">
        {state.status === 'error' ? <Alert tone="danger">{state.message}</Alert> : null}
        {state.status === 'success' ? (
          <div className="flex flex-col gap-3">
            {state.remaining !== null ? (
              <p className="text-xs text-subtle-foreground">{state.remaining} gerações restantes neste mês.</p>
            ) : null}
            <ResultView slug={slug} task={state.task} output={state.output} brandId={state.brandId} canCreate={canCreate} />
          </div>
        ) : null}
        {state.status === 'idle' ? (
          <Card className="grid min-h-80 place-items-center animate-rise [animation-delay:80ms]">
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <span className="grid size-14 animate-float place-items-center rounded-2xl bg-accent-muted ring-1 ring-accent/30">
                <Sparkles className="size-6 text-accent" />
              </span>
              <p className="font-display font-semibold">O resultado aparece aqui</p>
              <p className="max-w-xs text-sm text-muted-foreground">Quanto mais completas as diretrizes da marca, melhores os resultados.</p>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
