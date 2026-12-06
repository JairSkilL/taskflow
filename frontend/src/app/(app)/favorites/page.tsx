'use client';

import { useEffect, useMemo } from 'react';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import TaskRow from '@/components/TaskRow';
import { useTasks } from '@/context/TasksContext';

export default function FavoritesPage() {
  const { tasks, loading } = useTasks();

  useEffect(() => {
    document.title = 'Favoritos · TaskFlow';
  }, []);

  const { pending, done } = useMemo(() => {
    const favs = tasks.filter((t) => t.favorite);
    const byDate = (a: (typeof favs)[number], b: (typeof favs)[number]) =>
      (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
    return {
      pending: favs.filter((t) => t.status === 'pendiente').sort(byDate),
      done: favs.filter((t) => t.status === 'completada'),
    };
  }, [tasks]);

  const total = pending.length + done.length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Favoritos</h1>
          <p className="page-sub">
            {total === 0
              ? 'Las tareas que marques con la estrella aparecerán aquí.'
              : `${total} ${total === 1 ? 'tarea marcada' : 'tareas marcadas'} con estrella.`}
          </p>
        </div>
      </header>

      {loading ? (
        <Spinner label="Cargando favoritos…" />
      ) : total === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Icon name="star" size={22} />
          </span>
          <h2>Aún no tienes favoritos</h2>
          <p>Toca la estrella de cualquier tarea para tenerla siempre a mano en esta sección.</p>
        </div>
      ) : (
        <>
          {pending.length > 0 && (
            <section className="fav-group">
              <h2 className="group-title">
                Pendientes <span>{pending.length}</span>
              </h2>
              <ul className="task-list">
                {pending.map((t) => (
                  <TaskRow key={t.id} task={t} />
                ))}
              </ul>
            </section>
          )}
          {done.length > 0 && (
            <section className="fav-group">
              <h2 className="group-title">
                Completadas <span>{done.length}</span>
              </h2>
              <ul className="task-list">
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
