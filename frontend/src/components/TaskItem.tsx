'use client';

import { formatDate } from '@/lib/validation';
import type { Task } from '@/lib/types';
import StatusBadge from './StatusBadge';

interface TaskItemProps {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export default function TaskItem({ task, onToggle, onEdit, onDelete }: TaskItemProps) {
  const done = task.status === 'completada';

  return (
    <li className={`task-item ${done ? 'is-done' : ''}`}>
      <button
        className={`check ${done ? 'checked' : ''}`}
        onClick={() => onToggle(task)}
        aria-label={done ? 'Marcar como pendiente' : 'Marcar como completada'}
        title={done ? 'Marcar como pendiente' : 'Marcar como completada'}
      >
        {done && (
          <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden>
            <path d="M4 10.5l4 4L16 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <div className="task-body">
        <div className="task-title-row">
          <h3 className="task-title">{task.title}</h3>
          <StatusBadge status={task.status} />
        </div>
        {task.description && <p className="task-desc">{task.description}</p>}
        <p className="task-meta">
          Creada el {formatDate(task.createdAt)}
          {done && task.completedAt && <> · Completada el {formatDate(task.completedAt)}</>}
        </p>
      </div>

      <div className="task-actions">
        <button className="btn btn-sm btn-ghost" onClick={() => onToggle(task)}>
          {done ? 'Reabrir' : 'Completar'}
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => onEdit(task)}>
          Editar
        </button>
        <button className="btn btn-sm btn-ghost danger-text" onClick={() => onDelete(task)}>
          Eliminar
        </button>
      </div>
    </li>
  );
}
