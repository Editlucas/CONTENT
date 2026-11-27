/**
 * Conversões de data/hora no fuso do usuário, sem dependências externas.
 * Campos <input type="datetime-local"> trabalham com "YYYY-MM-DDTHH:mm" sem
 * fuso; o banco guarda timestamptz (UTC).
 */

function partsInZone(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { year: +p.year!, month: +p.month!, day: +p.day!, hour: +p.hour!, minute: +p.minute!, second: +p.second! };
}

/** Diferença (min) entre o horário local do fuso e UTC naquele instante. */
function offsetMinutes(date: Date, timeZone: string): number {
  const p = partsInZone(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** "2026-11-28T10:00" no fuso informado → ISO UTC. Retorna null se inválido. */
export function zonedLocalToIso(local: string, timeZone: string): string | null {
  const m = LOCAL_RE.exec(local);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  if (Number.isNaN(naive)) return null;
  // Dois candidatos cobrem as transições de horário de verão.
  const first = naive - offsetMinutes(new Date(naive), timeZone) * 60000;
  const second = naive - offsetMinutes(new Date(first), timeZone) * 60000;
  const candidates = [first, second];
  const exact = candidates.find((ts) => isoToZonedLocal(new Date(ts).toISOString(), timeZone) === local);
  // Horário inexistente (relógio adiantado): avança, como fazem os calendários.
  return new Date(exact ?? Math.max(first, second)).toISOString();
}

/** ISO UTC → "YYYY-MM-DDTHH:mm" no fuso (valor de datetime-local). */
export function isoToZonedLocal(iso: string, timeZone: string): string {
  const p = partsInZone(new Date(iso), timeZone);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Chave do dia (YYYY-MM-DD) de um instante, no fuso. */
export function zonedDayKey(iso: string, timeZone: string): string {
  return isoToZonedLocal(iso, timeZone).slice(0, 10);
}

export interface CalendarDay {
  key: string; // YYYY-MM-DD
  day: number;
  inMonth: boolean;
}

/** Grade mensal (semanas começando no domingo) para "YYYY-MM". */
export function monthGrid(month: string): CalendarDay[] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const start = new Date(first);
  start.setUTCDate(1 - first.getUTCDay());
  const days: CalendarDay[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    days.push({ key: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === m - 1 });
  }
  // Remove a última semana se estiver toda fora do mês.
  return days.slice(35).every((d) => !d.inMonth) ? days.slice(0, 35) : days;
}

/** Intervalo UTC [início, fim) que cobre toda a grade do mês, no fuso. */
export function monthRangeIso(month: string, timeZone: string): { from: string; to: string } {
  const grid = monthGrid(month);
  const from = zonedLocalToIso(`${grid[0]!.key}T00:00`, timeZone)!;
  const last = new Date(`${grid.at(-1)!.key}T00:00:00Z`);
  last.setUTCDate(last.getUTCDate() + 1);
  const to = zonedLocalToIso(`${last.toISOString().slice(0, 10)}T00:00`, timeZone)!;
  return { from, to };
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function currentMonth(timeZone: string, now = new Date()): string {
  return isoToZonedLocal(now.toISOString(), timeZone).slice(0, 7);
}

export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}
