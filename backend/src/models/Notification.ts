import { Schema, Types, model } from 'mongoose';

export const NOTIFICATION_TYPES = ['deadline', 'overdue', 'pending', 'completed', 'soon60', 'soon10'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotification {
  user: Types.ObjectId;
  type: NotificationType;
  /** Clave única por usuario: evita crear el mismo aviso dos veces */
  key: string;
  task: Types.ObjectId | null;
  /** Datos para armar el mensaje en el cliente (así "mañana" siempre es correcto) */
  data: {
    title?: string;
    dueDate?: string | null;
    dueTime?: string | null;
    count?: number;
  };
  read: boolean;
  /** Ya se envió como notificación push (evita repetirla) */
  pushed?: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  key: { type: String, required: true },
  task: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
  data: {
    title: String,
    dueDate: String,
    dueTime: String,
    count: Number,
  },
  read: { type: Boolean, default: false },
  pushed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

notificationSchema.index({ user: 1, key: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1 });
// Las notificaciones se borran solas a los 30 días
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export const Notification = model<INotification>('Notification', notificationSchema);
