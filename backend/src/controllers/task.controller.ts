import type { Request } from 'express';
import { Types, isValidObjectId, type FilterQuery } from 'mongoose';
import { deleteFile } from '../config/storage';
import { getUserId } from '../middlewares/auth';
import { Notification } from '../models/Notification';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUS,
  Task,
  type ITask,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from '../models/Task';
import { clearTaskAlerts, notifyCompleted } from '../services/notification.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { ISO_DATE, resolveToday } from '../utils/dates';
import { toPublicTask } from '../utils/serializers';
import type { CreateTaskInput, UpdateTaskInput } from '../validators/task.validator';

/**
 * Filtro base de seguridad: TODAS las consultas incluyen el id del dueño.
 * Así un usuario nunca puede leer, editar ni borrar tareas de otro
 * (si intenta usar el id de una tarea ajena, recibe 404).
 */
export function ownedTaskFilter(req: Request): FilterQuery<ITask> {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError(404, 'Tarea no encontrada');
  return { _id: new Types.ObjectId(id), user: new Types.ObjectId(getUserId(req)) };
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

/**
 * GET /api/tasks
 * Filtros opcionales: status, category, priority, favorite=true, search, from, to (rango de fecha límite)
 */
export const listTasks = asyncHandler(async (req, res) => {
  const filter: FilterQuery<ITask> = { user: new Types.ObjectId(getUserId(req)) };
  const { search, from, to, favorite } = req.query;

  const status = oneOf<TaskStatus>(req.query.status, TASK_STATUS);
  const category = oneOf<TaskCategory>(req.query.category, TASK_CATEGORIES);
  const priority = oneOf<TaskPriority>(req.query.priority, TASK_PRIORITIES);
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (favorite === 'true') filter.favorite = true;

  if (typeof search === 'string' && search.trim()) {
    const regex = { $regex: escapeRegex(search.trim().slice(0, 100)), $options: 'i' };
    filter.$or = [{ title: regex }, { description: regex }, { 'subtasks.title': regex }];
  }

  const range: Record<string, string> = {};
  if (typeof from === 'string' && ISO_DATE.test(from)) range.$gte = from;
  if (typeof to === 'string' && ISO_DATE.test(to)) range.$lte = to;
  if (Object.keys(range).length) filter.dueDate = range;

  const tasks = await Task.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: { tasks: tasks.map(toPublicTask) } });
});

/** GET /api/tasks/stats?today=YYYY-MM-DD — resumen del usuario */
export const getStats = asyncHandler(async (req, res) => {
  const user = new Types.ObjectId(getUserId(req));
  const today = resolveToday(req.query.today);

  const [total, completadas, vencidas, altaPendientes, favoritas, porCategoria] = await Promise.all([
    Task.countDocuments({ user }),
    Task.countDocuments({ user, status: 'completada' }),
    Task.countDocuments({ user, status: 'pendiente', dueDate: { $ne: null, $lt: today } }),
    Task.countDocuments({ user, status: 'pendiente', priority: 'alta' }),
    Task.countDocuments({ user, favorite: true }),
    Task.aggregate<{ _id: TaskCategory; total: number; completadas: number }>([
      { $match: { user } },
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          completadas: { $sum: { $cond: [{ $eq: ['$status', 'completada'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      total,
      completadas,
      pendientes: total - completadas,
      vencidas,
      altaPendientes,
      favoritas,
      porcentaje: total === 0 ? 0 : Math.round((completadas / total) * 100),
      porCategoria: TASK_CATEGORIES.map((cat) => {
        const row = porCategoria.find((r) => r._id === cat);
        return { category: cat, total: row?.total ?? 0, completadas: row?.completadas ?? 0 };
      }),
    },
  });
});

/** GET /api/tasks/:id */
export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne(ownedTaskFilter(req));
  if (!task) throw new AppError(404, 'Tarea no encontrada');
  res.json({ success: true, data: { task: toPublicTask(task) } });
});

/** POST /api/tasks */
export const createTask = asyncHandler(async (req, res) => {
  const { subtasks, ...input } = req.body as CreateTaskInput;
  const userId = getUserId(req);
  const task = await Task.create({
    ...input,
    dueTime: input.dueDate ? input.dueTime : null,
    subtasks: subtasks.map((t) => ({ title: t })),
    completedAt: input.status === 'completada' ? new Date() : null,
    user: new Types.ObjectId(userId),
  });
  res.status(201).json({ success: true, message: 'Tarea creada', data: { task: toPublicTask(task) } });
});

/** PUT /api/tasks/:id — editar cualquier campo de la tarea */
export const updateTask = asyncHandler(async (req, res) => {
  const input = req.body as UpdateTaskInput;
  const filter = ownedTaskFilter(req);
  const current = await Task.findOne(filter).select('status dueDate');
  if (!current) throw new AppError(404, 'Tarea no encontrada');

  const update: Partial<ITask> = {};
  if (input.title !== undefined) update.title = input.title;
  if (input.description !== undefined) update.description = input.description;
  if (input.category !== undefined) update.category = input.category;
  if (input.priority !== undefined) update.priority = input.priority;
  if (input.favorite !== undefined) update.favorite = input.favorite;
  if (input.dueDate !== undefined) {
    update.dueDate = input.dueDate;
    if (input.dueDate === null) update.dueTime = null;
  }
  if (input.dueTime !== undefined && update.dueTime === undefined) update.dueTime = input.dueTime;
  if (input.status !== undefined && input.status !== current.status) {
    update.status = input.status;
    update.completedAt = input.status === 'completada' ? new Date() : null;
  }

  const task = await Task.findOneAndUpdate(filter, update, { new: true, runValidators: true });
  if (!task) throw new AppError(404, 'Tarea no encontrada');

  const rescheduled = update.dueDate !== undefined && update.dueDate !== current.dueDate;
  if (rescheduled || update.status === 'completada') await clearTaskAlerts(task._id);
  if (update.status === 'completada') await notifyCompleted(getUserId(req), task);

  res.json({ success: true, message: 'Cambios guardados', data: { task: toPublicTask(task) } });
});

/** PATCH /api/tasks/:id/status — marcar como pendiente o completada */
export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body as { status: TaskStatus };
  const filter = ownedTaskFilter(req);
  const current = await Task.findOne(filter).select('status');
  if (!current) throw new AppError(404, 'Tarea no encontrada');

  const task = await Task.findOneAndUpdate(
    filter,
    { status, completedAt: status === 'completada' ? new Date() : null },
    { new: true, runValidators: true },
  );
  if (!task) throw new AppError(404, 'Tarea no encontrada');

  if (status === 'completada' && current.status !== 'completada') {
    await clearTaskAlerts(task._id);
    await notifyCompleted(getUserId(req), task);
  }

  res.json({
    success: true,
    message: status === 'completada' ? 'Tarea completada' : 'Tarea marcada como pendiente',
    data: { task: toPublicTask(task) },
  });
});

/** PATCH /api/tasks/:id/favorite — agregar o quitar de favoritos */
export const updateFavorite = asyncHandler(async (req, res) => {
  const { favorite } = req.body as { favorite: boolean };
  const task = await Task.findOneAndUpdate(ownedTaskFilter(req), { favorite }, { new: true });
  if (!task) throw new AppError(404, 'Tarea no encontrada');
  res.json({
    success: true,
    message: favorite ? 'Agregada a favoritos' : 'Quitada de favoritos',
    data: { task: toPublicTask(task) },
  });
});

/** DELETE /api/tasks/:id — borra también sus archivos adjuntos y avisos */
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete(ownedTaskFilter(req));
  if (!task) throw new AppError(404, 'Tarea no encontrada');
  await Promise.all(task.attachments.map((a) => deleteFile(a.fileId)));
  await Notification.deleteMany({ task: task._id });
  res.json({ success: true, message: 'Tarea eliminada', data: { id: task._id.toString() } });
});
