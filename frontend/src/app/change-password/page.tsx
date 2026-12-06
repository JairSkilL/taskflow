'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/Icon';
import PasswordInput from '@/components/PasswordInput';
import PasswordStrength from '@/components/PasswordStrength';
import Spinner from '@/components/Spinner';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError, authApi, getErrorMessage } from '@/lib/api';
import { validateNewPassword } from '@/lib/validation';

/**
 * Pantalla obligatoria cuando el usuario entra con una clave temporal.
 * Mientras mustChangePassword sea true no puede ir al dashboard ni a sus tareas
 * (el backend también bloquea esas rutas).
 */
export default function ChangePasswordPage() {
  const { user, loading, updateUser, logout } = useAuth();
  const { notify } = useToast();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Crea tu nueva contraseña · TaskFlow';
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login?auth=1');
    else if (!user.mustChangePassword) router.replace('/dashboard');
  }, [user, loading, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const found = {
      password: validateNewPassword(password),
      confirm: confirm !== password ? 'Las contraseñas no coinciden' : undefined,
    };
    setErrors(found);
    if (found.password || found.confirm) return;

    setSubmitting(true);
    try {
      const res = await authApi.changeTempPassword(password);
      updateUser(res.data.user);
      notify(res.message ?? 'Contraseña creada');
      router.replace('/dashboard');
    } catch (err) {
      if (err instanceof ApiError && err.errors?.length) setErrors({ password: err.errors[0].message });
      else setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  if (loading || !user || !user.mustChangePassword) {
    return (
      <main className="center-screen">
        <Spinner label="Verificando sesión…" />
      </main>
    );
  }

  return (
    <AuthLayout tagline="Tu cuenta y tus tareas siguen intactas. Solo falta un paso para volver a entrar.">
      <span className="auth-badge auth-badge-warn" aria-hidden>
        <Icon name="key" size={20} />
      </span>
      <h1>Crea tu nueva contraseña</h1>
      <p className="auth-sub">
        Hola {user.name.split(' ')[0]}, entraste con una clave temporal. Por seguridad, reemplázala por una contraseña que
        solo tú conozcas.
      </p>

      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <PasswordInput
          id="password"
          label="Nueva contraseña"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          error={errors.password}
        >
          <PasswordStrength password={password} />
        </PasswordInput>

        <PasswordInput
          id="confirm"
          label="Confirma la contraseña"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          placeholder="Repite la contraseña"
          error={errors.confirm}
        />

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar y continuar'}
        </button>
      </form>

      <p className="auth-switch">
        ¿No eres tú?{' '}
        <button type="button" className="link-btn" onClick={logout}>
          Cerrar sesión
        </button>
      </p>
    </AuthLayout>
  );
}
