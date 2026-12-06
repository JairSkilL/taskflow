'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import TaskRow from '@/components/TaskRow';
import { useTasks } from '@/context/TasksContext';
import { CATEGORIES, PRIORITIES } from '@/lib/constants';
import type { Task, TaskCategory, TaskPriority } from '@/lib/types';

type StatusFilter = 'todas' | 'pendiente' | 'completada';
type SortKey = 'recientes' | 'fecha' | 'prioridad';

/** Minúsculas y sin tildes, para que “programacion” encuentre “programación” */
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const PRIORITY_ORDER: Record<TaskPriority, number> = { alta: 0, media: 1, baja: 2 };

function sortTasks(list: Task[], key: SortKey) {
  const copy = [...list];
  if (key === 'fecha') {
    copy.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  } else if (key === 'prioridad') {
    copy.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }
  // pendientes primero, completadas al final
  return copy.sort((a, b) => (a.status === b.status ? 0 : a.status === 'pendiente' ? -1 : 1));
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <TasksView />
    </Suspense>
  );
}

function TasksView() {
  const { tasks, loading, error, reload, openCreate } = useTasks();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = params.get('category');
  const category: TaskCategory | 'todas' = CATEGORIES.some((c) => c.value === categoryParam)
    ? (categoryParam as TaskCategory)
    : 'todas';

  const [status, setStatus] = useState<StatusFilter>('todas');
  const [priority, setPriority] = useState<TaskPriority | 'todas'>('todas');
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);
  const [sort, setSort] = useState<SortKey>('recientes');

  useEffect(() => {
    document.title = 'Tareas · TaskFlow';
  }, []);

  // La búsqueda global (barra superior) llega como ?q=
  useEffect(() => {
    if (qParam) setSearch(qParam);
  }, [qParam]);

  function setCategory(value: TaskCategory | 'todas') {
    router.replace(value === 'todas' ? pathname : `${pathname}?category=${value}`, { scroll: false });
  }

  // Lista filtrada por categoría, prioridad y búsqueda (antes del estado, para contar por estado)
  const base = useMemo(() => {
    const q = normalize(search.trim());
    return tasks.filter(
      (t) =>
        (category === 'todas' || t.category === category) &&
        (priority === 'todas' || t.priority === priority) &&
        (!q ||
          normalize(t.title).includes(q) ||
          normalize(t.description).includes(q) ||
          t.subtasks.some((s) => normalize(s.title).includes(q))),
    );
  }, [tasks, category, priority, search]);

  const counts = {
    todas: base.length,
    pendiente: base.filter((t) => t.status === 'pendiente').length,
    completada: base.filter((t) => t.status === 'completada').length,
  };

  const visible = useMemo(
    () => sortTasks(status === 'todas' ? base : base.filter((t) => t.status === status), sort),
    [base, status, sort],
  );

  const hasFilters = category !== 'todas' || priority !== 'todas' || search.trim() !== '' || status !== 'todas';

  function clearFilters() {
    setStatus('todas');
    setPriority('todas');
    setSearch('');
    setCategory('todas');
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Tareas</h1>
          <p className="page-sub">Organiza, filtra y completa tus actividades.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openCreate(category !== 'todas' ? { category } : undefined)}>
          <Icon name="plus" size={16} /> Nueva tarea
        </button>
      </header>

      <section className="filters" aria-label="Filtros">
        <label className="search-box">
          <Icon name="search" size={17} />
          <input
            type="search"
            placeholder="Buscar por nombre o descripción"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar tareas"
          />
        </label>

        <div className="filter-line">
          <span className="filter-name">Estado</span>
          <div className="chips" role="group" aria-label="Estado">
            {(
              [
                ['todas', 'Todas'],
                ['pendiente', 'Pendientes'],
                ['completada', 'Completadas'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className={`chip ${status === value ? 'active' : ''}`}
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {label} <span className="chip-count">{counts[value]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-line">
          <span className="filter-name">Categoría</span>
          <div className="chips" role="group" aria-label="Categoría">
            <button
              className={`chip ${category === 'todas' ? 'active' : ''}`}
              aria-pressed={category === 'todas'}
              onClick={() => setCategory('todas')}
            >
              Todas
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                className={`chip ${category === c.value ? 'active' : ''}`}
                aria-pressed={category === c.value}
                onClick={() => setCategory(c.value)}
              >
                <span className={`dot cat-${c.value}`} aria-hidden />
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-line">
          <span className="filter-name">Prioridad</span>
          <div className="chips" role="group" aria-label="Prioridad">
            <button
              className={`chip ${priority === 'todas' ? 'active' : ''}`}
              aria-pressed={priority === 'todas'}
              onClick={() => setPriority('todas')}
            >
              Todas
            </button>
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                className={`chip ${priority === p.value ? 'active' : ''}`}
                aria-pressed={priority === p.value}
                onClick={() => setPriority(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="list-head">
        <p>
          {visible.length} {visible.length === 1 ? 'tarea' : 'tareas'}
          {hasFilters && (
            <button className="link-btn" onClick={clearFilters}>
              Quitar filtros
            </button>
          )}
        </p>
        <label className="sort">
          Ordenar por
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="recientes">Más recientes</option>
            <option value="fecha">Fecha límite</option>
            <option value="prioridad">Prioridad</option>
          </select>
        </label>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}{' '}
          <button className="link-btn" onClick={reload}>
            Reintentar
          </button>
        </div>
      )}

      {loading ? (
        <Spinner label="Cargando tareas…" />
      ) : visible.length === 0 ? (
        <div className="empty">
          {tasks.length === 0 ? (
            <>
              <h2>Todavía no tienes tareas</h2>
              <p>Crea la primera y aparecerá aquí, lista para completar.</p>
              <button className="btn btn-primary" onClick={() => openCreate()}>
                <Icon name="plus" size={16} /> Crear tarea
              </button>
            </>
          ) : (
            <>
              <h2>Ninguna tarea coincide</h2>
              <p>Prueba con otra búsqueda o quita los filtros.</p>
              <button className="btn btn-ghost" onClick={clearFilters}>
                Quitar filtros
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="task-list">
          {visible.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      )}
    </div>
  );
}
