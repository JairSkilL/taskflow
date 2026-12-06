'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import ConfirmDialog from './ConfirmDialog';
import Logo from './Logo';

const links = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/tasks', label: 'Mis tareas' },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const [confirming, setConfirming] = useState(false);

  const initials =
    user?.name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '';

  async function handleLogout() {
    setConfirming(false);
    await logout();
    notify('Sesión cerrada correctamente', 'info');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/dashboard" aria-label="Ir al Dashboard">
          <Logo />
        </Link>

        <nav className="nav-links" aria-label="Navegación principal">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href ? 'active' : ''}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="nav-user">
          <span className="avatar" aria-hidden>
            {initials}
          </span>
          <span className="nav-user-name">{user?.name}</span>
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirming(true)}>
            Cerrar sesión
          </button>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Cerrar sesión"
          message="¿Seguro que deseas cerrar tu sesión?"
          confirmLabel="Cerrar sesión"
          onConfirm={handleLogout}
          onCancel={() => setConfirming(false)}
        />
      )}
    </header>
  );
}
