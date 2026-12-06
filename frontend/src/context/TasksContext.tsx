'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import ConfirmDialog from '@/components/ConfirmDialog';
import TaskDetail from '@/components/TaskDetail';
import TaskModal, { type TaskExtras } from '@/components/TaskModal';
import { getErrorMessage, tasksApi } from '@/lib/api';
import { formatShort } from '@/lib/dates';
import { checkFile } from '@/lib/files';
import type { Attachment, Subtask, Task, TaskInput } from '@/lib/types';
import { useNotifications } from './NotificationsContext';
import { useToast } from './ToastContext';

interface TasksContextValue {
  tasks: Task[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  toggleTask: (task: Task) => Promise<void>;
  toggleFavorite: (task: Task) => Promise<void>;
  /** Cambia la fecha límite (arrastrar en el calendario) */
  moveTask: (task: Task, dueDate: string) => Promise<void>;
  addSubtask: (task: Task, title: string) => Promise<boolean>;
  toggleSubtask: (task: Task, sub: Subtask) => Promise<void>;
  renameSubtask: (task: Task, sub: Subtask, title: string) => Promise<void>;
  deleteSubtask: (task: Task, sub: Subtask) => Promise<void>;
  uploadFiles: (task: Task, files: File[]) => Promise<void>;
  deleteAttachment: (task: Task, attachment: Attachment) => Promise<void>;
  uploading: boolean;
  /** Abre el formulario de nueva tarea (opcionalmente con datos precargados) */
  openCreate: (prefill?: Partial<TaskInput>) => void;
  openEdit: (task: Task) => void;
  openDetail: (taskId: string) => void;
  askDelete: (task: Task) => void;
}

const TasksContext = createContext<TasksContextValue | null>(null);

type ModalState = { mode: 'create'; prefill?: Partial<TaskInput> } | { mode: 'edit'; task: Task } | null;

/**
 * Fuente única de las tareas del usuario. Todas las pantallas (sidebar, dashboard,
 * tareas, favoritos y calendario) leen de aquí, así los cambios se ven en todas a la vez.
 */
export function TasksProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const { refresh: refreshNotifications } = useNotifications();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<ModalState>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await tasksApi.list();
      setTasks(res.data.tasks);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const replace = useCallback(
    (task: Task) => setTasks((list) => list.map((t) => (t.id === task.id ? task : t))),
    [],
  );

  /** Aplica un cambio optimista y lo revierte si el servidor falla */
  const optimistic = useCallback(
    async (before: Task, after: Task, call: () => Promise<{ data: { task: Task }; message?: string }>, toast = true) => {
      replace(after);
      try {
        const res = await call();
        replace(res.data.task);
        if (toast && res.message) notify(res.message);
        refreshNotifications();
      } catch (err) {
        replace(before);
        notify(getErrorMessage(err), 'error');
      }
    },
    [replace, notify, refreshNotifications],
  );

  const toggleTask = useCallback(
    (task: Task) => {
      const next = task.status === 'completada' ? 'pendiente' : 'completada';
      return optimistic(
        task,
        { ...task, status: next, completedAt: next === 'completada' ? new Date().toISOString() : null },
        () => tasksApi.setStatus(task.id, next),
      );
    },
    [optimistic],
  );

  const toggleFavorite = useCallback(
    (task: Task) =>
      optimistic(task, { ...task, favorite: !task.favorite }, () => tasksApi.setFavorite(task.id, !task.favorite)),
    [optimistic],
  );

  const moveTask = useCallback(
    async (task: Task, dueDate: string) => {
      if (task.dueDate === dueDate) return;
      await optimistic(task, { ...task, dueDate }, () => tasksApi.update(task.id, { dueDate }), false);
      notify(`“${task.title}” se movió al ${formatShort(dueDate)}`);
    },
    [optimistic, notify],
  );

  const addSubtask = useCallback(
    async (task: Task, title: string) => {
      try {
        const res = await tasksApi.addSubtask(task.id, title);
        replace(res.data.task);
        return true;
      } catch (err) {
        notify(getErrorMessage(err), 'error');
        return false;
      }
    },
    [replace, notify],
  );

  const toggleSubtask = useCallback(
    (task: Task, sub: Subtask) =>
      optimistic(
        task,
        { ...task, subtasks: task.subtasks.map((s) => (s.id === sub.id ? { ...s, done: !s.done } : s)) },
        () => tasksApi.updateSubtask(task.id, sub.id, { done: !sub.done }),
        false,
      ),
    [optimistic],
  );

  const renameSubtask = useCallback(
    (task: Task, sub: Subtask, title: string) =>
      optimistic(
        task,
        { ...task, subtasks: task.subtasks.map((s) => (s.id === sub.id ? { ...s, title } : s)) },
        () => tasksApi.updateSubtask(task.id, sub.id, { title }),
        false,
      ),
    [optimistic],
  );

  const deleteSubtask = useCallback(
    (task: Task, sub: Subtask) =>
      optimistic(
        task,
        { ...task, subtasks: task.subtasks.filter((s) => s.id !== sub.id) },
        () => tasksApi.deleteSubtask(task.id, sub.id),
        false,
      ),
    [optimistic],
  );

  /** Sube varios archivos uno por uno; avisa cuáles no se pudieron subir */
  const uploadFiles = useCallback(
    async (task: Task, files: File[]) => {
      if (!files.length) return;
      setUploading(true);
      let ok = 0;
      for (const file of files) {
        const problem = checkFile(file);
        if (problem) {
          notify(problem, 'error');
          continue;
        }
        try {
          const res = await tasksApi.uploadAttachment(task.id, file);
          replace(res.data.task);
          ok += 1;
        } catch (err) {
          notify(`${file.name}: ${getErrorMessage(err)}`, 'error');
        }
      }
      setUploading(false);
      if (ok) notify(ok === 1 ? 'Archivo adjuntado' : `${ok} archivos adjuntados`);
    },
    [replace, notify],
  );

  const deleteAttachment = useCallback(
    (task: Task, attachment: Attachment) =>
      optimistic(
        task,
        { ...task, attachments: task.attachments.filter((a) => a.id !== attachment.id) },
        () => tasksApi.deleteAttachment(task.id, attachment.id),
      ),
    [optimistic],
  );

  async function handleSubmit(input: TaskInput, extras?: TaskExtras): Promise<boolean> {
    try {
      if (modal?.mode === 'edit') {
        const res = await tasksApi.update(modal.task.id, input);
        replace(res.data.task);
        notify(res.message ?? 'Cambios guardados');
      } else {
        const res = await tasksApi.create({ ...input, subtasks: extras?.subtasks ?? [] });
        setTasks((list) => [res.data.task, ...list]);
        notify(res.message ?? 'Tarea creada');
        if (extras?.files.length) void uploadFiles(res.data.task, extras.files);
      }
      setModal(null);
      refreshNotifications();
      return true;
    } catch (err) {
      notify(getErrorMessage(err), 'error');
      return false;
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const res = await tasksApi.remove(deleting.id);
      setTasks((list) => list.filter((t) => t.id !== deleting.id));
      if (detailId === deleting.id) setDetailId(null);
      notify(res.message ?? 'Tarea eliminada');
      setDeleting(null);
      refreshNotifications();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks,
      loading,
      error,
      reload,
      toggleTask,
      toggleFavorite,
      moveTask,
      addSubtask,
      toggleSubtask,
      renameSubtask,
      deleteSubtask,
      uploadFiles,
      deleteAttachment,
      uploading,
      openCreate: (prefill) => setModal({ mode: 'create', prefill }),
      openEdit: (task) => setModal({ mode: 'edit', task }),
      openDetail: (id) => setDetailId(id),
      askDelete: (task) => setDeleting(task),
    }),
    [
      tasks,
      loading,
      error,
      reload,
      toggleTask,
      toggleFavorite,
      moveTask,
      addSubtask,
      toggleSubtask,
      renameSubtask,
      deleteSubtask,
      uploadFiles,
      deleteAttachment,
      uploading,
    ],
  );

  const detailTask = detailId ? tasks.find((t) => t.id === detailId) : undefined;

  return (
    <TasksContext.Provider value={value}>
      {children}

      {detailTask && <TaskDetail task={detailTask} onClose={() => setDetailId(null)} />}

      {modal && (
        <TaskModal
          key={modal.mode === 'edit' ? modal.task.id : 'new'}
          task={modal.mode === 'edit' ? modal.task : undefined}
          prefill={modal.mode === 'create' ? modal.prefill : undefined}
          onSubmit={handleSubmit}
          onClose={() => setModal(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Eliminar tarea"
          message={`Se eliminará “${deleting.title}” con sus subtareas y archivos. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar tarea"
          danger
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </TasksContext.Provider>
  );
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error('useTasks debe usarse dentro de <TasksProvider>');
  return ctx;
}
