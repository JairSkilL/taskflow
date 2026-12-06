'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import ConfirmDialog from '@/components/ConfirmDialog';
import Icon, { type IconName } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { authApi, getErrorMessage, pushApi } from '@/lib/api';
import { formatPhone } from '@/lib/phone';
import {
  browserAlerts,
  deviceSupport,
  disablePush,
  enablePush,
  hasPush,
  playAlertSound,
  showSystemNotification,
  soundPref,
  type DeviceSupport,
} from '@/lib/notifications';
import { isIOS, registerServiceWorker, useInstallPrompt } from '@/lib/pwa';
import type { UserPreferences } from '@/lib/types';

type ThemeChoice = 'light' | 'dark' | 'system';
const THEME_KEY = 'taskflow_theme';

const THEMES: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
  { value: 'system', label: 'Según el sistema', icon: 'monitor' },
];

const NOTICE_OPTIONS: { key: keyof UserPreferences; label: string; hint: string }[] = [
  { key: 'notifyHour', label: '1 hora antes de que venza', hint: 'Un aviso cuando falta una hora para la hora límite de una tarea.' },
  { key: 'notifyTenMin', label: '10 minutos antes de que venza', hint: 'Una alerta con sonido cuando faltan 10 minutos. Si la tarea solo tiene fecha, vence a las 11:59 p. m.' },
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
  const [support, setSupport] = useState<DeviceSupport>('ready');
  const [permission, setPermission] = useState<string>('default');
  const [sound, setSound] = useState(true);
  const [testing, setTesting] = useState(false);
  const { canInstall, install } = useInstallPrompt();
  const [saving, setSaving] = useState<keyof UserPreferences | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    document.title = 'Configuración · TaskFlow';
    setTheme(readTheme());
    setSupport(deviceSupport());
    setPermission(browserAlerts.permission());
    setBrowser(browserAlerts.supported() && browserAlerts.enabled());
    setSound(soundPref.enabled());
    void registerServiceWorker();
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
      await disablePush();
      return;
    }
    // El permiso se pide directamente al tocar el interruptor (iPhone lo exige así)
    const result = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    setPermission(result);
    if (result !== 'granted') {
      notify(
        isIOS()
          ? 'Los avisos están bloqueados. Actívalos en Ajustes del iPhone > Notificaciones > TaskFlow.'
          : 'Los avisos están bloqueados. Actívalos en los permisos del sitio.',
        'error',
      );
      return;
    }
    browserAlerts.set(true);
    setBrowser(true);
    const push = await enablePush();
    notify(push ? 'Listo: te avisaremos aunque TaskFlow esté cerrada' : 'Avisos activados mientras TaskFlow esté abierta');
  }

  function toggleSound(value: boolean) {
    soundPref.set(value);
    setSound(value);
    if (value) playAlertSound('soon60');
  }

  async function testAlert() {
    setTesting(true);
    playAlertSound('soon10');
    try {
      if (await hasPush()) {
        await pushApi.test();
      } else {
        await showSystemNotification({
          title: '¡Quedan 10 minutos!',
          body: 'Así se verá el aviso de una tarea próxima a vencer.',
          tag: `test-${Date.now()}`,
          kind: 'soon10',
        });
      }
      notify('Aviso de prueba enviado', 'info');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setTesting(false);
    }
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
        </ul>
      </section>

      <section className="panel settings-block">
        <div className="settings-head">
          <h2>Este dispositivo</h2>
          <p className="muted">Avisos con sonido en la barra de notificaciones de tu celular o computador.</p>
        </div>

        {support === 'needs-install' && (
          <div className="install-guide" role="note">
            <strong>En iPhone, primero instala TaskFlow</strong>
            <p>Apple solo permite avisos a las apps que están en la pantalla de inicio. Hazlo una vez:</p>
            <ol>
              <li>
                Abre esta página en <b>Safari</b> y toca <b>Compartir</b> <span className="share-glyph" aria-hidden>⬆︎</span> (abajo en el centro).
              </li>
              <li>
                Elige <b>Añadir a pantalla de inicio</b> y toca <b>Añadir</b>.
              </li>
              <li>Abre TaskFlow desde su nuevo ícono, entra a Configuración y activa los avisos.</li>
            </ol>
            <small>Necesitas iOS 16.4 o más reciente. Después de activarlos, TaskFlow aparecerá en Ajustes &gt; Notificaciones.</small>
          </div>
        )}

        {support === 'unsupported' && (
          <p className="muted settings-note">Este navegador no admite avisos del sistema. Prueba con Chrome o Safari actualizados.</p>
        )}

        <ul className="settings-list">
          <li>
            <div>
              <strong>Avisos en el dispositivo</strong>
              <span className="muted">
                {permission === 'denied'
                  ? isIOS()
                    ? 'Están bloqueados. Actívalos en Ajustes del iPhone > Notificaciones > TaskFlow.'
                    : 'Están bloqueados. Actívalos en los permisos del sitio (el candado junto a la dirección).'
                  : 'Te avisa 1 hora y 10 minutos antes, aunque estés en otra app.'}
              </span>
            </div>
            <Switch checked={browser} onChange={toggleBrowser} label="Avisos en el dispositivo" disabled={support !== 'ready' || permission === 'denied'} />
          </li>
          <li>
            <div>
              <strong>Sonido</strong>
              <span className="muted">Un tono dentro de TaskFlow cuando llega un aviso. Los avisos del sistema usan el sonido de tu celular.</span>
            </div>
            <Switch checked={sound} onChange={toggleSound} label="Sonido de avisos" />
          </li>
        </ul>

        <div className="settings-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={testAlert} disabled={testing}>
            <Icon name="bell" size={15} /> Probar aviso
          </button>
          {canInstall && (
            <button type="button" className="btn btn-outline btn-sm" onClick={install}>
              <Icon name="download" size={15} /> Instalar TaskFlow
            </button>
          )}
        </div>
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
