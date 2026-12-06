'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getErrorMessage, notificationsApi } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { browserAlerts, notificationText } from '@/lib/notifications';
import type { AppNotification } from '@/lib/types';
import { useToast } from './ToastContext';

interface NotificationsValue {
  items: AppNotification[];
  unread: number;
  loading: boolean;
  /** Vuelve a consultar (se llama tras cambios en las tareas) */
  refresh: () => void;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearRead: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsValue | null>(null);

const POLL_MS = 60_000;

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const seen = useRef<Set<string> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await notificationsApi.list(todayISO());
      const list = res.data.notifications;

      // Avisos nuevos desde la última consulta -> aviso del navegador (si está activado)
      if (seen.current) {
        const fresh = list.filter((n) => !n.read && !seen.current!.has(n.id));
        if (fresh.length && browserAlerts.enabled()) {
          fresh.slice(0, 3).forEach((n) => {
            const text = notificationText(n);
            new Notification('TaskFlow', { body: [text.title, text.task, text.detail].filter(Boolean).join('\n'), tag: n.id });
          });
        }
      }
      seen.current = new Set(list.map((n) => n.id));

      setItems(list);
      setUnread(res.data.unread);
    } catch {
      // sin conexión: se reintenta en el próximo ciclo
    } finally {
      setLoading(false);
    }
  }, []);

  // Consulta al entrar y luego cada minuto
  useEffect(() => {
    void load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const refresh = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void load(), 600);
  }, [load]);

  const markRead = useCallback(async (id: string) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    await notificationsApi.markRead(id).catch(() => undefined);
  }, []);

  const markAllRead = useCallback(async () => {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try {
      await notificationsApi.markAllRead();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  }, [notify]);

  const remove = useCallback(async (id: string) => {
    setItems((list) => {
      const target = list.find((n) => n.id === id);
      if (target && !target.read) setUnread((u) => Math.max(0, u - 1));
      return list.filter((n) => n.id !== id);
    });
    await notificationsApi.remove(id).catch(() => undefined);
  }, []);

  const clearRead = useCallback(async () => {
    setItems((list) => list.filter((n) => !n.read));
    await notificationsApi.clearRead().catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ items, unread, loading, refresh, markRead, markAllRead, remove, clearRead }),
    [items, unread, loading, refresh, markRead, markAllRead, remove, clearRead],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications debe usarse dentro de <NotificationsProvider>');
  return ctx;
}
