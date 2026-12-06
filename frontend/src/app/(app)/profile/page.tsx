'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import Modal from '@/components/Modal';
import PasswordInput from '@/components/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TasksContext';
import { useToast } from '@/context/ToastContext';
import { ApiError, authApi, getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/dates';
import { imageToAvatar } from '@/lib/files';
import type { AvatarColor } from '@/lib/types';
import { passwordChecks, validateName, validateNewPassword, validateOptionalEmail, validatePhone, type Errors } from '@/lib/validation';
import { buildPhone, splitPhone } from '@/lib/phone';
import PhoneField from '@/components/PhoneField';

export default function ProfilePage() {
  useEffect(() => {
    document.title = 'Perfil · TaskFlow';
  }, []);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Perfil</h1>
          <p className="page-sub">Administra tus datos y la seguridad de tu cuenta.</p>
        </div>
      </header>
      <div className="profile-grid">
        <ProfileForm />
        <div className="profile-side">
          <PasswordForm />
          <DangerZone />
        </div>
      </div>
    </div>
  );
}

function ProfileForm() {
  const { user, updateUser } = useAuth();
  const { tasks } = useTasks();
  const { notify } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const initialPhone = splitPhone(user?.phone);
  const [country, setCountry] = useState(initialPhone.country);
  const [phone, setPhone] = useState(initialPhone.national);
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<Errors<'name' | 'phone' | 'email'>>({});
  const [saving, setSaving] = useState(false);

  const phoneChanged = (buildPhone(country, phone) ?? phone.trim()) !== (user?.phone ?? '');
  const emailChanged = email.trim().toLowerCase() !== (user?.email ?? '');
  const changed = name.trim() !== user?.name || phoneChanged || emailChanged;
  const done = tasks.filter((t) => t.status === 'completada').length;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<'name' | 'phone' | 'email'> = {};
    const nameError = validateName(name);
    const phoneError = validatePhone(phone, country);
    const emailError = validateOptionalEmail(email);
    if (nameError) found.name = nameError;
    if (phoneError) found.phone = phoneError;
    if (emailError) found.email = emailError;
    setErrors(found);
    if (Object.keys(found).length || !changed) return;

    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        ...(phoneChanged ? { phone: buildPhone(country, phone) ?? phone.trim() } : {}),
        ...(emailChanged ? { email: email.trim() || null } : {}),
      });
      updateUser(res.data.user);
      setName(res.data.user.name);
      const saved = splitPhone(res.data.user.phone);
      setCountry(saved.country);
      setPhone(saved.national);
      setEmail(res.data.user.email ?? '');
      notify(res.message ?? 'Perfil actualizado');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409)
        setErrors(err.message.includes('celular') ? { phone: err.message } : { email: err.message });
      else notify(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Información general</h2>
      </div>

      <PhotoSection />

      <dl className="profile-facts">
        <div>
          <dt>Tareas creadas</dt>
          <dd>{tasks.length}</dd>
        </div>
        <div>
          <dt>Completadas</dt>
          <dd>{done}</dd>
        </div>
        <div>
          <dt>Pendientes</dt>
          <dd>{tasks.length - done}</dd>
        </div>
      </dl>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="profile-name">Nombre completo</label>
          <input
            id="profile-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>
        <div className="field">
          <label htmlFor="profile-phone">Número de celular</label>
          <PhoneField
            id="profile-phone"
            country={country}
            onCountryChange={setCountry}
            value={phone}
            onChange={setPhone}
            invalid={Boolean(errors.phone)}
          />
          {errors.phone && <span className="field-error">{errors.phone}</span>}
          <span className="field-hint">Con este número inicias sesión y recuperas tu cuenta por WhatsApp.</span>
        </div>
        <div className="field">
          <label htmlFor="profile-email">
            Correo electrónico <span className="optional">opcional</span>
          </label>
          <input
            id="profile-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
          <span className="field-hint">Si lo agregas, también puedes entrar y recuperar tu contraseña con él.</span>
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!changed || saving}
            onClick={() => {
              setName(user?.name ?? '');
              setCountry(initialPhone.country);
              setPhone(initialPhone.national);
              setEmail(user?.email ?? '');
              setErrors({});
            }}
          >
            Descartar
          </button>
          <button type="submit" className="btn btn-primary" disabled={!changed || saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </section>
  );
}

const AVATAR_COLORS: { value: AvatarColor; label: string }[] = [
  { value: 'tinta', label: 'Tinta' },
  { value: 'azul', label: 'Azul' },
  { value: 'verde', label: 'Verde' },
  { value: 'naranja', label: 'Naranja' },
  { value: 'rosa', label: 'Rosa' },
  { value: 'violeta', label: 'Violeta' },
];

/** Foto de perfil: subir una imagen, quitarla o quedarse con la inicial en un color */
function PhotoSection() {
  const { user, updateUser } = useAuth();
  const { notify } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function save(data: { avatar?: string | null; avatarColor?: AvatarColor }, message?: string) {
    setBusy(true);
    try {
      const res = await authApi.updateProfile(data);
      updateUser(res.data.user);
      notify(message ?? res.message ?? 'Perfil actualizado');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      notify('Elige una imagen de menos de 8 MB', 'error');
      return;
    }
    try {
      const dataUrl = await imageToAvatar(file, 256);
      await save({ avatar: dataUrl }, 'Foto actualizada');
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  }

  if (!user) return null;

  return (
    <div className="photo-section">
      <div className="photo-wrap">
        <Avatar user={user} size={84} />
        <button
          type="button"
          className="photo-edit"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label="Cambiar foto de perfil"
          title="Cambiar foto"
        >
          <Icon name="camera" size={15} />
        </button>
      </div>

      <div className="photo-body">
        <strong>{user.name}</strong>
        <p className="muted">Miembro desde el {formatDateTime(user.createdAt)}</p>
        <div className="photo-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            <Icon name="upload" size={15} /> {user.avatar ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {user.avatar && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => save({ avatar: null }, 'Ahora se muestra tu inicial')} disabled={busy}>
              Usar mi inicial
            </button>
          )}
        </div>

        {!user.avatar && (
          <div className="color-picker" role="radiogroup" aria-label="Color de fondo de tu inicial">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={user.avatarColor === c.value}
                aria-label={c.label}
                title={c.label}
                className={`swatch avatar-${c.value} ${user.avatarColor === c.value ? 'is-active' : ''}`}
                onClick={() => user.avatarColor !== c.value && save({ avatarColor: c.value }, 'Color actualizado')}
                disabled={busy}
              >
                {user.avatarColor === c.value && <Icon name="check" size={13} />}
              </button>
            ))}
          </div>
        )}
        <span className="field-hint">JPG, PNG o WebP. La recortamos en cuadrado automáticamente.</span>
      </div>

      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function PasswordForm() {
  const { notify } = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Errors<'current' | 'next' | 'confirm'>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<'current' | 'next' | 'confirm'> = {};
    if (!form.current) found.current = 'Ingresa tu contraseña actual';
    const nextError = validateNewPassword(form.next);
    if (nextError) found.next = nextError;
    else if (form.next === form.current) found.next = 'La nueva contraseña debe ser distinta de la actual';
    if (form.confirm !== form.next) found.confirm = 'Las contraseñas no coinciden';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const res = await authApi.changePassword(form.current, form.next);
      notify(res.message ?? 'Contraseña actualizada');
      setForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors({ current: err.message });
      else notify(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Cambiar contraseña</h2>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <PasswordInput
          id="pw-current"
          label="Contraseña actual"
          value={form.current}
          onChange={set('current')}
          autoComplete="current-password"
          error={errors.current}
        />
        <PasswordInput
          id="pw-new"
          label="Nueva contraseña"
          value={form.next}
          onChange={set('next')}
          autoComplete="new-password"
          error={errors.next}
        >
          <ul className="pw-checks">
            {passwordChecks(form.next).map((c) => (
              <li key={c.label} className={c.ok ? 'ok' : ''}>
                <Icon name={c.ok ? 'check' : 'close'} size={12} /> {c.label}
              </li>
            ))}
          </ul>
        </PasswordInput>
        <PasswordInput
          id="pw-confirm"
          label="Repite la nueva contraseña"
          value={form.confirm}
          onChange={set('confirm')}
          autoComplete="new-password"
          error={errors.confirm}
        />
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving ? 'Actualizando…' : 'Actualizar contraseña'}
        </button>
      </form>
    </section>
  );
}

function DangerZone() {
  const { clearSession } = useAuth();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleDelete(e: FormEvent) {
    e.preventDefault();
    if (!password) {
      setError('Ingresa tu contraseña para confirmar');
      return;
    }
    setBusy(true);
    try {
      const res = await authApi.deleteAccount(password);
      notify(res.message ?? 'Cuenta eliminada', 'info');
      clearSession();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section className="panel panel-danger">
      <div className="panel-head">
        <h2>Eliminar cuenta</h2>
      </div>
      <p className="muted">Se borrarán tu cuenta y todas tus tareas de forma permanente.</p>
      <button className="btn btn-quiet-danger" onClick={() => setOpen(true)}>
        <Icon name="trash" size={16} /> Eliminar mi cuenta
      </button>

      {open && (
        <Modal
          title="¿Eliminar tu cuenta?"
          onClose={() => {
            setOpen(false);
            setPassword('');
            setError('');
          }}
        >
          <form onSubmit={handleDelete} noValidate>
            <p className="confirm-text">
              Esta acción no se puede deshacer. Escribe tu contraseña para confirmar.
            </p>
            <PasswordInput
              id="delete-pw"
              label="Contraseña"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              error={error}
            />
            <button type="submit" className="btn btn-danger btn-block" disabled={busy}>
              {busy ? 'Eliminando…' : 'Eliminar cuenta definitivamente'}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
