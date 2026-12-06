import { describeDeadline, relativeDay } from './dates';
import type { AppNotification } from './types';

export interface NotificationText {
  title: string;
  task: string | null;
  detail: string;
}

/** Arma el mensaje de una notificación (se calcula al mostrarla, así "mañana" siempre es correcto) */
export function notificationText(n: AppNotification): NotificationText {
  const { title, dueDate, dueTime, count } = n.data;
  switch (n.type) {
    case 'deadline':
      return {
        title: '¡Tienes una tarea pendiente!',
        task: title,
        detail: dueDate ? `Fecha límite: ${describeDeadline(dueDate, dueTime)}` : 'Se acerca su fecha límite',
      };
    case 'overdue':
      return {
        title: 'Tarea atrasada',
        task: title,
        detail: dueDate ? `Venció ${relativeDay(dueDate)}. Complétala o cambia la fecha.` : 'Su fecha límite ya pasó',
      };
    case 'pending': {
      const total = count ?? 0;
      return {
        title: `Tienes ${total} ${total === 1 ? 'actividad pendiente' : 'actividades pendientes'}`,
        task: null,
        detail: 'Revisa tu lista y organiza tu día.',
      };
    }
    case 'completed':
      return { title: '¡Tarea completada!', task: title, detail: 'Buen trabajo. Sigue así.' };
  }
}

const BROWSER_KEY = 'taskflow_browser_notifications';

/** Preferencia local: mostrar también avisos del navegador (solo en este dispositivo) */
export const browserAlerts = {
  supported: () => typeof window !== 'undefined' && 'Notification' in window,
  enabled(): boolean {
    try {
      return localStorage.getItem(BROWSER_KEY) === '1' && Notification.permission === 'granted';
    } catch {
      return false;
    }
  },
  set(value: boolean) {
    try {
      localStorage.setItem(BROWSER_KEY, value ? '1' : '0');
    } catch {
      /* sin almacenamiento */
    }
  },
};
