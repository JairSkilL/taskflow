'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTasks } from '@/context/TasksContext';
import { categoryLabel } from '@/lib/constants';
import { stripMarks } from '@/lib/richtext';
import { useDismiss } from '@/lib/useDismiss';
import Icon from './Icon';
import { DueTag } from './Tags';

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Buscador global de tareas (Ctrl + K). Busca en título, descripción, subtareas y categoría. */
export default function GlobalSearch({ compact = false }: { compact?: boolean }) {
  const { tasks, openDetail } = useTasks();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(boxRef, open, close);

  // Atajo de teclado: Ctrl/Cmd + K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return tasks
      .filter((t) =>
        normalize(
          [t.title, stripMarks(t.description), categoryLabel(t.category), ...t.subtasks.map((s) => s.title)].join(' '),
        ).includes(q),
      )
      .sort((a, b) => (a.status === b.status ? 0 : a.status === 'pendiente' ? -1 : 1))
      .slice(0, 7);
  }, [tasks, query]);

  useEffect(() => setActive(0), [query]);

  function choose(index: number) {
    const task = results[index];
    if (!task) return;
    openDetail(task.id);
    setOpen(false);
    setQuery('');
  }

  function seeAll() {
    router.push(`/tasks?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length) choose(active);
      else if (query.trim()) seeAll();
    }
  }

  const showPanel = open && query.trim().length > 0;

  return (
    <div className={`gsearch ${compact ? 'gsearch-compact' : ''} ${open ? 'is-open' : ''}`} ref={boxRef}>
      {compact && !open ? (
        <button
          className="icon-btn"
          aria-label="Buscar tareas"
          onClick={() => {
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
        >
          <Icon name="search" />
        </button>
      ) : (
        <label className="gsearch-box">
          <Icon name="search" size={17} />
          <input
            ref={inputRef}
            type="search"
            placeholder="Buscar tareas"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            aria-label="Buscar tareas"
            aria-expanded={showPanel}
            aria-controls="gsearch-results"
            role="combobox"
            aria-autocomplete="list"
          />
          {!compact && <kbd className="kbd">Ctrl K</kbd>}
          {compact && (
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar búsqueda">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
      )}

      {showPanel && (
        <div className="gsearch-panel" id="gsearch-results" role="listbox">
          {results.length === 0 ? (
            <p className="gsearch-empty">No hay tareas que coincidan con “{query.trim()}”.</p>
          ) : (
            <ul>
              {results.map((t, i) => (
                <li key={t.id} role="option" aria-selected={i === active}>
                  <button
                    className={`gsearch-item ${i === active ? 'is-active' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(i)}
                  >
                    <span className={`gsearch-status ${t.status === 'completada' ? 'done' : ''}`}>
                      {t.status === 'completada' && <Icon name="check" size={11} />}
                    </span>
                    <span className="gsearch-title">{t.title}</span>
                    <span className="gsearch-meta">
                      <span className={`dot cat-${t.category}`} aria-hidden />
                      {categoryLabel(t.category)}
                      {t.dueDate && <DueTag dueDate={t.dueDate} dueTime={t.dueTime} done={t.status === 'completada'} />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button className="gsearch-all" onClick={seeAll}>
            Ver todos los resultados en Tareas
          </button>
        </div>
      )}
    </div>
  );
}
