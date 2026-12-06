import { Types, type AnyBulkWriteOperation } from 'mongoose';
import { Notification, type INotification } from '../models/Notification';
import { Task, type ITask } from '../models/Task';
import { User, type UserPreferences } from '../models/User';
import { addDays } from '../utils/dates';

/**
 * Genera los avisos que correspondan para el usuario (sin duplicarlos):
 *  - deadline: tareas pendientes que vencen hoy o mañana
 *  - overdue: tareas pendientes con fecha límite pasada
 *  - pending: un resumen diario de actividades pendientes
 */
export async function syncNotifications(userId: string, today: string): Promise<void> {
  const user = await User.findById(userId).select('preferences');
  if (!user) return;
  const prefs: Partial<UserPreferences> = user.preferences ?? {};
  const owner = new Types.ObjectId(userId);
  const tomorrow = addDays(today, 1);

  const pending = await Task.find({ user: owner, status: 'pendiente' }).select('title dueDate dueTime');
  const ops: AnyBulkWriteOperation<INotification>[] = [];

  const upsert = (doc: Omit<INotification, 'user' | 'read' | 'createdAt'>) => {
    ops.push({
      updateOne: {
        filter: { user: owner, key: doc.key },
        update: { $setOnInsert: { ...doc, user: owner, read: false, createdAt: new Date() } },
        upsert: true,
      },
    });
  };

  for (const task of pending) {
    if (!task.dueDate) continue;
    const data = { title: task.title, dueDate: task.dueDate, dueTime: task.dueTime ?? null };
    if (prefs.notifyDeadline !== false && (task.dueDate === today || task.dueDate === tomorrow)) {
      upsert({ type: 'deadline', key: `deadline:${task._id}:${task.dueDate}`, task: task._id, data });
    }
    if (prefs.notifyOverdue !== false && task.dueDate < today) {
      upsert({ type: 'overdue', key: `overdue:${task._id}:${task.dueDate}`, task: task._id, data });
    }
  }

  if (prefs.notifyPending !== false && pending.length > 0) {
    upsert({ type: 'pending', key: `pending:${today}`, task: null, data: { count: pending.length } });
  }

  if (ops.length) await Notification.bulkWrite(ops, { ordered: false });
}

/** Aviso al completar una tarea */
export async function notifyCompleted(userId: string, task: Pick<ITask, 'title'> & { _id: Types.ObjectId }) {
  const user = await User.findById(userId).select('preferences');
  if (user?.preferences?.notifyCompleted === false) return;
  await Notification.create({
    user: new Types.ObjectId(userId),
    type: 'completed',
    key: `completed:${task._id}:${Date.now()}`,
    task: task._id,
    data: { title: task.title },
  });
}

/**
 * Quita los avisos de vencimiento no leídos de una tarea
 * (cuando se completa, se reprograma o se elimina).
 */
export async function clearTaskAlerts(taskId: Types.ObjectId) {
  await Notification.deleteMany({ task: taskId, type: { $in: ['deadline', 'overdue'] }, read: false });
}
