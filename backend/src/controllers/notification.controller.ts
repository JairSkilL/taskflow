import { Types, isValidObjectId } from 'mongoose';
import { getUserId } from '../middlewares/auth';
import { Notification } from '../models/Notification';
import { syncNotifications } from '../services/notification.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { resolveNow, resolveToday } from '../utils/dates';
import { toPublicNotification } from '../utils/serializers';

/** GET /api/notifications?today=YYYY-MM-DD&now=HH:MM — genera los avisos pendientes y devuelve los últimos 50 */
export const listNotifications = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  await syncNotifications(userId, resolveToday(req.query.today), resolveNow(req.query.now));

  const user = new Types.ObjectId(userId);
  const [items, unread] = await Promise.all([
    Notification.find({ user }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user, read: false }),
  ]);
  res.json({ success: true, data: { notifications: items.map(toPublicNotification), unread } });
});

function ownNotification(req: { params: { id?: string } }, userId: string) {
  const { id } = req.params;
  if (!id || !isValidObjectId(id)) throw new AppError(404, 'Notificación no encontrada');
  return { _id: new Types.ObjectId(id), user: new Types.ObjectId(userId) };
}

/** PATCH /api/notifications/:id/read */
export const markRead = asyncHandler(async (req, res) => {
  const updated = await Notification.findOneAndUpdate(ownNotification(req, getUserId(req)), { read: true }, { new: true });
  if (!updated) throw new AppError(404, 'Notificación no encontrada');
  res.json({ success: true, data: { notification: toPublicNotification(updated) } });
});

/** PATCH /api/notifications/read-all */
export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: new Types.ObjectId(getUserId(req)), read: false }, { read: true });
  res.json({ success: true, message: 'Todas las notificaciones están leídas', data: null });
});

/** DELETE /api/notifications/:id */
export const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete(ownNotification(req, getUserId(req)));
  if (!deleted) throw new AppError(404, 'Notificación no encontrada');
  res.json({ success: true, data: { id: deleted._id.toString() } });
});

/** DELETE /api/notifications — vacía la bandeja (las leídas) */
export const clearRead = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ user: new Types.ObjectId(getUserId(req)), read: true });
  res.json({ success: true, message: 'Notificaciones leídas eliminadas', data: null });
});
