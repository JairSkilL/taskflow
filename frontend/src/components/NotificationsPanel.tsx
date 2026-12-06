'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { useTasks } from '@/context/TasksContext';
import { timeAgo } from '@/lib/dates';
import { notificationText } from '@/lib/notifications';
import type { AppNotification, NotificationType } from '@/lib/types';
import { useDismiss } from '@/lib/useDismiss';
import Icon, { type IconName } from './Icon';

const TYPE_ICON: Record<NotificationType, IconName> = {
  deadline: 'clock',
  overdue: 'alert',
  pending: 'tasks',
  completed: 'checkCircle',
  soon60: 'clock',
  soon10: 'bell',
};

/** Campana con contador y panel de notificaciones */
export default function NotificationsPanel() {
  const { items, unread, loading, markRead, markAllRead, remove, clearRead } = useNotifications();
  const { tasks, openDetail } = useTasks();
  const [open, setOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const list = onlyUnread ? items.filter((n) => !n.read) : items;
  const hasRead = items.some((n) => n.read);

  function handleClick(n: AppNotification) {
    if (!n.read) void markRead(n.id);
    if (n.taskId && tasks.some((t) => t.id === n.taskId)) {
      openDetail(n.taskId);
      setOpen(false);
    }
  }

  return (
    <div className="notif" ref={ref}>
      <button
        className={`icon-btn notif-bell ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
        aria-expanded={open}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-panel" role="dialog" aria-label="Notificaciones">
          <div className="notif-head">
            <h2>Notificaciones</h2>
            {unread > 0 && (
              <button className="link-btn" onClick={markAllRead}>
                Marcar todo como leído
              </button>
            )}
          </div>

          <div className="notif-tabs" role="group" aria-label="Filtrar notificaciones">
            <button className={`seg ${!onlyUnread ? 'active' : ''}`} onClick={() => setOnlyUnread(false)}>
              Todas
            </button>
            <button className={`seg ${onlyUnread ? 'active' : ''}`} onClick={() => setOnlyUnread(true)}>
              Sin leer {unread > 0 && <span className="chip-count">{unread}</span>}
            </button>
          </div>

          <div className="notif-list">
            {loading ? (
              <p className="notif-empty">Cargando…</p>
            ) : list.length === 0 ? (
              <div className="notif-empty">
                <Icon name="bell" size={22} />
                <p>{onlyUnread ? 'Estás al día. No hay avisos sin leer.' : 'Aquí verás avisos de fechas límite, tareas atrasadas y logros.'}</p>
              </div>
            ) : (
              <ul>
                {list.map((n) => {
                  const text = notificationText(n);
                  return (
                    <li key={n.id} className={`notif-item type-${n.type} ${n.read ? '' : 'is-unread'}`}>
                      <button className="notif-main" onClick={() => handleClick(n)}>
                        <span className="notif-icon" aria-hidden>
                          <Icon name={TYPE_ICON[n.type]} size={17} />
                        </span>
                        <span className="notif-body">
                          <span className="notif-source">
                            TaskFlow <span className="notif-time">{timeAgo(n.createdAt)}</span>
                          </span>
                          <strong className="notif-title">{text.title}</strong>
                          {text.task && <span className="notif-task">{text.task}</span>}
                          <span className="notif-detail">{text.detail}</span>
                        </span>
                      </button>
                      <button className="notif-remove" onClick={() => remove(n.id)} aria-label="Eliminar notificación">
                        <Icon name="close" size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="notif-foot">
            <Link href="/settings" onClick={() => setOpen(false)} className="link">
              Configurar avisos
            </Link>
            {hasRead && (
              <button className="link-btn" onClick={clearRead}>
                Borrar leídas
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
