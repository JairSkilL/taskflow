'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import ConfirmDialog from '@/components/ConfirmDialog';
import Icon, { type IconName } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { authApi, getErrorMessage } from '@/lib/api';
import { formatPhone } from '@/lib/phone';
import { browserAlerts } from '@/lib/notifications';
import type { UserPreferences } from '@/lib/types';

type ThemeChoice = 'light' | 'dark' | 'system';
const THEME_KEY = 'taskflow_theme';

const THEMES: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
  { value: 'system', label: 'Según el sistema', icon: 'monitor' },
];

const NOTICE_OPTIONS: { key: keyof UserPreferences; label: string; hint: string }[] = [
  { key: 'notifyDeadline', label: 'Fecha límite cercana', hint: 'Cuando una tarea vence hoy o mañana.' },
  { key: 'notifyOverdue', label: 'Tareas atrasadas', hint: 'Cuando una tarea pendiente ya pasó su fecha.' },
  { key: 'notifyPending', label: 'Resumen de pendientes', hint: 'Un aviso al día con cuántas actividades te faltan.' },
  { key: 'notifyCompleted', label: 'Tarea completada', hint: 'Una confirmación cada vez que terminas una tarea.' },
];

function readTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* sin almacenamiento */
  }
  return 'system';
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
      disabled={disabled}
    >
      <span />
    </button>
  );
}

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { notify } = useToast();
  const [theme, setTheme] = useState<ThemeChoice>('system');
  const [browser, setBrowser] = useState(false);
  const [browserSupported, setBrowserSupported] = useState(true);
  const [saving, setSaving] = useState<keyof UserPreferences | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    document.title = 'Configuración · TaskFlow';
    setTheme(readTheme());
    setBrowserSupported(browserAlerts.supported());
    setBrowser(browserAlerts.supported() && browserAlerts.enabled());
  }, []);

  function chooseTheme(next: ThemeChoice) {
    setTheme(next);
    const root = document.documentElement;
    try {
      if (next === 'system') {
        delete root.dataset.theme;
        localStorage.removeItem(THEME_KEY);
      } else {
        root.dataset.theme = next;
        localStorage.setItem(THEME_KEY, next);
      }
    } catch {
      if (next !== 'system') root.dataset.theme = next;
    }
  }

  async function togglePreference(key: keyof UserPreferences, value: boolean) {
    if (!user) return;
    setSaving(key);
    updateUser({ ...user, preferences: { ...user.preferences, [key]: value } });
    try {
      const res = await authApi.updatePreferences({ [key]: value });
      updateUser(res.data.user);
    } catch (err) {
      updateUser(user);
      notify(getErrorMessage(err), 'error');
    } finally {
      setSaving(null);
    }
  }

  async function toggleBrowser(value: boolean) {
    if (!value) {
      browserAlerts.set(false);
      setBrowser(false);
      return;
    }
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') {
      notify('El navegador bloqueó las notificaciones. Actívalas en los permisos del sitio.', 'error');
      return;
    }
    browserAlerts.set(true);
    setBrowser(true);
    notify('Te avisaremos también fuera de TaskFlow');
  }

  if (!user) return null;

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <div>
          <h1>Configuración</h1>
          <p className="page-sub">Ajusta la apariencia y los avisos de TaskFlow.</p>
        </div>
      </header>

      <section className="panel settings-block">
        <div className="settings-head">
          <h2>Apariencia</h2>
          <p className="muted">Elige cómo se ve TaskFlow en este dispositivo.</p>
        </div>
        <div className="theme-options" role="radiogroup" aria-label="Tema">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={theme === t.value}
              className={`theme-option theme-${t.value} ${theme === t.value ? 'is-active' : ''}`}
              onClick={() => chooseTheme(t.value)}
            >
              <span className="theme-preview" aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span className="theme-label">
                <Icon name={t.icon} size={15} /> {t.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel settings-block">
        <div className="settings-head">
          <h2>Notificaciones</h2>
          <p className="muted">Qué avisos quieres ver en la campana de la barra superior.</p>
        </div>
        <ul className="settings-list">
          {NOTICE_OPTIONS.map((o) => (
            <li key={o.key}>
              <div>
                <strong>{o.label}</strong>
                <span className="muted">{o.hint}</span>
              </div>
              <Switch
                checked={user.preferences[o.key]}
                onChange={(v) => togglePreference(o.key, v)}
                label={o.label}
                disabled={saving === o.key}
              />
            </li>
          ))}
          <li>
            <div>
              <strong>Avisos del navegador</strong>
              <span className="muted">
                {browserSupported
                  ? 'Muestra los avisos nuevos aunque estés en otra pestaña.'
                  : 'Tu navegador no admite notificaciones.'}
              </span>
            </div>
            <Switch checked={browser} onChange={toggleBrowser} label="Avisos del navegador" disabled={!browserSupported} />
          </li>
        </ul>
      </section>

      <section className="panel settings-block">
        <div className="settings-head">
          <h2>Cuenta</h2>
        </div>
        <div className="account-row">
          <Avatar user={user} size={44} />
          <div>
            <strong>{user.name}</strong>
            <span className="muted">{user.phone ? formatPhone(user.phone) : user.email}</span>
          </div>
          <Link href="/profile" className="btn btn-outline btn-sm">
            Editar perfil
          </Link>
        </div>
        <button type="button" className="btn btn-ghost settings-logout" onClick={() => setConfirmLogout(true)}>
          <Icon name="logout" size={16} /> Cerrar sesión
        </button>
      </section>

      {confirmLogout && (
        <ConfirmDialog
          title="¿Cerrar sesión?"
          message="Tendrás que ingresar tu celular o correo y tu contraseña para volver a entrar."
          confirmLabel="Cerrar sesión"
          onConfirm={logout}
          onCancel={() => setConfirmLogout(false)}
        />
      )}
    </div>
  );
}
