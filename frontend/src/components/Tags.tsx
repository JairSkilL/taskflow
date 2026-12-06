import { categoryLabel, priorityInfo } from '@/lib/constants';
import { describeDue } from '@/lib/dates';
import type { Subtask, TaskCategory, TaskPriority } from '@/lib/types';
import Icon from './Icon';

/** Categoría: punto de color + nombre (el color nunca va solo) */
export function CategoryTag({ category }: { category: TaskCategory }) {
  return (
    <span className="tag tag-category">
      <span className={`dot cat-${category}`} aria-hidden />
      {categoryLabel(category)}
    </span>
  );
}

/** Prioridad: barras de señal (1-3) + nombre */
export function PriorityTag({ priority }: { priority: TaskPriority }) {
  const info = priorityInfo(priority);
  return (
    <span className={`tag tag-priority prio-${priority}`} title={`Prioridad ${info.label.toLowerCase()}`}>
      <span className="signal" aria-hidden>
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= info.level ? 'on' : ''} />
        ))}
      </span>
      {info.label}
    </span>
  );
}

export function DueTag({ dueDate, dueTime = null, done = false }: { dueDate: string; dueTime?: string | null; done?: boolean }) {
  const due = describeDue(dueDate, done, dueTime);
  return (
    <span className={`tag tag-due due-${due.tone}`}>
      <Icon name="clock" size={13} />
      {due.text}
    </span>
  );
}

/** Progreso de subtareas: mini anillo + "2/4" */
export function SubtaskTag({ subtasks }: { subtasks: Subtask[] }) {
  if (!subtasks.length) return null;
  const done = subtasks.filter((s) => s.done).length;
  const pct = done / subtasks.length;
  const r = 5.5;
  const c = 2 * Math.PI * r;
  return (
    <span className={`tag tag-subtasks ${done === subtasks.length ? 'all-done' : ''}`} title={`${done} de ${subtasks.length} subtareas`}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r={r} fill="none" strokeWidth="2" className="mini-ring-track" />
        <circle
          cx="7"
          cy="7"
          r={r}
          fill="none"
          strokeWidth="2"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform="rotate(-90 7 7)"
          className="mini-ring"
        />
      </svg>
      {done}/{subtasks.length}
    </span>
  );
}

export function AttachmentTag({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="tag" title={`${count} ${count === 1 ? 'archivo adjunto' : 'archivos adjuntos'}`}>
      <Icon name="paperclip" size={13} />
      {count}
    </span>
  );
}
