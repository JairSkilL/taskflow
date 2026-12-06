import path from 'path';
import { Types, isValidObjectId } from 'mongoose';
import { ALLOWED_TYPES, cleanFileName, deleteFile, openFile, saveFile } from '../config/storage';
import { getUserId } from '../middlewares/auth';
import { MAX_ATTACHMENTS, Task } from '../models/Task';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { toPublicTask } from '../utils/serializers';
import { ownedTaskFilter } from './task.controller';

function attachmentId(value: string) {
  if (!isValidObjectId(value)) throw new AppError(404, 'Archivo no encontrado');
  return new Types.ObjectId(value);
}

/** POST /api/tasks/:id/attachments (multipart/form-data, campo "file") */
export const uploadAttachment = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new AppError(400, 'Selecciona un archivo para adjuntar');

  const filter = ownedTaskFilter(req);
  const current = await Task.findOne(filter).select('attachments');
  if (!current) throw new AppError(404, 'Tarea no encontrada');
  if (current.attachments.length >= MAX_ATTACHMENTS) {
    throw new AppError(400, `Una tarea puede tener como máximo ${MAX_ATTACHMENTS} archivos`);
  }

  const name = cleanFileName(file.originalname);
  const mimeType = ALLOWED_TYPES[path.extname(name).toLowerCase()];
  const fileId = await saveFile(file.buffer, name, {
    user: getUserId(req),
    task: current._id.toString(),
    mimeType,
  });

  const task = await Task.findOneAndUpdate(
    filter,
    { $push: { attachments: { fileId, name, mimeType, size: file.size, uploadedAt: new Date() } } },
    { new: true },
  );
  if (!task) {
    await deleteFile(fileId);
    throw new AppError(404, 'Tarea no encontrada');
  }
  res.status(201).json({ success: true, message: 'Archivo adjuntado', data: { task: toPublicTask(task) } });
});

/** GET /api/tasks/:id/attachments/:attId — descarga protegida (solo el dueño) */
export const downloadAttachment = asyncHandler(async (req, res, next) => {
  const attId = attachmentId(req.params.attId);
  const task = await Task.findOne(ownedTaskFilter(req)).select('attachments');
  const attachment = task?.attachments.find((a) => a._id.equals(attId));
  if (!attachment) throw new AppError(404, 'Archivo no encontrado');

  const inline = attachment.mimeType.startsWith('image/') || attachment.mimeType === 'application/pdf';
  res.setHeader('Content-Type', attachment.mimeType);
  res.setHeader('Content-Length', String(attachment.size));
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(attachment.name)}`,
  );
  res.setHeader('Cache-Control', 'private, max-age=3600');

  openFile(attachment.fileId)
    .on('error', () => {
      if (!res.headersSent) next(new AppError(404, 'Archivo no encontrado'));
      else res.end();
    })
    .pipe(res);
});

/** DELETE /api/tasks/:id/attachments/:attId */
export const deleteAttachment = asyncHandler(async (req, res) => {
  const attId = attachmentId(req.params.attId);
  const filter = ownedTaskFilter(req);
  const current = await Task.findOne(filter).select('attachments');
  const attachment = current?.attachments.find((a) => a._id.equals(attId));
  if (!attachment) throw new AppError(404, 'Archivo no encontrado');

  const task = await Task.findOneAndUpdate(filter, { $pull: { attachments: { _id: attId } } }, { new: true });
  await deleteFile(attachment.fileId);
  if (!task) throw new AppError(404, 'Tarea no encontrada');
  res.json({ success: true, message: 'Archivo eliminado', data: { task: toPublicTask(task) } });
});
