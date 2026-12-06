'use client';

import { useEffect, useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import TaskRow from '@/components/TaskRow';
import { useTasks } from '@/context/TasksContext';
import { PRIORITIES } from '@/lib/constants';
import { capitalize, formatLong, formatMonthYear, toISODate, todayISO } from '@/lib/dates';
import type { Task } from '@/lib/types';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAX_PILLS = 2;

/** Celdas del mes (semana de lunes a domingo), incluyendo días del mes anterior/siguiente */
function buildMonth(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // lunes = 0
  const start = new Date(year, month, 1 - offset);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { iso: toISODate(date), day: date.getDate(), inMonth: date.getMonth() === month };
  });
}

export default function CalendarPage() {
  const { tasks, loading, openCreate, openDetail, moveTask } = useTasks();
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropIso, setDropIso] = useState<string | null>(null);

  function dropOn(iso: string) {
    const task = tasks.find((t) => t.id === dragId);
    setDragId(null);
    setDropIso(null);
    if (!task || task.dueDate === iso) return;
    moveTask(task, iso);
    setSelected(iso);
  }

  useEffect(() => {
    document.title = 'Calendario · TaskFlow';
  }, []);

  const cells = useMemo(() => buildMonth(cursor.year, cursor.month), [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach((t) => {
      if (!t.dueDate) return;
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    });
    const order = { alta: 0, media: 1, baja: 2 };
    map.forEach((list) =>
      list.sort((a, b) =>
        a.status !== b.status ? (a.status === 'pendiente' ? -1 : 1) : order[a.priority] - order[b.priority],
      ),
    );
    return map;
  }, [tasks]);

  const withoutDate = tasks.filter((t) => !t.dueDate && t.status === 'pendiente').length;
  const selectedTasks = byDay.get(selected) ?? [];

  function move(delta: number) {
    setCursor(({ year, month }) => {
      const d = new Date(year, month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  function goToday() {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelected(today);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Calendario</h1>
          <p className="page-sub">Arrastra una tarea a otro día para reprogramarla.</p>
        </div>
      </header>

      <div className="cal-layout">
        <section className="panel cal-panel">
          <div className="cal-toolbar">
            <h2 className="cal-month">{capitalize(formatMonthYear(new Date(cursor.year, cursor.month, 1)))}</h2>
            <div className="cal-nav">
              <button className="btn btn-ghost btn-sm" onClick={goToday}>
                Hoy
              </button>
              <button className="icon-btn" onClick={() => move(-1)} aria-label="Mes anterior">
                <Icon name="left" />
              </button>
              <button className="icon-btn" onClick={() => move(1)} aria-label="Mes siguiente">
                <Icon name="right" />
              </button>
            </div>
          </div>

          {loading ? (
            <Spinner />
          ) : (
            <div className={`cal-grid ${dragId ? 'is-dragging' : ''}`} role="grid" aria-label="Calendario mensual">
              {WEEKDAYS.map((w) => (
                <div key={w} className="cal-weekday" role="columnheader">
                  {w}
                </div>
              ))}
              {cells.map((cell) => {
                const list = byDay.get(cell.iso) ?? [];
                const pending = list.filter((t) => t.status === 'pendiente');
                const classes = [
                  'cal-cell',
                  !cell.inMonth && 'is-out',
                  cell.iso === today && 'is-today',
                  cell.iso === selected && 'is-selected',
                  cell.iso < today && pending.length > 0 && 'has-overdue',
                  dropIso === cell.iso && 'is-drop',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <div
                    key={cell.iso}
                    className={classes}
                    role="gridcell"
                    tabIndex={0}
                    aria-selected={cell.iso === selected}
                    aria-label={`${formatLong(cell.iso)}: ${list.length} tareas`}
                    onClick={() => setSelected(cell.iso)}
                    onDoubleClick={() => openCreate({ dueDate: cell.iso })}
                    onDragOver={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropIso !== cell.iso) setDropIso(cell.iso);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropIso((d) => (d === cell.iso ? null : d));
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      dropOn(cell.iso);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(cell.iso);
                      }
                    }}
                  >
                    <span className="cal-day">{cell.day}</span>
                    <div className="cal-pills">
                      {list.slice(0, MAX_PILLS).map((t) => (
                        <button
                          key={t.id}
                          className={`cal-pill prio-${t.priority} ${t.status === 'completada' ? 'is-done' : ''} ${dragId === t.id ? 'is-dragged' : ''}`}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', t.id);
                            setDragId(t.id);
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setDropIso(null);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(t.id);
                          }}
                          title={`${t.title}. Arrástrala a otro día para reprogramarla`}
                        >
                          {t.title}
                        </button>
                      ))}
                      {list.length > MAX_PILLS && <span className="cal-more">+{list.length - MAX_PILLS} más</span>}
                    </div>
                    {/* En móvil se muestran puntos en lugar de títulos */}
                    {list.length > 0 && (
                      <span className="cal-dots" aria-hidden>
                        {list.slice(0, 3).map((t) => (
                          <i key={t.id} className={`prio-bg-${t.priority} ${t.status === 'completada' ? 'is-done' : ''}`} />
                        ))}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="cal-legend">
            <span>Prioridad:</span>
            {PRIORITIES.map((p) => (
              <span key={p.value} className="legend-item">
                <i className={`prio-bg-${p.value}`} aria-hidden /> {p.label}
              </span>
            ))}
            {withoutDate > 0 && (
              <span className="legend-note">
                {withoutDate} {withoutDate === 1 ? 'tarea pendiente no tiene' : 'tareas pendientes no tienen'} fecha
              </span>
            )}
          </div>
        </section>

        <aside className="panel day-panel" aria-live="polite">
          <div className="panel-head">
            <div>
              <h2>{selected === today ? 'Hoy' : capitalize(formatLong(selected))}</h2>
              {selected === today && <p className="panel-sub">{capitalize(formatLong(selected))}</p>}
            </div>
          </div>
          {selectedTasks.length === 0 ? (
            <p className="muted">No hay tareas para este día.</p>
          ) : (
            <ul className="task-list compact">
              {selectedTasks.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
          <button className="btn btn-ghost btn-block" onClick={() => openCreate({ dueDate: selected })}>
            <Icon name="plus" size={16} /> Agregar tarea para este día
          </button>
        </aside>
      </div>
    </div>
  );
}
