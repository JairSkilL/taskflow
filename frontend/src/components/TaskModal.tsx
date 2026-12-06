'use client';

import { useRef, useState, type FormEvent } from 'react';
import { CATEGORIES, PRIORITIES } from '@/lib/constants';
import { ACCEPTED_FILES, MAX_ATTACHMENTS, checkFile, fileKind, formatSize } from '@/lib/files';
import type { Task, TaskCategory, TaskInput, TaskPriority } from '@/lib/types';
import { validateTask, type Errors } from '@/lib/validation';
import { FileIcon } from './FileIcon';
import Icon from './Icon';
import Modal from './Modal';
import RichEditor from './RichEditor';

/** Subtareas y archivos que se agregan al crear la tarea */
export interface TaskExtras {
  subtasks: string[];
  files: File[];
}

interface TaskModalProps {
  task?: Task;
  prefill?: Partial<TaskInput>;
  onSubmit: (input: TaskInput, extras?: TaskExtras) => Promise<boolean>;
  onClose: () => void;
}

/** Formulario para crear o editar una tarea */
export default function TaskModal({ task, prefill, onSubmit, onClose }: TaskModalProps) {
  const editing = Boolean(task);
  const [title, setTitle] = useState(task?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? prefill?.description ?? '');
  const [category, setCategory] = useState<TaskCategory>(task?.category ?? prefill?.category ?? 'personal');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? prefill?.priority ?? 'media');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? prefill?.dueDate ?? '');
  const [dueTime, setDueTime] = useState(task?.dueTime ?? prefill?.dueTime ?? '');
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [subDraft, setSubDraft] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [errors, setErrors] = useState<Errors<'title' | 'description'>>({});
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function addSubtask() {
    const text = subDraft.trim();
    if (!text) return;
    setSubtasks((list) => [...list, text.slice(0, 120)]);
    setSubDraft('');
  }

  function pickFiles(list: FileList | null) {
    if (!list) return;
    const accepted: File[] = [];
    for (const file of Array.from(list)) {
      const problem = checkFile(file);
      if (problem) setFileError(problem);
      else accepted.push(file);
    }
    setFiles((current) => [...current, ...accepted].slice(0, MAX_ATTACHMENTS));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validateTask(title, description);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    const pendingSub = subDraft.trim();
    const ok = await onSubmit(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        dueDate: dueDate || null,
        dueTime: dueDate && dueTime ? dueTime : null,
      },
      editing ? undefined : { subtasks: pendingSub ? [...subtasks, pendingSub] : subtasks, files },
    );
    if (!ok) setSubmitting(false);
  }

  return (
    <Modal title={editing ? 'Editar tarea' : 'Crear nueva tarea'} onClose={onClose} wide>
      <form onSubmit={handleSubmit} noValidate className="task-form">
        <div className="field">
          <label htmlFor="task-title">Nombre de la tarea</label>
          <input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Terminar proyecto de programación"
            maxLength={100}
            aria-invalid={Boolean(errors.title)}
            autoFocus
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="field">
          <label htmlFor="task-desc">Descripción</label>
          <RichEditor
            id="task-desc"
            value={description}
            onChange={setDescription}
            placeholder="Describe qué necesitas realizar…"
            invalid={Boolean(errors.description)}
          />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="task-category">Categoría</label>
            <div className="select">
              <select id="task-category" value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <span className={`dot cat-${category}`} aria-hidden />
              <Icon name="down" size={16} className="select-chevron" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="task-priority">Prioridad</label>
            <div className="select">
              <select id="task-priority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <span className={`prio-dot prio-${priority}`} aria-hidden />
              <Icon name="down" size={16} className="select-chevron" />
            </div>
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="task-due">
              Fecha límite <span className="optional">opcional</span>
            </label>
            <div className="date-input">
              <Icon name="calendar" size={16} />
              <input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              {dueDate && (
                <button
                  type="button"
                  className="date-clear"
                  onClick={() => {
                    setDueDate('');
                    setDueTime('');
                  }}
                  aria-label="Quitar fecha"
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="field">
            <label htmlFor="task-time">
              Hora <span className="optional">opcional</span>
            </label>
            <div className={`date-input ${!dueDate ? 'is-disabled' : ''}`}>
              <Icon name="clock" size={16} />
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                disabled={!dueDate}
                title={!dueDate ? 'Primero elige una fecha' : undefined}
              />
            </div>
          </div>
        </div>

        {!editing && (
          <>
            <div className="field">
              <label htmlFor="new-subtask">
                Subtareas <span className="optional">divide la tarea en pasos pequeños</span>
              </label>
              {subtasks.length > 0 && (
                <ul className="draft-subtasks">
                  {subtasks.map((s, i) => (
                    <li key={`${s}-${i}`}>
                      <span className="sub-check" aria-hidden />
                      <span>{s}</span>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setSubtasks((list) => list.filter((_, j) => j !== i))}
                        aria-label={`Quitar subtarea ${s}`}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="inline-add">
                <input
                  id="new-subtask"
                  value={subDraft}
                  onChange={(e) => setSubDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder="Ej. Diseñar la página principal"
                  maxLength={120}
                />
                <button type="button" className="btn btn-ghost btn-sm" onClick={addSubtask} disabled={!subDraft.trim()}>
                  Agregar
                </button>
              </div>
            </div>

            <div className="field">
              <span className="label">
                Archivos <span className="optional">PDF, imágenes o documentos, máx. 5 MB c/u</span>
              </span>
              {files.length > 0 && (
                <ul className="draft-files">
                  {files.map((f, i) => (
                    <li key={`${f.name}-${i}`}>
                      <FileIcon kind={fileKind(f.name)} />
                      <span className="draft-file-name">{f.name}</span>
                      <small>{formatSize(f.size)}</small>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setFiles((list) => list.filter((_, j) => j !== i))}
                        aria-label={`Quitar ${f.name}`}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="dropzone" onClick={() => fileInput.current?.click()}>
                <Icon name="paperclip" size={16} /> Adjuntar archivos
              </button>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED_FILES}
                multiple
                hidden
                onChange={(e) => {
                  setFileError('');
                  pickFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              {fileError && <span className="field-error">{fileError}</span>}
            </div>
          </>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {!editing && <Icon name="plus" size={16} />}
          {submitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear tarea'}
        </button>
      </form>
    </Modal>
  );
}
