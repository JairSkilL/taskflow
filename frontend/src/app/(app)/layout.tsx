'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Sidebar from '@/components/Sidebar';
import Spinner from '@/components/Spinner';
import Topbar from '@/components/Topbar';
import { useAuth } from '@/context/AuthContext';
import { NotificationsProvider } from '@/context/NotificationsContext';
import { TasksProvider } from '@/context/TasksContext';

/**
 * Layout de las rutas protegidas (dashboard, tareas, favoritos, calendario, perfil, configuración).
 * Si no hay usuario autenticado, redirige al login.
 * (El backend también rechaza cualquier petición sin token válido.)
 */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login?auth=1');
    // Con clave temporal no puede usar la app hasta crear su contraseña
    else if (user.mustChangePassword) router.replace('/change-password');
  }, [user, loading, router]);

  if (loading || !user || user.mustChangePassword) {
    return (
      <main className="center-screen">
        <Spinner label="Verificando sesión…" />
      </main>
    );
  }

  return (
    <NotificationsProvider>
      <TasksProvider>
        <Shell>{children}</Shell>
      </TasksProvider>
    </NotificationsProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // Cierra el menú móvil al cambiar de página
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="app-shell">
      <Suspense fallback={<aside className="sidebar" />}>
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      </Suspense>
      {menuOpen && <div className="sidebar-scrim" onClick={() => setMenuOpen(false)} aria-hidden />}

      <div className="app-main">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
