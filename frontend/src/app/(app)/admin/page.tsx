'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Avatar from '@/components/Avatar';
import ConfirmDialog from '@/components/ConfirmDialog';
import Icon from '@/components/Icon';
import Modal from '@/components/Modal';
import Spinner from '@/components/Spinner';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { adminApi, getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/dates';
import { formatPhone, whatsappLink } from '@/lib/phone';
import type { AdminUser } from '@/lib/types';

type Pending = { kind: 'reset' | 'status'; user: AdminUser } | null;

/** Clave temporal recién generada: solo vive en memoria mientras el modal está abierto */
type Issued = { user: AdminUser; password: string } | null;

export default function AdminPage() {
  const { user: me } = useAuth();
  const { notify } = useToast();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<Issued>(null);

  const isAdmin = me?.role === 'admin';

  useEffect(() => {
    document.title = 'Administración · TaskFlow';
  }, []);

  // Solo administradores (el backend también lo exige con requireAdmin)
  useEffect(() => {
    if (me && !isAdmin) router.replace('/dashboard');
  }, [me, isAdmin, router]);

  // Busca 300 ms después de dejar de escribir
  useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listUsers(query);
      setUsers(res.data.users);
      setTotal(res.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const counts = useMemo(
    () => ({
      active: users.filter((u) => u.isActive).length,
      inactive: users.filter((u) => !u.isActive).length,
      temp: users.filter((u) => u.mustChangePassword).length,
    }),
    [users],
  );

  const replace = (updated: AdminUser) => setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));

  async function confirmAction() {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.kind === 'reset') {
        const res = await adminApi.resetPassword(pending.user.id);
        replace(res.data.user);
        setIssued({ user: res.data.user, password: res.data.temporaryPassword });
      } else {
        const res = await adminApi.setStatus(pending.user.id, !pending.user.isActive);
        replace(res.data.user);
        notify(res.message ?? 'Estado actualizado');
      }
      setPending(null);
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  if (!isAdmin) return null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Administración</h1>
          <p className="page-sub">Ayuda a los usuarios que piden recuperar su cuenta y controla quién puede entrar.</p>
        </div>
      </header>

      <div className="admin-summary">
        <div>
          <strong>{total}</strong>
          <span>{query ? 'Resultados' : 'Usuarios'}</span>
        </div>
        <div>
          <strong>{counts.active}</strong>
          <span>Activos</span>
        </div>
        <div>
          <strong>{counts.inactive}</strong>
          <span>Desactivados</span>
        </div>
        <div>
          <strong>{counts.temp}</strong>
          <span>Con clave temporal</span>
        </div>
      </div>

      <section className="panel admin-panel">
        <div className="admin-toolbar">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              inputMode="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por celular o nombre"
              aria-label="Buscar usuarios por celular o nombre"
            />
          </div>
          <p className="admin-tip">
            <Icon name="chat" size={15} /> Cuando alguien te escriba por WhatsApp, verifica que el número coincida antes de
            generar su clave.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading && users.length === 0 ? (
          <Spinner label="Cargando usuarios…" />
        ) : users.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">
              <Icon name="user" size={22} />
            </span>
            <h2>{query ? 'Sin resultados' : 'Aún no hay usuarios'}</h2>
            <p>{query ? `Ningún usuario coincide con “${query}”. Revisa el número.` : 'Las cuentas nuevas aparecerán aquí.'}</p>
          </div>
        ) : (
          <div className={`admin-table-wrap ${loading ? 'is-loading' : ''}`}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Celular</th>
                  <th>Estado</th>
                  <th>Contraseña</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const self = u.id === me?.id;
                  return (
                    <tr key={u.id} className={u.isActive ? '' : 'is-inactive'}>
                      <td data-label="Usuario">
                        <div className="admin-user">
                          <Avatar user={{ name: u.name, avatar: null, avatarColor: 'tinta' }} size={34} />
                          <div>
                            <strong>
                              {u.name}
                              {u.role === 'admin' && <span className="badge badge-ink badge-xs">Admin</span>}
                              {self && <span className="you">Tú</span>}
                            </strong>
                            <small>{u.email ?? `Desde el ${formatDateTime(u.createdAt)}`}</small>
                          </div>
                        </div>
                      </td>
                      <td data-label="Celular" className="mono-num">
                        {u.phone ? formatPhone(u.phone) : <span className="muted">Sin número</span>}
                      </td>
                      <td data-label="Estado">
                        <span className={`status ${u.isActive ? 'status-on' : 'status-off'}`}>
                          {u.isActive ? 'Activa' : 'Desactivada'}
                        </span>
                      </td>
                      <td data-label="Contraseña">
                        {u.mustChangePassword ? (
                          <span className="badge badge-warn">
                            <Icon name="key" size={12} /> Clave temporal
                          </span>
                        ) : (
                          <span className="muted">Propia</span>
                        )}
                      </td>
                      <td className="admin-actions">
                        {self ? (
                          <span className="muted small">Gestiona tu cuenta en Perfil</span>
                        ) : (
                          <>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => setPending({ kind: 'reset', user: u })}
                              disabled={!u.isActive}
                              title={u.isActive ? 'Generar una clave temporal de un solo uso' : 'Activa la cuenta primero'}
                            >
                              <Icon name="key" size={14} /> Clave temporal
                            </button>
                            <button
                              className={`btn btn-ghost btn-sm ${u.isActive ? 'text-danger' : ''}`}
                              onClick={() => setPending({ kind: 'status', user: u })}
                            >
                              <Icon name="power" size={14} /> {u.isActive ? 'Desactivar' : 'Activar'}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {total > users.length && (
              <p className="admin-more muted">
                Mostrando {users.length} de {total}. Busca por celular o nombre para encontrar a alguien en específico.
              </p>
            )}
          </div>
        )}
      </section>

      {pending?.kind === 'reset' && (
        <ConfirmDialog
          title={`¿Generar clave temporal para ${pending.user.name}?`}
          message="Su contraseña actual dejará de funcionar y se cerrarán sus sesiones abiertas. Al entrar con la clave temporal deberá crear una contraseña nueva."
          confirmLabel="Generar clave"
          busy={busy}
          onConfirm={confirmAction}
          onCancel={() => setPending(null)}
        />
      )}

      {pending?.kind === 'status' && (
        <ConfirmDialog
          title={pending.user.isActive ? `¿Desactivar a ${pending.user.name}?` : `¿Activar a ${pending.user.name}?`}
          message={
            pending.user.isActive
              ? 'No podrá iniciar sesión y sus sesiones abiertas se cerrarán. Sus tareas se conservan y puedes reactivarla cuando quieras.'
              : 'Podrá volver a iniciar sesión con su contraseña.'
          }
          confirmLabel={pending.user.isActive ? 'Desactivar' : 'Activar'}
          danger={pending.user.isActive}
          busy={busy}
          onConfirm={confirmAction}
          onCancel={() => setPending(null)}
        />
      )}

      {issued && <TempPasswordModal issued={issued} onClose={() => setIssued(null)} />}
    </div>
  );
}

function TempPasswordModal({ issued, onClose }: { issued: NonNullable<Issued>; onClose: () => void }) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  const { user, password } = issued;
  const firstName = user.name.split(' ')[0];

  const message = `Hola ${firstName}, tu clave temporal de TaskFlow es: ${password}\nEntra con tu número de celular y esta clave. Te pediremos crear una contraseña nueva.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      notify('Clave copiada');
    } catch {
      notify('No se pudo copiar. Selecciónala y cópiala manualmente.', 'error');
    }
  }

  return (
    <Modal title="Clave temporal generada" onClose={onClose}>
      <p className="confirm-text">
        Envíasela a <strong>{user.name}</strong>
        {user.phone ? ` (${formatPhone(user.phone)})` : ''}. Al entrar deberá cambiarla por una propia.
      </p>

      <div className="temp-pass">
        <code aria-label="Clave temporal">{password}</code>
        <button className="btn btn-outline btn-sm" onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} size={15} /> {copied ? 'Copiada' : 'Copiar'}
        </button>
      </div>

      <div className="alert alert-warn">
        <Icon name="alert" size={16} />
        <span>Esta clave solo se muestra una vez. Cuando cierres esta ventana ya no podrás volver a verla.</span>
      </div>

      <div className="form-actions">
        <button className="btn btn-ghost" onClick={onClose}>
          Listo, cerrar
        </button>
        {user.phone && (
          <a
            className="btn btn-whatsapp"
            href={whatsappLink(message, user.phone)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="chat" size={16} /> Enviar por WhatsApp
          </a>
        )}
      </div>
    </Modal>
  );
}
