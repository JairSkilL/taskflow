import { Types, isValidObjectId } from 'mongoose';
import { MAX_SUBTASKS, Task } from '../models/Task';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { toPublicTask } from '../utils/serializers';
import { ownedTaskFilter } from './task.controller';

function subtaskId(value: string) {
  if (!isValidObjectId(value)) throw new AppError(404, 'Subtarea no encontrada');
  return new Types.ObjectId(value);
}

/** POST /api/tasks/:id/subtasks */
export const addSubtask = asyncHandler(async (req, res) => {
  const { title } = req.body as { title: string };
  const filter = ownedTaskFilter(req);

  const current = await Task.findOne(filter).select('subtasks');
  if (!current) throw new AppError(404, 'Tarea no encontrada');
  if (current.subtasks.length >= MAX_SUBTASKS) {
    throw new AppError(400, `Una tarea puede tener como máximo ${MAX_SUBTASKS} subtareas`);
  }

  const task = await Task.findOneAndUpdate(filter, { $push: { subtasks: { title, done: false } } }, { new: true });
  if (!task) throw new AppError(404, 'Tarea no encontrada');
  res.status(201).json({ success: true, message: 'Subtarea agregada', data: { task: toPublicTask(task) } });
});

/** PATCH /api/tasks/:id/subtasks/:subId — renombrar o marcar como hecha */
export const updateSubtask = asyncHandler(async (req, res) => {
  const { title, done } = req.body as { title?: string; done?: boolean };
  const sub = subtaskId(req.params.subId);

  const set: Record<string, unknown> = {};
  if (title !== undefined) set['subtasks.$.title'] = title;
  if (done !== undefined) set['subtasks.$.done'] = done;

  const task = await Task.findOneAndUpdate(
    { ...ownedTaskFilter(req), 'subtasks._id': sub },
    { $set: set },
    { new: true, runValidators: true },
  );
  if (!task) throw new AppError(404, 'Subtarea no encontrada');
  res.json({ success: true, data: { task: toPublicTask(task) } });
});

/** DELETE /api/tasks/:id/subtasks/:subId */
export const deleteSubtask = asyncHandler(async (req, res) => {
  const sub = subtaskId(req.params.subId);
  const task = await Task.findOneAndUpdate(
    { ...ownedTaskFilter(req), 'subtasks._id': sub },
    { $pull: { subtasks: { _id: sub } } },
    { new: true },
  );
  if (!task) throw new AppError(404, 'Subtarea no encontrada');
  res.json({ success: true, message: 'Subtarea eliminada', data: { task: toPublicTask(task) } });
});
