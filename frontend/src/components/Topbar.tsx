'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TasksContext';
import { useToast } from '@/context/ToastContext';
import { useDismiss } from '@/lib/useDismiss';
import Avatar from './Avatar';
import ConfirmDialog from './ConfirmDialog';
import GlobalSearch from './GlobalSearch';
import { formatPhone } from '@/lib/phone';
import Icon from './Icon';
import Logo from './Logo';
import NotificationsPanel from './NotificationsPanel';

/** Barra superior: buscador, crear tarea, notificaciones y menú de perfil */
export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const { openCreate } = useTasks();

  return (
    <header className="topbar">
      <button className="icon-btn only-mobile" onClick={onMenu} aria-label="Abrir menú">
        <Icon name="menu" />
      </button>
      <Link href="/dashboard" className="only-mobile topbar-logo" aria-label="TaskFlow">
        <Logo />
      </Link>

      <div className="topbar-search only-desktop">
        <GlobalSearch />
      </div>

      <div className="topbar-actions">
        <button className="btn btn-outline btn-create only-desktop" onClick={() => openCreate()}>
          <Icon name="plus" size={16} /> Crear
        </button>
        <div className="only-mobile">
          <GlobalSearch compact />
        </div>
        <NotificationsPanel />
        <UserMenu />
      </div>

      {/* Botón flotante para crear en el celular */}
      <button className="fab only-mobile" onClick={() => openCreate()} aria-label="Crear tarea">
        <Icon name="plus" size={22} />
      </button>
    </header>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div className="user-menu" ref={ref}>
      <button
        className="avatar-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Menú de perfil"
        aria-expanded={open}
      >
        <Avatar user={user} size={34} />
      </button>

      {open && (
        <div className="menu" role="menu">
          <div className="menu-user">
            <Avatar user={user} size={40} />
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.phone ? formatPhone(user.phone) : user?.email}</small>
            </div>
          </div>
          <Link href="/profile" className="menu-item" role="menuitem" onClick={close}>
            <Icon name="user" size={17} /> Mi perfil
          </Link>
          <Link href="/settings" className="menu-item" role="menuitem" onClick={close}>
            <Icon name="settings" size={17} /> Configuración
          </Link>
          <hr />
          <button
            className="menu-item"
            role="menuitem"
            onClick={() => {
              close();
              setConfirm(true);
            }}
          >
            <Icon name="logout" size={17} /> Cerrar sesión
          </button>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title="Cerrar sesión"
          message="Tendrás que ingresar tu número de celular (o correo) y contraseña para volver a entrar."
          confirmLabel="Cerrar sesión"
          onConfirm={async () => {
            setConfirm(false);
            await logout();
            notify('Sesión cerrada', 'info');
          }}
          onCancel={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
