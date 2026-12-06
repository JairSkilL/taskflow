// Utilidades de fecha. Las fechas límite viajan como texto "YYYY-MM-DD" (sin zona horaria)
// y la hora opcional como "HH:MM".

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Hora local "HH:MM" */
export function nowHHMM(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((parseISODate(toISO).getTime() - parseISODate(fromISO).getTime()) / 86_400_000);
}

const short = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' });
const long = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
const monthYear = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' });
const weekdayName = new Intl.DateTimeFormat('es-PE', { weekday: 'long' });

export const formatShort = (iso: string) => short.format(parseISODate(iso)).replace('.', '');
export const formatLong = (iso: string) => long.format(parseISODate(iso));
export const formatMonthYear = (date: Date) => monthYear.format(date);
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "09:00" -> "9:00 a. m." */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'a. m.' : 'p. m.';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${pad(m)} ${suffix}`;
}

/** "hoy", "mañana", "el jueves", "el 15 dic" (para usar dentro de una frase) */
export function relativeDay(iso: string): string {
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return 'hoy';
  if (diff === 1) return 'mañana';
  if (diff === -1) return 'ayer';
  if (diff > 1 && diff < 7) return `el ${weekdayName.format(parseISODate(iso))}`;
  return `el ${formatShort(iso)}`;
}

/** "mañana a las 9:00 a. m." */
export function describeDeadline(dueDate: string, dueTime: string | null): string {
  const day = relativeDay(dueDate);
  return dueTime ? `${day} a las ${formatTime(dueTime)}` : day;
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'normal';

/** Texto corto para la fecha límite: "Hoy, 9:00 a. m.", "Mañana", "Venció el 10 nov"... */
export function describeDue(iso: string, done = false, time: string | null = null): { text: string; tone: DueTone } {
  const diff = daysBetween(todayISO(), iso);
  const withTime = (text: string) => (time ? `${text}, ${formatTime(time)}` : text);
  if (done) return { text: formatShort(iso), tone: 'normal' };
  if (diff < 0) return { text: `Venció el ${formatShort(iso)}`, tone: 'overdue' };
  if (diff === 0) return { text: withTime('Hoy'), tone: 'today' };
  if (diff === 1) return { text: withTime('Mañana'), tone: 'soon' };
  if (diff < 7) return { text: withTime(capitalize(weekdayName.format(parseISODate(iso)))), tone: 'soon' };
  return { text: withTime(formatShort(iso)), tone: 'normal' };
}

/** Fecha ISO local (YYYY-MM-DD) a partir de un timestamp del servidor */
export function isoFromTimestamp(timestamp: string): string {
  return toISODate(new Date(timestamp));
}

export function formatDateTime(timestamp: string): string {
  return new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(timestamp));
}

/** "Ahora", "Hace 5 min", "Hace 2 h", "Ayer", "3 dic" */
export function timeAgo(timestamp: string): string {
  const seconds = (Date.now() - new Date(timestamp).getTime()) / 1000;
  if (seconds < 60) return 'Ahora';
  if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
  if (seconds < 86_400) return `Hace ${Math.floor(seconds / 3600)} h`;
  const iso = isoFromTimestamp(timestamp);
  if (daysBetween(iso, todayISO()) === 1) return 'Ayer';
  return formatShort(iso);
}
