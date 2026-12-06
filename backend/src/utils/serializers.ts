import type { HydratedDocument } from 'mongoose';
import type { INotification } from '../models/Notification';
import type { ITask } from '../models/Task';
import type { IUser, UserPreferences } from '../models/User';

/** Datos públicos del usuario (sin contraseña). */
export function toPublicUser(user: HydratedDocument<IUser>) {
  const p: Partial<UserPreferences> = user.preferences ?? {};
  return {
    id: user._id.toString(),
    name: user.name,
    phone: user.phone ?? null,
    email: user.email ?? null,
    role: user.role ?? 'user',
    mustChangePassword: user.mustChangePassword ?? false,
    avatar: user.avatar ?? null,
    avatarColor: user.avatarColor ?? 'tinta',
    preferences: {
      notifyDeadline: p.notifyDeadline ?? true,
      notifyOverdue: p.notifyOverdue ?? true,
      notifyPending: p.notifyPending ?? true,
      notifyCompleted: p.notifyCompleted ?? true,
      notifyHour: p.notifyHour ?? true,
      notifyTenMin: p.notifyTenMin ?? true,
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function toPublicTask(task: HydratedDocument<ITask>) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    status: task.status,
    category: task.category ?? 'personal',
    priority: task.priority ?? 'media',
    dueDate: task.dueDate ?? null,
    dueTime: task.dueTime ?? null,
    favorite: task.favorite ?? false,
    subtasks: (task.subtasks ?? []).map((s) => ({ id: s._id.toString(), title: s.title, done: s.done })),
    attachments: (task.attachments ?? []).map((a) => ({
      id: a._id.toString(),
      name: a.name,
      mimeType: a.mimeType,
      size: a.size,
      uploadedAt: a.uploadedAt,
    })),
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export function toPublicNotification(n: HydratedDocument<INotification>) {
  return {
    id: n._id.toString(),
    type: n.type,
    taskId: n.task ? n.task.toString() : null,
    data: {
      title: n.data?.title ?? null,
      dueDate: n.data?.dueDate ?? null,
      dueTime: n.data?.dueTime ?? null,
      count: n.data?.count ?? null,
    },
    read: n.read,
    createdAt: n.createdAt,
  };
}

/** Fila del panel de administración: sin contraseña ni datos de recuperación */
export function toAdminUser(user: HydratedDocument<IUser>) {
  return {
    id: user._id.toString(),
    name: user.name,
    phone: user.phone ?? null,
    email: user.email ?? null,
    role: user.role ?? 'user',
    isActive: user.isActive ?? true,
    mustChangePassword: user.mustChangePassword ?? false,
    createdAt: user.createdAt,
  };
}
