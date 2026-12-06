import { Types } from 'mongoose';
import webpush from 'web-push';
import { env } from '../config/env';
import { Notification } from '../models/Notification';
import { PushSubscription } from '../models/PushSubscription';
import { localNow } from '../utils/dates';
import { syncNotifications } from './notification.service';

export const pushEnabled = Boolean(env.vapid.publicKey && env.vapid.privateKey);

if (pushEnabled) webpush.setVapidDetails(env.vapid.subject, env.vapid.publicKey, env.vapid.privateKey);

export interface PushPayload {
  title: string;
  body: string;
  /** Mismo tag que usa la app abierta: así el aviso nunca aparece dos veces */
  tag: string;
  kind: 'soon60' | 'soon10' | 'test';
  taskId?: string | null;
  url?: string;
}

/** Envía un aviso a todos los dispositivos del usuario y borra los que ya no existen */
export async function sendToUser(userId: Types.ObjectId | string, payload: PushPayload): Promise<number> {
  if (!pushEnabled) return 0;
  const subs = await PushSubscription.find({ user: userId });
  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
          { TTL: 600, urgency: 'high' },
        );
        sent += 1;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await sub.deleteOne(); // el usuario quitó el permiso
      }
    }),
  );
  return sent;
}

function clock(hhmm: string | null | undefined): string {
  if (!hhmm) return 'hoy';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * Revisa a los usuarios con push activado, genera sus avisos "falta 1 hora / 10 minutos"
 * con la hora de su zona horaria y envía los nuevos al celular.
 */
export async function runPushCycle(): Promise<void> {
  const users = await PushSubscription.aggregate<{ _id: Types.ObjectId; timeZone: string }>([
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$user', timeZone: { $first: '$timeZone' } } },
  ]);

  for (const u of users) {
    const { today, now } = localNow(u.timeZone);
    await syncNotifications(u._id.toString(), today, now);

    const since = new Date(Date.now() - 15 * 60_000);
    const fresh = await Notification.find({
      user: u._id,
      type: { $in: ['soon60', 'soon10'] },
      read: false,
      pushed: { $ne: true },
      createdAt: { $gte: since },
    });

    for (const n of fresh) {
      // "Reclama" el aviso: si hay otro servidor corriendo, solo uno lo envía
      const claimed = await Notification.findOneAndUpdate({ _id: n._id, pushed: { $ne: true } }, { pushed: true });
      if (!claimed) continue;
      const ten = n.type === 'soon10';
      await sendToUser(u._id, {
        title: ten ? '⏰ ¡Quedan 10 minutos!' : '🕐 Falta 1 hora',
        body: `${n.data?.title ?? 'Tu tarea'}${n.data?.dueTime ? ` · vence a las ${clock(n.data.dueTime)}` : ' · vence hoy'}`,
        tag: n._id.toString(),
        kind: n.type as 'soon60' | 'soon10',
        taskId: n.task?.toString() ?? null,
      });
    }
  }
}

let running = false;

/** Corre cada minuto mientras el servidor está encendido */
export function startPushScheduler(): void {
  if (!pushEnabled) {
    console.log('ℹ️  Push desactivado (faltan VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY). Los avisos solo suenan con la app abierta.');
    return;
  }
  setInterval(() => {
    if (running) return;
    running = true;
    runPushCycle()
      .catch((err) => console.error('Error en el ciclo de avisos push:', err instanceof Error ? err.message : err))
      .finally(() => {
        running = false;
      });
  }, 60_000);
  console.log('🔔 Avisos push activados (se revisan cada minuto)');
}
