'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import AuthLayout from '@/components/AuthLayout';
import PasswordInput from '@/components/PasswordInput';
import PasswordStrength from '@/components/PasswordStrength';
import { useToast } from '@/context/ToastContext';
import { ApiError, authApi, getErrorMessage } from '@/lib/api';
import { validateNewPassword } from '@/lib/validation';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState('');
  const [expired, setExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Nueva contraseña · TaskFlow';
    const value = new URLSearchParams(window.location.search).get('token') ?? '';
    setToken(value);
    if (!/^[a-f0-9]{64}$/.test(value)) setExpired(true);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const found = {
      password: validateNewPassword(password),
      confirm: confirm !== password ? 'Las contraseñas no coinciden' : undefined,
    };
    setErrors(found);
    if (found.password || found.confirm || !token) return;

    setSubmitting(true);
    try {
      const res = await authApi.resetPassword(token, password);
      notify(res.message ?? 'Contraseña actualizada');
      router.replace('/login?reset=1');
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && !err.errors?.length) setExpired(true);
      else setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  if (token === null) return null;

  if (expired) {
    return (
      <AuthLayout>
        <h1>El enlace ya no es válido</h1>
        <p className="auth-sub">
          Puede que haya vencido (dura 30 minutos) o que ya lo hayas usado. Pide uno nuevo para continuar.
        </p>
        <Link href="/forgot-password" className="btn btn-primary btn-block">
          Pedir un enlace nuevo
        </Link>
        <p className="auth-switch">
          <Link href="/login">Volver a iniciar sesión</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1>Crea una nueva contraseña</h1>
      <p className="auth-sub">Al guardarla se cerrarán las sesiones abiertas en otros dispositivos.</p>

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
          {submitting ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </AuthLayout>
  );
}
