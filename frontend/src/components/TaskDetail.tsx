'use client';

import { useEffect, useRef, useState } from 'react';
import { useTasks } from '@/context/TasksContext';
import { tasksApi } from '@/lib/api';
import { formatDateTime } from '@/lib/dates';
import { MAX_ATTACHMENTS, fileKind, formatSize } from '@/lib/files';
import { ACCEPTED_FILES } from '@/lib/files';
import { RichText } from '@/lib/richtext';
import type { Attachment, Subtask, Task } from '@/lib/types';
import { FileIcon } from './FileIcon';
import Icon from './Icon';
import { CategoryTag, DueTag, PriorityTag } from './Tags';

/** Descarga un adjunto con el token y devuelve una URL local (blob:) */
function useBlobUrl(taskId: string, att: Attachment | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!att) return;
    let active = true;
    let created: string | null = null;
    tasksApi
      .downloadAttachment(taskId, att.id)
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      .catch(() => active && setUrl(null));
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [taskId, att]);
  return url;
}

async function saveAttachment(taskId: string, att: Attachment) {
  const blob = await tasksApi.downloadAttachment(taskId, att.id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = att.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Subtareas ---------- */

function SubtaskItem({ task, sub }: { task: Task; sub: Subtask }) {
  const { toggleSubtask, renameSubtask, deleteSubtask } = useTasks();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(sub.title);

  function commit() {
    const text = draft.trim();
    setEditing(false);
    if (text && text !== sub.title) renameSubtask(task, sub, text);
    else setDraft(sub.title);
  }

  return (
    <li className={`subtask ${sub.done ? 'is-done' : ''}`}>
      <button
        className={`sub-check ${sub.done ? 'checked' : ''}`}
        onClick={() => toggleSubtask(task, sub)}
        aria-label={sub.done ? `Marcar “${sub.title}” como pendiente` : `Completar “${sub.title}”`}
      >
        {sub.done && <Icon name="check" size={12} />}
      </button>
      {editing ? (
        <input
          className="sub-edit"
          value={draft}
          autoFocus
          maxLength={120}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') {
              setDraft(sub.title);
              setEditing(false);
            }
          }}
          aria-label="Editar subtarea"
        />
      ) : (
        <span className="sub-title" onDoubleClick={() => setEditing(true)}>
          {sub.title}
        </span>
      )}
      <div className="sub-actions">
        <button className="icon-btn" onClick={() => setEditing(true)} aria-label={`Renombrar “${sub.title}”`} title="Renombrar">
          <Icon name="edit" size={14} />
        </button>
        <button
          className="icon-btn icon-danger"
          onClick={() => deleteSubtask(task, sub)}
          aria-label={`Eliminar “${sub.title}”`}
          title="Eliminar"
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
    </li>
  );
}

function Subtasks({ task }: { task: Task }) {
  const { addSubtask } = useTasks();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const total = task.subtasks.length;
  const done = task.subtasks.filter((s) => s.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  async function submit() {
    const text = draft.trim();
    if (!text) return;
    if (await addSubtask(task, text)) setDraft('');
  }

  return (
    <section className={`detail-section subtasks-card cat-${task.category}`}>
      <header className="subtasks-head">
        <div>
          <h3>Subtareas</h3>
          <p className="muted">{total ? `${done} de ${total} completadas` : 'Divide la tarea en pasos pequeños'}</p>
        </div>
        {total > 0 && <span className="subtasks-pct">{pct}%</span>}
      </header>

      {total > 0 && (
        <div className="sub-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de subtareas">
          {task.subtasks.map((s) => (
            <span key={s.id} className={s.done ? 'on' : ''} />
          ))}
        </div>
      )}

      {total > 0 && (
        <ul className="subtask-list">
          {task.subtasks.map((s) => (
            <SubtaskItem key={s.id} task={task} sub={s} />
          ))}
        </ul>
      )}

      {adding ? (
        <div className="inline-add">
          <input
            value={draft}
            autoFocus
            maxLength={120}
            placeholder="Nombre de la subtarea"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
              if (e.key === 'Escape') setAdding(false);
            }}
            aria-label="Nueva subtarea"
          />
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={!draft.trim()}>
            Agregar
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button className="add-sub" onClick={() => setAdding(true)}>
          <Icon name="plus" size={15} /> Agregar subtarea
        </button>
      )}
    </section>
  );
}

/* ---------- Adjuntos ---------- */

function AttachmentCard({ task, att, onOpen }: { task: Task; att: Attachment; onOpen: () => void }) {
  const { deleteAttachment } = useTasks();
  const kind = fileKind(att.mimeType);
  const thumb = useBlobUrl(task.id, kind === 'image' ? att : null);

  return (
    <li className="att-card">
      <button className="att-preview" onClick={onOpen} aria-label={`Abrir ${att.name}`}>
        {kind === 'image' ? (
          thumb ? <img src={thumb} alt="" /> : <span className="att-loading" />
        ) : (
          <FileIcon kind={kind} size="lg" />
        )}
      </button>
      <div className="att-info">
        <span className="att-name" title={att.name}>
          {att.name}
        </span>
        <small>{formatSize(att.size)}</small>
      </div>
      <div className="att-actions">
        <button className="icon-btn" onClick={() => saveAttachment(task.id, att)} aria-label={`Descargar ${att.name}`} title="Descargar">
          <Icon name="download" size={14} />
        </button>
        <button
          className="icon-btn icon-danger"
          onClick={() => deleteAttachment(task, att)}
          aria-label={`Eliminar ${att.name}`}
          title="Eliminar"
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
    </li>
  );
}

function Viewer({ task, att, onClose }: { task: Task; att: Attachment; onClose: () => void }) {
  const kind = fileKind(att.mimeType);
  const previewable = kind === 'image' || kind === 'pdf';
  const url = useBlobUrl(task.id, previewable ? att : null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div className="viewer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="viewer" role="dialog" aria-modal="true" aria-label={att.name}>
        <header className="viewer-head">
          <FileIcon kind={kind} />
          <span className="att-name">{att.name}</span>
          <small className="muted">{formatSize(att.size)}</small>
          <button className="btn btn-ghost btn-sm" onClick={() => saveAttachment(task.id, att)}>
            <Icon name="download" size={15} /> Descargar
          </button>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar vista previa">
            <Icon name="close" />
          </button>
        </header>
        <div className="viewer-body">
          {!previewable && (
            <div className="viewer-empty">
              <FileIcon kind={kind} size="lg" />
              <p>Este tipo de archivo no tiene vista previa. Descárgalo para abrirlo.</p>
            </div>
          )}
          {previewable && !url && <span className="att-loading" />}
          {url && kind === 'image' && <img src={url} alt={att.name} />}
          {url && kind === 'pdf' && <iframe src={url} title={att.name} />}
        </div>
      </div>
    </div>
  );
}

function Attachments({ task }: { task: Task }) {
  const { uploadFiles, uploading } = useTasks();
  const [viewing, setViewing] = useState<Attachment | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const full = task.attachments.length >= MAX_ATTACHMENTS;

  function handle(list: FileList | null) {
    if (!list?.length) return;
    const room = MAX_ATTACHMENTS - task.attachments.length;
    uploadFiles(task, Array.from(list).slice(0, room));
  }

  return (
    <section
      className={`detail-section ${over ? 'is-over' : ''}`}
      onDragOver={(e) => {
        if (full || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
    >
      <header className="subtasks-head">
        <div>
          <h3>Archivos adjuntos</h3>
          <p className="muted">
            {task.attachments.length
              ? `${task.attachments.length} de ${MAX_ATTACHMENTS} archivos`
              : 'PDF, imágenes o documentos de hasta 5 MB'}
          </p>
        </div>
      </header>

      <ul className="att-grid">
        {task.attachments.map((a) => (
          <AttachmentCard key={a.id} task={task} att={a} onOpen={() => setViewing(a)} />
        ))}
        {!full && (
          <li>
            <button className="att-upload" onClick={() => input.current?.click()} disabled={uploading}>
              <Icon name={uploading ? 'clock' : 'upload'} size={20} />
              <span>{uploading ? 'Subiendo…' : 'Subir archivo'}</span>
              <small>o arrástralo aquí</small>
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_FILES}
        multiple
        hidden
        onChange={(e) => {
          handle(e.target.files);
          e.target.value = '';
        }}
      />
      {viewing && <Viewer task={task} att={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

/* ---------- Panel de detalle ---------- */

export default function TaskDetail({ task, onClose }: { task: Task; onClose: () => void }) {
  const { toggleTask, toggleFavorite, openEdit, askDelete } = useTasks();
  const done = task.status === 'completada';
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.viewer-backdrop, .modal-backdrop')) onClose();
    };
    document.addEventListener('keydown', onKey);
    panel.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title" ref={panel} tabIndex={-1}>
        <header className="drawer-head">
          <button
            className={`btn btn-sm ${done ? 'btn-done' : 'btn-outline'}`}
            onClick={() => toggleTask(task)}
          >
            <Icon name="check" size={15} />
            {done ? 'Completada' : 'Marcar como completada'}
          </button>
          <div className="drawer-tools">
            <button
              className={`icon-btn star-btn ${task.favorite ? 'is-on' : ''}`}
              onClick={() => toggleFavorite(task)}
              aria-pressed={task.favorite}
              aria-label={task.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              title={task.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
            >
              <Icon name="star" size={18} filled={task.favorite} />
            </button>
            <button className="icon-btn" onClick={() => openEdit(task)} aria-label="Editar tarea" title="Editar">
              <Icon name="edit" size={18} />
            </button>
            <button className="icon-btn icon-danger" onClick={() => askDelete(task)} aria-label="Eliminar tarea" title="Eliminar">
              <Icon name="trash" size={18} />
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Cerrar detalle">
              <Icon name="close" size={18} />
            </button>
          </div>
        </header>

        <div className="drawer-body">
          <h2 id="detail-title" className={`detail-title ${done ? 'is-done' : ''}`}>
            {task.title}
          </h2>
          <div className="task-tags">
            <CategoryTag category={task.category} />
            <PriorityTag priority={task.priority} />
            {task.dueDate && <DueTag dueDate={task.dueDate} dueTime={task.dueTime} done={done} />}
          </div>

          {task.description ? (
            <RichText text={task.description} className="detail-desc" />
          ) : (
            <button className="detail-desc-empty" onClick={() => openEdit(task)}>
              Agrega una descripción
            </button>
          )}

          <Subtasks task={task} />
          <Attachments task={task} />

          <p className="detail-meta muted">
            Creada el {formatDateTime(task.createdAt)}
            {task.completedAt && <>. Completada el {formatDateTime(task.completedAt)}</>}
          </p>
        </div>
      </aside>
    </div>
  );
}
