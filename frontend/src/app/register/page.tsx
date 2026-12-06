'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/Icon';
import PasswordInput from '@/components/PasswordInput';
import PasswordStrength from '@/components/PasswordStrength';
import PhoneField from '@/components/PhoneField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError, getErrorMessage } from '@/lib/api';
import { buildPhone, savedCountry } from '@/lib/phone';
import { validateRegister, type Errors } from '@/lib/validation';

type Field = 'name' | 'phone' | 'email' | 'password' | 'confirm';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const { notify } = useToast();
  const router = useRouter();

  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirm: '' });
  const [country, setCountry] = useState('PE');
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Crear cuenta · TaskFlow';
    setCountry(savedCountry());
  }, []);

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  const set = (field: Field) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    const found = validateRegister({ ...form, country });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const message = await register({
        name: form.name,
        phone: buildPhone(country, form.phone) ?? form.phone,
        email: form.email,
        password: form.password,
      });
      notify(message ?? 'Cuenta creada');
      router.replace('/dashboard');
    } catch (error) {
      // Muestra los errores de validación del backend junto a cada campo
      if (error instanceof ApiError && error.errors?.length) {
        const fieldErrors: Errors<Field> = {};
        error.errors.forEach((err) => {
          if (['name', 'phone', 'email', 'password'].includes(err.field)) fieldErrors[err.field as Field] = err.message;
        });
        setErrors(fieldErrors);
      }
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout tagline="Convierte tus pendientes en un plan claro, con prioridades, recordatorios y tu progreso a la vista.">
      <h1>Crea tu cuenta</h1>
      <p className="auth-sub">Solo necesitas tu nombre, tu número de celular y una contraseña.</p>

      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="name">Nombre</label>
          <input
            id="name"
            autoComplete="name"
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            placeholder="Tu nombre"
            maxLength={50}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="phone">País y número de celular</label>
          <PhoneField
            id="phone"
            country={country}
            onCountryChange={setCountry}
            value={form.phone}
            onChange={set('phone')}
            invalid={Boolean(errors.phone)}
          />
          {errors.phone ? (
            <span className="field-error">{errors.phone}</span>
          ) : (
            <span className="field-hint">Con este número inicias sesión y recuperas tu cuenta por WhatsApp.</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="email">
            Correo electrónico <span className="optional">opcional</span>
          </label>
          <div className="input-icon">
            <Icon name="mail" size={16} />
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set('email')(e.target.value)}
              placeholder="tu@correo.com"
              aria-invalid={Boolean(errors.email)}
            />
          </div>
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <PasswordInput
          id="password"
          label="Contraseña"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          error={errors.password}
        >
          <PasswordStrength password={form.password} />
        </PasswordInput>

        <PasswordInput
          id="confirm"
          label="Confirma tu contraseña"
          value={form.confirm}
          onChange={set('confirm')}
          autoComplete="new-password"
          placeholder="Repite la contraseña"
          error={errors.confirm}
        />

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="auth-switch">
        ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
      </p>
    </AuthLayout>
  );
}
