'use client';

import { useMemo, useState } from 'react';
import { addDays, capitalize, isoFromTimestamp, parseISODate, todayISO } from '@/lib/dates';
import type { Period } from '@/lib/stats';
import type { Task } from '@/lib/types';

const weekday = new Intl.DateTimeFormat('es-PE', { weekday: 'short' });
const fullDay = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'short' });
const monthName = new Intl.DateTimeFormat('es-PE', { month: 'short' });
const monthLong = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' });

interface Bucket {
  key: string;
  label: string;
  full: string;
  value: number;
  isCurrent: boolean;
  showLabel: boolean;
}

/** Agrupa las tareas completadas por día (semana/mes) o por mes (año) */
export function buildBuckets(tasks: Task[], period: Period): Bucket[] {
  const today = todayISO();
  const counts = new Map<string, number>();
  tasks.forEach((t) => {
    if (t.status !== 'completada' || !t.completedAt) return;
    const day = isoFromTimestamp(t.completedAt);
    const key = period === 'anio' ? day.slice(0, 7) : day;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  if (period === 'semana') {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(today, i - 6);
      const date = parseISODate(iso);
      return {
        key: iso,
        label: i === 6 ? 'Hoy' : capitalize(weekday.format(date).replace('.', '')),
        full: capitalize(fullDay.format(date).replace('.', '')),
        value: counts.get(iso) ?? 0,
        isCurrent: i === 6,
        showLabel: true,
      };
    });
  }

  if (period === 'mes') {
    const [y, m] = today.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    return Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const iso = `${today.slice(0, 8)}${String(day).padStart(2, '0')}`;
      return {
        key: iso,
        label: String(day),
        full: capitalize(fullDay.format(parseISODate(iso)).replace('.', '')),
        value: counts.get(iso) ?? 0,
        isCurrent: iso === today,
        showLabel: day === 1 || day % 5 === 0 || iso === today,
      };
    });
  }

  const year = today.slice(0, 4);
  return Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    const date = new Date(Number(year), i, 1);
    return {
      key,
      label: capitalize(monthName.format(date).replace('.', '')),
      full: capitalize(monthLong.format(date)),
      value: counts.get(key) ?? 0,
      isCurrent: key === today.slice(0, 7),
      showLabel: true,
    };
  });
}

const PERIOD_TEXT: Record<Period, string> = {
  semana: 'en los últimos 7 días',
  mes: 'este mes',
  anio: 'este año',
};

/** Gráfico de barras: tareas completadas en el periodo elegido */
export default function ProductivityChart({ tasks, period }: { tasks: Task[]; period: Period }) {
  const [hover, setHover] = useState<number | null>(null);
  const buckets = useMemo(() => buildBuckets(tasks, period), [tasks, period]);

  const max = Math.max(4, ...buckets.map((b) => b.value));
  const total = buckets.reduce((sum, b) => sum + b.value, 0);
  const best = buckets.reduce((a, b) => (b.value > a.value ? b : a), buckets[0]);
  const dense = buckets.length > 12;

  return (
    <div className="weekly">
      <p className="panel-sub">
        {total === 0
          ? `Aún no completas tareas ${PERIOD_TEXT[period]}`
          : `${total} ${total === 1 ? 'tarea completada' : 'tareas completadas'} ${PERIOD_TEXT[period]}`}
        {total > 0 && best.value > 1 && (
          <>
            . Tu mejor {period === 'anio' ? 'mes' : 'día'}: {best.full.toLowerCase()}
          </>
        )}
      </p>
      <div
        className={`weekly-plot ${dense ? 'is-dense' : ''}`}
        style={{ gridTemplateColumns: `repeat(${buckets.length}, 1fr)` }}
        onMouseLeave={() => setHover(null)}
      >
        <div className="weekly-grid" aria-hidden>
          <span style={{ bottom: '100%' }}>{max}</span>
          <span style={{ bottom: '50%' }}>{Math.round(max / 2)}</span>
          <span style={{ bottom: '0%' }}>0</span>
        </div>
        {buckets.map((b, i) => {
          const showTip = hover === i || (hover === null && b.isCurrent && b.value > 0);
          return (
            <button
              key={b.key}
              type="button"
              className={`weekly-col ${b.isCurrent ? 'is-today' : ''} ${hover === i ? 'is-hover' : ''}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${b.full}: ${b.value} completadas`}
            >
              <span className="weekly-bar-area">
                {showTip && (
                  <span
                    className={`weekly-tip ${i < 2 ? 'tip-left' : i > buckets.length - 3 ? 'tip-right' : ''}`}
                    style={{ bottom: `calc(${(b.value / max) * 100}% + 8px)` }}
                  >
                    {hover === i ? `${b.full}: ` : ''}
                    <strong>{b.value}</strong>
                  </span>
                )}
                <span className="weekly-bar" style={{ height: b.value ? `${(b.value / max) * 100}%` : '2px' }} />
              </span>
              <span className="weekly-label">{b.showLabel ? b.label : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
