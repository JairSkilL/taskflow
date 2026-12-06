'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/Icon';
import PasswordInput from '@/components/PasswordInput';
import PhoneField, { looksLikeEmail } from '@/components/PhoneField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getErrorMessage } from '@/lib/api';
import { buildPhone, savedCountry, supportMessage, whatsappLink } from '@/lib/phone';
import { validateLogin, type Errors } from '@/lib/validation';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const { notify } = useToast();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [country, setCountry] = useState('PE');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors<'identifier' | 'password'>>({});
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Si ya hay sesión, no tiene sentido mostrar el login
  useEffect(() => {
    if (!loading && user) router.replace(user.mustChangePassword ? '/change-password' : '/dashboard');
  }, [user, loading, router]);

  useEffect(() => {
    document.title = 'Iniciar sesión · TaskFlow';
    setCountry(savedCountry());
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset')) setNotice('Tu contraseña se actualizó. Inicia sesión con la nueva.');
    else if (params.get('expired')) setNotice('Tu sesión expiró. Vuelve a iniciar sesión.');
    else if (params.get('auth')) setNotice('Inicia sesión para ver esa página.');
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const found = validateLogin(identifier, password, country);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const logged = await login(loginId, password, remember);
      if (logged.mustChangePassword) {
        notify('Entraste con una clave temporal. Crea tu nueva contraseña.', 'info');
        router.replace('/change-password');
      } else {
        notify(`Hola de nuevo, ${logged.name.split(' ')[0]}`);
        router.replace('/dashboard');
      }
    } catch (error) {
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  const isEmail = looksLikeEmail(identifier);
  const typedPhone = !isEmail ? buildPhone(country, identifier) : null;
  // Lo que se envía al backend: el correo tal cual o el celular con su código de país
  const loginId = isEmail ? identifier.trim() : (typedPhone ?? identifier.trim());

  return (
    <AuthLayout tagline="Organiza tus tareas, cumple tus fechas límite y mira tu avance en un solo lugar.">
      <h1>Inicia sesión</h1>
      <p className="auth-sub">Ingresa con tu número de celular o tu correo.</p>

      {notice && <div className="alert alert-info">{notice}</div>}
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="identifier">Celular o correo</label>
          <PhoneField
            id="identifier"
            allowEmail
            country={country}
            onCountryChange={setCountry}
            value={identifier}
            onChange={setIdentifier}
            autoComplete="username"
            placeholder="Celular o correo"
            invalid={Boolean(errors.identifier)}
          />
          {errors.identifier && <span className="field-error">{errors.identifier}</span>}
        </div>

        <PasswordInput
          id="password"
          label="Contraseña"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Tu contraseña"
          error={errors.password}
        />

        <div className="auth-options">
          <label className="checkbox">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span className="checkbox-box" aria-hidden>
              <Icon name="check" size={12} />
            </span>
            Recordarme
          </label>
          <Link
            href={identifier.trim() ? `/forgot-password?id=${encodeURIComponent(loginId)}` : '/forgot-password'}
            className="auth-link"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>

      <a className="help-link" href={whatsappLink(supportMessage(typedPhone))} target="_blank" rel="noopener noreferrer">
        <Icon name="chat" size={16} />
        <span>
          ¿Olvidaste tu contraseña? <strong>Pedir ayuda</strong>
        </span>
      </a>

      <p className="auth-switch">
        ¿Aún no tienes cuenta? <Link href="/register">Crea una cuenta nueva aquí.</Link>
      </p>
    </AuthLayout>
  );
}
