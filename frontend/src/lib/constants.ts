import type { TaskCategory, TaskPriority } from './types';

/**
 * Categorías en orden fijo. Cada una tiene un color de identidad (variable CSS --cat-*),
 * validado para personas con daltonismo y siempre acompañado de su nombre.
 */
export const CATEGORIES: { value: TaskCategory; label: string }[] = [
  { value: 'trabajo', label: 'Trabajo' },
  { value: 'personal', label: 'Personal' },
  { value: 'estudios', label: 'Estudios' },
  { value: 'hogar', label: 'Hogar' },
  { value: 'otros', label: 'Otros' },
];

export const PRIORITIES: { value: TaskPriority; label: string; level: number }[] = [
  { value: 'alta', label: 'Alta', level: 3 },
  { value: 'media', label: 'Media', level: 2 },
  { value: 'baja', label: 'Baja', level: 1 },
];

export const categoryLabel = (c: TaskCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? c;
export const priorityInfo = (p: TaskPriority) => PRIORITIES.find((x) => x.value === p) ?? PRIORITIES[1];
