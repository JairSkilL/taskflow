'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import ProgressRing from '@/components/ProgressRing';
import Spinner from '@/components/Spinner';
import { CategoryTag, PriorityTag } from '@/components/Tags';
import ProductivityChart, { buildBuckets } from '@/components/ProductivityChart';
import StreakCard from '@/components/StreakCard';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TasksContext';
import { CATEGORIES } from '@/lib/constants';
import { capitalize, describeDue, formatLong, isoFromTimestamp, parseISODate, todayISO } from '@/lib/dates';
import type { Period } from '@/lib/stats';

const PERIODS: { value: Period; label: string; note: string }[] = [
  { value: 'semana', label: 'Semana', note: 'en 7 días' },
  { value: 'mes', label: 'Mes', note: 'este mes' },
  { value: 'anio', label: 'Año', note: 'este año' },
];

const PERIOD_KEY = 'taskflow_period';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

const monthShort = new Intl.DateTimeFormat('es-PE', { month: 'short' });

export default function DashboardPage() {
  const { user } = useAuth();
  const { tasks, loading, error, reload, openCreate, openDetail } = useTasks();
  const [period, setPeriod] = useState<Period>('semana');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PERIOD_KEY) as Period | null;
      if (saved && PERIODS.some((p) => p.value === saved)) setPeriod(saved);
    } catch {
      /* sin almacenamiento: se usa la semana */
    }
  }, []);

  function choosePeriod(next: Period) {
    setPeriod(next);
    try {
      localStorage.setItem(PERIOD_KEY, next);
    } catch {
      /* ignorar */
    }
  }

  const periodDone = useMemo(() => buildBuckets(tasks, period).reduce((s, b) => s + b.value, 0), [tasks, period]);
  const periodNote = PERIODS.find((p) => p.value === period)!.note;

  useEffect(() => {
    document.title = 'Dashboard · TaskFlow';
  }, []);

  const data = useMemo(() => {
    const today = todayISO();
    const pending = tasks.filter((t) => t.status === 'pendiente');
    const done = tasks.filter((t) => t.status === 'completada');
    return {
      total: tasks.length,
      pending: pending.length,
      done: done.length,
      percent: tasks.length ? Math.round((done.length / tasks.length) * 100) : 0,
      highPending: pending.filter((t) => t.priority === 'alta').length,
      overdue: pending.filter((t) => t.dueDate && t.dueDate < today).length,
      doneToday: done.filter((t) => t.completedAt && isoFromTimestamp(t.completedAt) === today).length,
      byCategory: CATEGORIES.map((c) => {
        const list = tasks.filter((t) => t.category === c.value);
        return { ...c, total: list.length, done: list.filter((t) => t.status === 'completada').length };
      }).filter((c) => c.total > 0),
      upcoming: pending
        .filter((t) => t.dueDate)
        .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
        .slice(0, 5),
    };
  }, [tasks]);

  const firstName = user?.name.split(' ')[0] ?? '';

  if (loading) return <Spinner label="Cargando tu resumen…" />;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="display">
            {greeting()}, {firstName}
          </h1>
          <p className="page-sub">
            Hoy es {formatLong(todayISO())}.{' '}
            {data.pending === 0
              ? 'No tienes tareas pendientes.'
              : `Tienes ${data.pending} ${data.pending === 1 ? 'tarea pendiente' : 'tareas pendientes'}.`}
          </p>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Periodo del resumen">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              role="radio"
              aria-checked={period === p.value}
              className={period === p.value ? 'is-active' : ''}
              onClick={() => choosePeriod(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div className="alert alert-error">
          {error}{' '}
          <button className="link-btn" onClick={reload}>
            Reintentar
          </button>
        </div>
      )}

      {/* Resumen: una sola franja dividida, no cuatro tarjetas sueltas */}
      <section className="stat-strip" aria-label="Resumen de tareas">
        <div className="stat">
          <span className="stat-label">Total de tareas</span>
          <strong className="stat-value">{data.total}</strong>
          <span className="stat-note">
            {data.highPending} de prioridad alta {data.highPending === 1 ? 'pendiente' : 'pendientes'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Pendientes</span>
          <strong className="stat-value">{data.pending}</strong>
          <span className={`stat-note ${data.overdue ? 'is-danger' : ''}`}>
            {data.overdue ? `${data.overdue} ${data.overdue === 1 ? 'vencida' : 'vencidas'}` : 'Ninguna vencida'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Completadas</span>
          <strong className="stat-value">{data.done}</strong>
          <span className="stat-note">
            {data.doneToday} hoy, {periodDone} {periodNote}
          </span>
        </div>
        <div className="stat stat-ring">
          <div>
            <span className="stat-label">Progreso</span>
            <strong className="stat-value">{data.percent}%</strong>
            <span className="stat-note">del total completado</span>
          </div>
          <ProgressRing value={data.percent} />
        </div>
      </section>

      {data.total === 0 ? (
        <section className="panel onboarding">
          <h2>Empieza con tu primera tarea</h2>
          <p>Ponle un nombre, elige una categoría y, si quieres, una fecha límite. Aquí verás tu avance semana a semana.</p>
          <button className="btn btn-primary" onClick={() => openCreate()}>
            <Icon name="plus" size={16} /> Crear tarea
          </button>
        </section>
      ) : (
        <div className="dash-grid">
          <section className="panel panel-chart">
            <div className="panel-head">
              <h2>Productividad</h2>
            </div>
            <ProductivityChart tasks={tasks} period={period} />
          </section>

          <StreakCard tasks={tasks} />

          <section className="panel">
            <div className="panel-head">
              <h2>Avance por categoría</h2>
            </div>
            <ul className="cat-progress">
              {data.byCategory.map((c) => {
                const pct = Math.round((c.done / c.total) * 100);
                return (
                  <li key={c.value}>
                    <Link href={`/tasks?category=${c.value}`} className="cat-progress-row">
                      <CategoryTag category={c.value} />
                      <span className="cat-progress-count">
                        {c.done} de {c.total}
                      </span>
                    </Link>
                    <div
                      className="bar-track"
                      role="progressbar"
                      aria-label={`${c.label}: ${pct}%`}
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span className={`fill-${c.value}`} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel panel-deadlines">
            <div className="panel-head">
              <h2>Próximas fechas límite</h2>
              <Link href="/calendar" className="link">
                Ver calendario
              </Link>
            </div>
            {data.upcoming.length === 0 ? (
              <p className="muted">No tienes tareas pendientes con fecha límite. Agrega una fecha al crear o editar una tarea.</p>
            ) : (
              <ul className="deadline-list">
                {data.upcoming.map((t) => {
                  const due = describeDue(t.dueDate!, false, t.dueTime);
                  const date = parseISODate(t.dueDate!);
                  return (
                    <li key={t.id}>
                      <button className="deadline" onClick={() => openDetail(t.id)}>
                        <span className={`date-chip due-${due.tone}`}>
                          <strong>{date.getDate()}</strong>
                          <small>{monthShort.format(date).replace('.', '')}</small>
                        </span>
                        <span className="deadline-main">
                          <span className="deadline-title">{t.title}</span>
                          <span className="deadline-tags">
                            <CategoryTag category={t.category} />
                            <PriorityTag priority={t.priority} />
                          </span>
                        </span>
                        <span className={`deadline-when due-${due.tone}`}>{capitalize(due.text)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
