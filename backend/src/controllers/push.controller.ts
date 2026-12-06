import { getUserId } from '../middlewares/auth';
import { env } from '../config/env';
import { PushSubscription } from '../models/PushSubscription';
import { pushEnabled, sendToUser } from '../services/push.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

/** GET /api/push/key — clave pública para suscribirse (null si el servidor no tiene push) */
export const getKey = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { enabled: pushEnabled, publicKey: pushEnabled ? env.vapid.publicKey : null } });
});

/** POST /api/push/subscribe — guarda este dispositivo */
export const subscribe = asyncHandler(async (req, res) => {
  if (!pushEnabled) throw new AppError(503, 'El servidor no tiene notificaciones push configuradas');
  const userId = getUserId(req);
  const { endpoint, keys, timeZone } = req.body as {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    timeZone?: string;
  };
  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { user: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth, timeZone: timeZone || 'America/Lima' },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.status(201).json({ success: true, message: 'Dispositivo registrado', data: null });
});

/** POST /api/push/unsubscribe */
export const unsubscribe = asyncHandler(async (req, res) => {
  await PushSubscription.deleteOne({ endpoint: req.body.endpoint, user: getUserId(req) });
  res.json({ success: true, data: null });
});

/** POST /api/push/test — manda un aviso de prueba a los dispositivos del usuario */
export const test = asyncHandler(async (req, res) => {
  const sent = await sendToUser(getUserId(req), {
    title: '✅ TaskFlow funciona',
    body: 'Así te avisaremos antes de que venza una tarea.',
    tag: `test-${Date.now()}`,
    kind: 'test',
  });
  if (!sent) throw new AppError(404, 'No hay ningún dispositivo con avisos activados');
  res.json({ success: true, message: 'Aviso de prueba enviado', data: { sent } });
});
