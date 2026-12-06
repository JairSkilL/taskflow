'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/Icon';
import PhoneField from '@/components/PhoneField';
import { authApi, getErrorMessage } from '@/lib/api';
import { SUPPORT_WHATSAPP, buildPhone, formatPhone, savedCountry, splitPhone, supportMessage, whatsappLink } from '@/lib/phone';
import { validateEmail, validatePhone } from '@/lib/validation';

type Method = 'whatsapp' | 'email';

export default function ForgotPasswordPage() {
  const [method, setMethod] = useState<Method>('whatsapp');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('PE');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Recuperar contraseña · TaskFlow';
    // Lo que escribió en el login (celular o correo) llega como ?id=
    const fromLogin = new URLSearchParams(window.location.search).get('id') ?? '';
    if (fromLogin.includes('@')) {
      setEmail(fromLogin);
      setMethod('email');
    } else if (fromLogin.startsWith('+')) {
      const parts = splitPhone(fromLogin);
      setCountry(parts.country);
      setPhone(parts.national);
    } else {
      setCountry(savedCountry());
      if (fromLogin) setPhone(fromLogin);
    }
  }, []);

  function choose(next: Method) {
    setMethod(next);
    setError('');
    setServerError('');
  }

  function openWhatsapp() {
    const problem = validatePhone(phone, country);
    setError(problem ?? '');
    if (problem) return;
    window.open(whatsappLink(supportMessage(buildPhone(country, phone))), '_blank', 'noopener,noreferrer');
  }

  async function sendEmail(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const problem = validateEmail(email);
    setError(problem ?? '');
    if (problem) return;

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setDevLink(res.data?.devResetUrl ?? '');
      setSent(true);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout>
        <span className="auth-badge" aria-hidden>
          <Icon name="checkCircle" size={22} />
        </span>
        <h1>Revisa tu correo</h1>
        <p className="auth-sub">
          Si <strong>{email.trim()}</strong> está registrado, te enviamos un enlace para crear una nueva contraseña. Vence en
          30 minutos.
        </p>

        {devLink && (
          <div className="alert alert-info dev-link">
            <span>
              <strong>Modo desarrollo:</strong> no hay correo configurado, así que puedes abrir el enlace aquí.
            </span>
            <a href={devLink}>Crear nueva contraseña</a>
          </div>
        )}

        <p className="auth-hint">
          ¿No llegó? Revisa la carpeta de spam o{' '}
          <button type="button" className="link-btn" onClick={() => { setSent(false); choose('whatsapp'); }}>
            pide ayuda por WhatsApp
          </button>
          .
        </p>
        <p className="auth-switch">
          <Link href="/login">Volver a iniciar sesión</Link>
        </p>
      </AuthLayout>
    );
  }

  const normalized = buildPhone(country, phone);

  return (
    <AuthLayout>
      <h1>Recupera tu contraseña</h1>
      <p className="auth-sub">Elige cómo quieres recuperar el acceso a tu cuenta.</p>

      <div className="method-picker" role="radiogroup" aria-label="Forma de recuperación">
        <button
          type="button"
          role="radio"
          aria-checked={method === 'whatsapp'}
          className={`method ${method === 'whatsapp' ? 'is-active' : ''}`}
          onClick={() => choose('whatsapp')}
        >
          <Icon name="chat" size={18} />
          <span>
            <strong>Por WhatsApp</strong>
            <small>Con tu número registrado</small>
          </span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={method === 'email'}
          className={`method ${method === 'email' ? 'is-active' : ''}`}
          onClick={() => choose('email')}
        >
          <Icon name="mail" size={18} />
          <span>
            <strong>Por correo</strong>
            <small>Si agregaste uno a tu cuenta</small>
          </span>
        </button>
      </div>

      {serverError && <div className="alert alert-error">{serverError}</div>}

      {method === 'whatsapp' ? (
        <div className="recovery">
          <div className="field">
            <label htmlFor="phone">Tu número registrado</label>
            <PhoneField
              id="phone"
              country={country}
              onCountryChange={setCountry}
              value={phone}
              onChange={setPhone}
              invalid={Boolean(error)}
            />
            {error && <span className="field-error">{error}</span>}
          </div>

          <ol className="recovery-steps">
            <li>Envía el mensaje desde el WhatsApp de {normalized ? formatPhone(normalized) : 'ese número'}.</li>
            <li>El administrador confirma que el número es tuyo y te responde con una clave temporal.</li>
            <li>Entra con esa clave y crea tu nueva contraseña.</li>
          </ol>

          <button type="button" className="btn btn-whatsapp btn-block" onClick={openWhatsapp}>
            <Icon name="chat" size={17} /> Recuperar vía WhatsApp
          </button>
          {!SUPPORT_WHATSAPP && (
            <p className="field-hint">
              Falta configurar el número de soporte (NEXT_PUBLIC_SUPPORT_WHATSAPP). WhatsApp se abrirá para que elijas el
              contacto.
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={sendEmail} noValidate className="recovery">
          <div className="field">
            <label htmlFor="email">Correo de tu cuenta</label>
            <div className="input-icon">
              <Icon name="mail" size={16} />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                aria-invalid={Boolean(error)}
                autoFocus
              />
            </div>
            {error && <span className="field-error">{error}</span>}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}

      <p className="auth-switch">
        ¿La recordaste? <Link href="/login">Inicia sesión</Link>
      </p>
    </AuthLayout>
  );
}
