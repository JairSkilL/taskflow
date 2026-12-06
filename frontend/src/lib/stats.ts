import { addDays, isoFromTimestamp, todayISO } from './dates';
import type { Task } from './types';

/** Días (YYYY-MM-DD) en los que se completó al menos una tarea */
export function completionDays(tasks: Task[]): Set<string> {
  const days = new Set<string>();
  tasks.forEach((t) => {
    if (t.status === 'completada' && t.completedAt) days.add(isoFromTimestamp(t.completedAt));
  });
  return days;
}

/**
 * Racha: días seguidos completando al menos una tarea.
 * Si hoy todavía no completas nada, la racha de ayer sigue viva hasta medianoche.
 */
export function computeStreak(tasks: Task[]) {
  const days = completionDays(tasks);
  const today = todayISO();
  const completedToday = days.has(today);

  let current = 0;
  let cursor = completedToday ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Mejor racha histórica
  let best = 0;
  const sorted = [...days].sort();
  let run = 0;
  let prev = '';
  for (const day of sorted) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(today, i - 6);
    return { iso, done: days.has(iso), isToday: i === 6 };
  });

  return { current, best: Math.max(best, current), completedToday, last7 };
}

export type Period = 'semana' | 'mes' | 'anio';
