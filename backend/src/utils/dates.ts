export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Suma días a una fecha YYYY-MM-DD */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Hora local "HH:MM" enviada por el cliente (o null) */
export function resolveNow(value: unknown): string | null {
  return typeof value === 'string' && HHMM.test(value) ? value : null;
}

/** Minutos que faltan para el vencimiento. Ambos lados son hora local del usuario, así que no importa la zona. */
export function minutesUntil(today: string, now: string, dueDate: string, dueTime: string | null | undefined): number {
  const stamp = (date: string, time: string) => Date.parse(`${date}T${time}:00Z`) / 60_000;
  // Sin hora, la tarea vence al terminar el día
  return Math.floor(stamp(dueDate, dueTime ?? '23:59') - stamp(today, now));
}

/** Fecha y hora locales en una zona horaria (para avisar con el celular cerrado) */
export function localNow(timeZone: string, at = new Date()): { today: string; now: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(at);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
    return { today: `${get('year')}-${get('month')}-${get('day')}`, now: `${get('hour')}:${get('minute')}` };
  } catch {
    return { today: at.toISOString().slice(0, 10), now: at.toISOString().slice(11, 16) };
  }
}

/** Fecha "hoy" enviada por el cliente (respeta su zona horaria) o la del servidor */
export function resolveToday(value: unknown): string {
  return typeof value === 'string' && ISO_DATE.test(value) ? value : new Date().toISOString().slice(0, 10);
}
