import { z } from 'zod';
import { MAX_SUBTASKS, TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUS } from '../models/Task';

const title = z
  .string({ required_error: 'El nombre de la tarea es obligatorio' })
  .trim()
  .min(1, 'El nombre de la tarea es obligatorio')
  .max(100, 'El nombre no puede superar los 100 caracteres');

const description = z.string().trim().max(2000, 'La descripción no puede superar los 2000 caracteres');

const status = z.enum(TASK_STATUS, {
  errorMap: () => ({ message: 'El estado debe ser "pendiente" o "completada"' }),
});
const category = z.enum(TASK_CATEGORIES, {
  errorMap: () => ({ message: 'Selecciona una categoría válida' }),
});
const priority = z.enum(TASK_PRIORITIES, {
  errorMap: () => ({ message: 'Selecciona una prioridad válida (alta, media o baja)' }),
});

/** Fecha YYYY-MM-DD válida */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .refine((value) => {
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, 'La fecha no es válida');

const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener el formato HH:MM');

/** Acepta un valor válido, "" (se convierte en null) o null */
const nullable = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([schema, z.literal('').transform(() => null), z.null()]);

const subtaskTitle = z
  .string({ required_error: 'Escribe la subtarea' })
  .trim()
  .min(1, 'Escribe la subtarea')
  .max(120, 'La subtarea no puede superar los 120 caracteres');

export const createTaskSchema = z.object({
  title,
  description: description.optional().default(''),
  status: status.optional().default('pendiente'),
  category: category.optional().default('personal'),
  priority: priority.optional().default('media'),
  dueDate: nullable(isoDate).optional().default(null),
  dueTime: nullable(timeOfDay).optional().default(null),
  favorite: z.boolean().optional().default(false),
  subtasks: z
    .array(subtaskTitle)
    .max(MAX_SUBTASKS, `Máximo ${MAX_SUBTASKS} subtareas`)
    .optional()
    .default([]),
});

export const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    status: status.optional(),
    category: category.optional(),
    priority: priority.optional(),
    dueDate: nullable(isoDate).optional(),
    dueTime: nullable(timeOfDay).optional(),
    favorite: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Envía al menos un campo para actualizar' });

export const statusSchema = z.object({ status });
export const favoriteSchema = z.object({ favorite: z.boolean({ required_error: 'Indica si es favorita' }) });

export const createSubtaskSchema = z.object({ title: subtaskTitle });
export const updateSubtaskSchema = z
  .object({ title: subtaskTitle.optional(), done: z.boolean().optional() })
  .refine((d) => d.title !== undefined || d.done !== undefined, { message: 'Envía el título o el estado' });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
