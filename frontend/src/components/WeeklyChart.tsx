'use client';

import { useMemo, useState } from 'react';
import { addDays, capitalize, isoFromTimestamp, parseISODate, todayISO } from '@/lib/dates';
import type { Task } from '@/lib/types';

const weekday = new Intl.DateTimeFormat('es-PE', { weekday: 'short' });
const fullDay = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'short' });

/** Barras: tareas completadas por día en los últimos 7 días */
export default function WeeklyChart({ tasks }: { tasks: Task[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const days = useMemo(() => {
    const today = todayISO();
    const counts = new Map<string, number>();
    tasks.forEach((t) => {
      if (t.status === 'completada' && t.completedAt) {
        const day = isoFromTimestamp(t.completedAt);
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    });
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(today, i - 6);
      const date = parseISODate(iso);
      return {
        iso,
        isToday: i === 6,
        label: i === 6 ? 'Hoy' : capitalize(weekday.format(date).replace('.', '')),
        full: capitalize(fullDay.format(date).replace('.', '')),
        value: counts.get(iso) ?? 0,
      };
    });
  }, [tasks]);

  const max = Math.max(4, ...days.map((d) => d.value));
  const total = days.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="weekly">
      <p className="panel-sub">
        {total === 0 ? 'Aún no completas tareas esta semana' : `${total} ${total === 1 ? 'tarea completada' : 'tareas completadas'} en 7 días`}
      </p>
      <div className="weekly-plot" onMouseLeave={() => setHover(null)}>
        {/* línea guía en el valor máximo */}
        <div className="weekly-grid" aria-hidden>
          <span style={{ bottom: '100%' }}>{max}</span>
          <span style={{ bottom: '50%' }}>{Math.round(max / 2)}</span>
          <span style={{ bottom: '0%' }}>0</span>
        </div>
        {days.map((d, i) => (
          <button
            key={d.iso}
            type="button"
            className={`weekly-col ${d.isToday ? 'is-today' : ''} ${hover === i ? 'is-hover' : ''}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${d.full}: ${d.value} completadas`}
          >
            <span className="weekly-bar-area">
              {(hover === i || (hover === null && d.isToday)) && (
                <span className="weekly-tip" style={{ bottom: `calc(${(d.value / max) * 100}% + 8px)` }}>
                  {hover === i ? `${d.full}: ` : ''}
                  <strong>{d.value}</strong>
                </span>
              )}
              <span className="weekly-bar" style={{ height: d.value ? `${(d.value / max) * 100}%` : '2px' }} />
            </span>
            <span className="weekly-label">{d.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
