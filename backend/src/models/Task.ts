import { Schema, Types, model } from 'mongoose';

export const TASK_STATUS = ['pendiente', 'completada'] as const;
export const TASK_CATEGORIES = ['trabajo', 'personal', 'estudios', 'hogar', 'otros'] as const;
export const TASK_PRIORITIES = ['alta', 'media', 'baja'] as const;

export const MAX_SUBTASKS = 30;
export const MAX_ATTACHMENTS = 10;

export type TaskStatus = (typeof TASK_STATUS)[number];
export type TaskCategory = (typeof TASK_CATEGORIES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface ISubtask {
  _id: Types.ObjectId;
  title: string;
  done: boolean;
}

export interface IAttachment {
  _id: Types.ObjectId;
  fileId: Types.ObjectId; // archivo guardado en GridFS (colección attachments)
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface ITask {
  title: string;
  /** Texto con formato simple: **negrita** y *cursiva* */
  description: string;
  status: TaskStatus;
  category: TaskCategory;
  priority: TaskPriority;
  /** Fecha límite en formato YYYY-MM-DD (sin hora, evita desfases de zona horaria) */
  dueDate: string | null;
  /** Hora límite opcional HH:MM */
  dueTime: string | null;
  favorite: boolean;
  subtasks: ISubtask[];
  attachments: IAttachment[];
  completedAt: Date | null;
  user: Types.ObjectId; // dueño de la tarea
  createdAt: Date;
  updatedAt: Date;
}

const subtaskSchema = new Schema<ISubtask>({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  done: { type: Boolean, default: false },
});

const attachmentSchema = new Schema<IAttachment>({
  fileId: { type: Schema.Types.ObjectId, required: true },
  name: { type: String, required: true, maxlength: 140 },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: TASK_STATUS, default: 'pendiente' },
    category: { type: String, enum: TASK_CATEGORIES, default: 'personal' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'media' },
    dueDate: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
    dueTime: { type: String, default: null, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    favorite: { type: Boolean, default: false },
    subtasks: { type: [subtaskSchema], default: [] },
    attachments: { type: [attachmentSchema], default: [] },
    completedAt: { type: Date, default: null },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ user: 1, dueDate: 1 });

export const Task = model<ITask>('Task', taskSchema);
