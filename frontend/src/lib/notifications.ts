import { describeDeadline, formatTime, relativeDay } from './dates';
import { pushApi } from './api';
import { isIOS, isStandalone, registerServiceWorker } from './pwa';
import type { AppNotification, NotificationType } from './types';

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
    case 'soon60':
      return {
        title: 'Falta 1 hora para que venza',
        task: title,
        detail: dueTime ? `Vence hoy a las ${formatTime(dueTime)}` : 'Vence hoy al terminar el día',
      };
    case 'soon10':
      return {
        title: '¡Quedan 10 minutos!',
        task: title,
        detail: dueTime ? `Vence hoy a las ${formatTime(dueTime)}` : 'Vence hoy al terminar el día',
      };
    case 'completed':
      return { title: '¡Tarea completada!', task: title, detail: 'Buen trabajo. Sigue así.' };
  }
}

const BROWSER_KEY = 'taskflow_browser_notifications';
const SOUND_KEY = 'taskflow_sound';

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sin almacenamiento */
  }
};

/**
 * Estado de los avisos del sistema en este dispositivo:
 *  - ready: se pueden activar
 *  - needs-install: iPhone/iPad desde Safari. Apple solo permite avisos si TaskFlow está en la pantalla de inicio
 *  - unsupported: el navegador no los admite
 */
export type DeviceSupport = 'ready' | 'needs-install' | 'unsupported';

export function deviceSupport(): DeviceSupport {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIOS() && !isStandalone()) return 'needs-install';
  return 'Notification' in window && 'serviceWorker' in navigator ? 'ready' : 'unsupported';
}

/** Preferencias y permisos de avisos de este dispositivo */
export const browserAlerts = {
  supported: () => deviceSupport() === 'ready',
  permission: (): NotificationPermission | 'unsupported' => ('Notification' in window ? Notification.permission : 'unsupported'),
  enabled(): boolean {
    return read(BROWSER_KEY) === '1' && 'Notification' in window && Notification.permission === 'granted';
  },
  set(value: boolean) {
    write(BROWSER_KEY, value ? '1' : '0');
  },
};

export const soundPref = {
  enabled: () => read(SOUND_KEY) !== '0',
  set: (value: boolean) => write(SOUND_KEY, value ? '1' : '0'),
};

export type AlertKind = NotificationType | 'test';

/**
 * Muestra el aviso en el sistema (barra de notificaciones del celular o del equipo).
 * Se hace desde el service worker porque Android no permite `new Notification()`.
 */
export async function showSystemNotification(opts: { title: string; body: string; tag: string; kind: AlertKind }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const urgent = opts.kind === 'soon10';
  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body: opts.body,
    tag: opts.tag,
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    renotify: true,
    silent: false,
    requireInteraction: urgent,
    vibrate: urgent ? [300, 150, 300, 150, 600] : [200, 100, 200],
    data: { url: '/dashboard' },
  };
  try {
    const reg = (await navigator.serviceWorker?.getRegistration()) ?? (await registerServiceWorker());
    if (reg) return void (await reg.showNotification(opts.title, options));
  } catch {
    /* se intenta el método clásico */
  }
  try {
    new Notification(opts.title, options);
  } catch {
    /* Android sin service worker: no hay forma de mostrarla */
  }
}

// ---- Sonido (Web Audio: no necesita archivos y funciona sin conexión) ----

let audio: AudioContext | null = null;

function getAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audio ??= new Ctor();
  return audio;
}

/** iPhone y Android solo dejan sonar audio después de un toque: se desbloquea con la primera interacción */
export function unlockAudio() {
  const unlock = () => {
    const ctx = getAudio();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    ['pointerdown', 'touchend', 'keydown'].forEach((e) => window.removeEventListener(e, unlock));
  };
  ['pointerdown', 'touchend', 'keydown'].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
}

function tone(ctx: AudioContext, freq: number, start: number, length: number, volume: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

/** soon10 = tres tonos urgentes, soon60 = dos tonos suaves, el resto = un "ping" */
export function playAlertSound(kind: AlertKind) {
  if (!soundPref.enabled()) return;
  const ctx = getAudio();
  if (!ctx) return;
  void ctx.resume().then(() => {
    const t = ctx.currentTime + 0.02;
    if (kind === 'soon10') {
      [880, 1175, 880, 1175].forEach((f, i) => tone(ctx, f, t + i * 0.22, 0.2, 0.35));
    } else if (kind === 'soon60' || kind === 'test') {
      tone(ctx, 784, t, 0.28, 0.25);
      tone(ctx, 1047, t + 0.2, 0.4, 0.25);
    } else {
      tone(ctx, 988, t, 0.3, 0.18);
    }
  });
}

// ---- Push (avisos con la app cerrada) ----

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Registra este dispositivo en el servidor para recibir avisos aunque TaskFlow esté cerrada */
export async function enablePush(): Promise<boolean> {
  try {
    const reg = (await registerServiceWorker()) && (await navigator.serviceWorker.ready);
    if (!reg || !('PushManager' in window)) return false;
    const key = (await pushApi.key()).data;
    if (!key.enabled || !key.publicKey) return false;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key.publicKey) }));
    const json = sub.toJSON();
    await pushApi.subscribe({
      endpoint: sub.endpoint,
      keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    return true;
  } catch {
    return false;
  }
}

export async function disablePush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await pushApi.unsubscribe(sub.endpoint).catch(() => undefined);
    await sub.unsubscribe();
  } catch {
    /* nada que quitar */
  }
}

export async function hasPush(): Promise<boolean> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    return Boolean(await reg?.pushManager?.getSubscription());
  } catch {
    return false;
  }
}
