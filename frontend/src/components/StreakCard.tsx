'use client';

import { useMemo } from 'react';
import { capitalize, parseISODate } from '@/lib/dates';
import { computeStreak } from '@/lib/stats';
import type { Task } from '@/lib/types';
import Icon from './Icon';

const dayLetter = new Intl.DateTimeFormat('es-PE', { weekday: 'narrow' });
const dayFull = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

/** Racha de días consecutivos completando al menos una tarea */
export default function StreakCard({ tasks }: { tasks: Task[] }) {
  const streak = useMemo(() => computeStreak(tasks), [tasks]);
  const active = streak.current > 0;

  let message: string;
  if (!active) message = 'Completa una tarea hoy para empezar una racha.';
  else if (!streak.completedToday) message = 'Completa una tarea hoy para no perder tu racha.';
  else if (streak.current >= streak.best && streak.current > 1) message = '¡Es tu mejor racha! Sigue así.';
  else message = 'Ya sumaste el día de hoy.';

  return (
    <section className={`panel streak ${active ? 'is-active' : ''}`} aria-label="Racha de días">
      <div className="panel-head">
        <h2>Racha</h2>
        <span className="streak-best">Mejor: {streak.best} {streak.best === 1 ? 'día' : 'días'}</span>
      </div>

      <div className="streak-main">
        <span className="streak-flame" aria-hidden>
          <Icon name="flame" size={26} filled={active} />
        </span>
        <div>
          <strong className="streak-value">{streak.current}</strong>
          <span className="streak-unit">{streak.current === 1 ? 'día seguido' : 'días seguidos'}</span>
        </div>
      </div>

      <ol className="streak-days" aria-label="Últimos 7 días">
        {streak.last7.map((d) => {
          const date = parseISODate(d.iso);
          return (
            <li
              key={d.iso}
              className={`${d.done ? 'done' : ''} ${d.isToday ? 'today' : ''}`}
              title={`${capitalize(dayFull.format(date))}: ${d.done ? 'completaste tareas' : 'sin tareas completadas'}`}
            >
              <span className="streak-dot">{d.done && <Icon name="check" size={12} />}</span>
              <small>{dayLetter.format(date).toUpperCase()}</small>
            </li>
          );
        })}
      </ol>

      <p className="streak-msg">{message}</p>
    </section>
  );
}
