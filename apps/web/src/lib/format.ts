import type { SocialPlatform } from '@content-os/types';

export const PLATFORM_LABELS: Record<SocialPlatform, { name: string; short: string }> = {
  instagram: { name: 'Instagram', short: 'IG' },
  facebook: { name: 'Facebook', short: 'FB' },
  tiktok: { name: 'TikTok', short: 'TT' },
  youtube: { name: 'YouTube', short: 'YT' },
  linkedin: { name: 'LinkedIn', short: 'IN' },
};

export function formatDateTime(iso: string, timeZone = 'America/Sao_Paulo'): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone,
  }).format(new Date(iso));
}

export function formatRelative(iso: string, now = Date.now()): string {
  const diff = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}

export function greeting(timeZone = 'America/Sao_Paulo', date = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hour12: false, timeZone }).format(date));
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
