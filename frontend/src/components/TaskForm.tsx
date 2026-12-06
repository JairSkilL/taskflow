'use client';

import { useState, type FormEvent } from 'react';
import { validateTask, type Errors } from '@/lib/validation';
import type { TaskCategory, TaskInput, TaskPriority } from '@/lib/types';

interface TaskFormProps {
  initial?: TaskInput;
  submitLabel: string;
  onSubmit: (input: TaskInput) => Promise<boolean>;
  onCancel?: () => void;
  compact?: boolean;
}

export default function TaskForm({ initial, submitLabel, onSubmit, onCancel, compact = false }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [errors, setErrors] = useState<Errors<'title' | 'description'>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validateTask(title, description);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    const category: TaskCategory = initial?.category ?? 'otros';
    const priority: TaskPriority = initial?.priority ?? 'media';
    const dueDate: string | null = initial?.dueDate ?? null;
    const dueTime: string | null = initial?.dueTime ?? null;

    const payload: TaskInput = {
      ...(initial ?? {}),
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      dueDate,
      dueTime,
    };

    const ok = await onSubmit(payload);
    setSubmitting(false);
    if (ok && !initial) {
      setTitle('');
      setDescription('');
    }
  }

  return (
    <form className={`task-form ${compact ? 'task-form-compact' : ''}`} onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor={initial ? 'edit-title' : 'new-title'}>Título</label>
        <input
          id={initial ? 'edit-title' : 'new-title'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Terminar el informe del proyecto"
          maxLength={100}
          aria-invalid={Boolean(errors.title)}
          autoFocus={Boolean(initial)}
        />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </div>

      <div className="field">
        <label htmlFor={initial ? 'edit-desc' : 'new-desc'}>
          Descripción <span className="optional">(opcional)</span>
        </label>
        <textarea
          id={initial ? 'edit-desc' : 'new-desc'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Agrega detalles, pasos o notas"
          rows={compact ? 2 : 3}
          maxLength={500}
          aria-invalid={Boolean(errors.description)}
        />
        <div className="field-foot">
          {errors.description ? <span className="field-error">{errors.description}</span> : <span />}
          <span className="counter">{description.length}/500</span>
        </div>
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Guardando...' : submitLabel}
        </button>
      </div>
    </form>
  );
}