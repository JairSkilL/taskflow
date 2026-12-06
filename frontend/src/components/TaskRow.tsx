'use client';

import { useTasks } from '@/context/TasksContext';
import { RichText } from '@/lib/richtext';
import type { Task } from '@/lib/types';
import Icon from './Icon';
import { AttachmentTag, CategoryTag, DueTag, PriorityTag, SubtaskTag } from './Tags';

/** Fila de tarea: casilla para completar, etiquetas, favorita y acciones */
export default function TaskRow({ task }: { task: Task }) {
  const { toggleTask, toggleFavorite, openDetail, openEdit, askDelete } = useTasks();
  const done = task.status === 'completada';

  return (
    <li className={`task-row ${done ? 'is-done' : ''}`}>
      <button
        className={`check ${done ? 'checked' : ''}`}
        onClick={() => toggleTask(task)}
        aria-label={done ? `Marcar “${task.title}” como pendiente` : `Completar “${task.title}”`}
        title={done ? 'Marcar como pendiente' : 'Marcar como completada'}
      >
        {done && <Icon name="check" size={14} />}
      </button>

      <div className="task-main">
        <button className="task-title" onClick={() => openDetail(task.id)}>
          {task.title}
        </button>
        {task.description && <RichText text={task.description} className="task-desc clamp-2" />}
        <div className="task-tags">
          <CategoryTag category={task.category} />
          <PriorityTag priority={task.priority} />
          {task.dueDate && <DueTag dueDate={task.dueDate} dueTime={task.dueTime} done={done} />}
          <SubtaskTag subtasks={task.subtasks} />
          <AttachmentTag count={task.attachments.length} />
          {done && <span className="tag tag-status">Completada</span>}
        </div>
      </div>

      <div className="task-actions">
        <button
          className={`icon-btn star-btn ${task.favorite ? 'is-on' : ''}`}
          onClick={() => toggleFavorite(task)}
          aria-label={task.favorite ? `Quitar “${task.title}” de favoritos` : `Agregar “${task.title}” a favoritos`}
          aria-pressed={task.favorite}
          title={task.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        >
          <Icon name="star" size={17} filled={task.favorite} />
        </button>
        <button className="icon-btn hover-only" onClick={() => openEdit(task)} aria-label={`Editar “${task.title}”`} title="Editar">
          <Icon name="edit" size={17} />
        </button>
        <button
          className="icon-btn icon-danger hover-only"
          onClick={() => askDelete(task)}
          aria-label={`Eliminar “${task.title}”`}
          title="Eliminar"
        >
          <Icon name="trash" size={17} />
        </button>
      </div>
    </li>
  );
}
