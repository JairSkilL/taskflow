'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { useTasks } from '@/context/TasksContext';
import { CATEGORIES } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import Icon, { type IconName } from './Icon';
import Logo from './Logo';

export default function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const activeCategory = pathname === '/tasks' ? params.get('category') : null;
  const { tasks } = useTasks();

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => t.status === 'pendiente');
    const byCategory = Object.fromEntries(
      CATEGORIES.map((c) => [c.value, pending.filter((t) => t.category === c.value).length]),
    );
    return {
      pending: pending.length,
      favorites: tasks.filter((t) => t.favorite).length,
      done: tasks.length - pending.length,
      total: tasks.length,
      byCategory,
    };
  }, [tasks]);

  const { user } = useAuth();
  const nav: { href: string; label: string; icon: IconName; count?: number }[] = [
    { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { href: '/tasks', label: 'Tareas', icon: 'tasks', count: stats.pending },
    { href: '/favorites', label: 'Favoritos', icon: 'star', count: stats.favorites },
    { href: '/calendar', label: 'Calendario', icon: 'calendar' },
  ];

  const isAdmin = user?.role === 'admin';
  const percent = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Menú principal">
      <div className="sidebar-top">
        <Link href="/dashboard" onClick={onNavigate} className="sidebar-logo">
          <Logo />
        </Link>

        <nav className="nav-group">
          {nav.map((item) => {
            const active = pathname === item.href && !(item.href === '/tasks' && activeCategory);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
                {!!item.count && <span className="nav-count">{item.count}</span>}
              </Link>
            );
          })}
        </nav>

        <p className="nav-heading">Categorías</p>
        <nav className="nav-group">
          {CATEGORIES.map((c) => (
            <Link
              key={c.value}
              href={`/tasks?category=${c.value}`}
              onClick={onNavigate}
              className={`nav-item ${activeCategory === c.value ? 'active' : ''}`}
            >
              <span className={`dot cat-${c.value}`} aria-hidden />
              <span>{c.label}</span>
              {stats.byCategory[c.value] > 0 && <span className="nav-count">{stats.byCategory[c.value]}</span>}
            </Link>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="mini-progress">
          <div className="mini-progress-row">
            <span>Tu avance</span>
            <strong>{percent}%</strong>
          </div>
          <div className="bar-track">
            <span style={{ width: `${percent}%` }} />
          </div>
          <small>
            {stats.done} de {stats.total} completadas
          </small>
        </div>

        {isAdmin && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className={`nav-item ${pathname === '/admin' ? 'active' : ''}`}
            aria-current={pathname === '/admin' ? 'page' : undefined}
          >
            <Icon name="shield" />
            <span>Administración</span>
          </Link>
        )}
        <Link
          href="/settings"
          onClick={onNavigate}
          className={`nav-item ${pathname === '/settings' ? 'active' : ''}`}
          aria-current={pathname === '/settings' ? 'page' : undefined}
        >
          <Icon name="settings" />
          <span>Configuración</span>
        </Link>
      </div>
    </aside>
  );
}
