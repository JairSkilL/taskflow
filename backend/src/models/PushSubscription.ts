import { Schema, Types, model } from 'mongoose';

/** Un dispositivo (navegador o app instalada) que aceptó recibir notificaciones push */
export interface IPushSubscription {
  user: Types.ObjectId;
  endpoint: string;
  p256dh: string;
  auth: string;
  /** Zona horaria del usuario, para calcular "falta 1 hora" con la hora de su celular */
  timeZone: string;
  createdAt: Date;
}

const pushSubscriptionSchema = new Schema<IPushSubscription>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  endpoint: { type: String, required: true, unique: true },
  p256dh: { type: String, required: true },
  auth: { type: String, required: true },
  timeZone: { type: String, default: 'America/Lima' },
  createdAt: { type: Date, default: Date.now },
});

export const PushSubscription = model<IPushSubscription>('PushSubscription', pushSubscriptionSchema);
