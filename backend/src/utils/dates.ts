export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Suma días a una fecha YYYY-MM-DD */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Fecha "hoy" enviada por el cliente (respeta su zona horaria) o la del servidor */
export function resolveToday(value: unknown): string {
  return typeof value === 'string' && ISO_DATE.test(value) ? value : new Date().toISOString().slice(0, 10);
}
