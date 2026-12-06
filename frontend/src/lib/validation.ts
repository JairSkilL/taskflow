// Validaciones del lado del cliente (el backend vuelve a validar todo con Zod)

import { DEFAULT_COUNTRY, buildPhone, getCountry } from './phone';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Errors<T extends string> = Partial<Record<T, string>>;

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'El correo es obligatorio';
  if (!EMAIL_RE.test(email.trim())) return 'Ingresa un correo electrónico válido';
}

/** Correo opcional: vacío es válido */
export function validateOptionalEmail(email: string): string | undefined {
  if (!email.trim()) return undefined;
  return validateEmail(email);
}

export function validatePhone(phone: string, country: string = DEFAULT_COUNTRY): string | undefined {
  if (!phone.trim()) return 'El número de celular es obligatorio';
  if (!buildPhone(country, phone)) {
    const c = getCountry(country);
    const lengths = c.lengths.join(' u ');
    return `Ingresa un celular válido de ${c.name} (${lengths} dígitos, por ejemplo ${c.example})`;
  }
}

/** Campo "celular o correo" del login: si tiene letras o "@" se valida como correo */
export function validateIdentifier(value: string, country: string = DEFAULT_COUNTRY): string | undefined {
  const v = value.trim();
  if (!v) return 'Ingresa tu número de celular o tu correo';
  if (/[@a-z]/i.test(v)) return EMAIL_RE.test(v) ? undefined : 'Ingresa un correo electrónico válido';
  return validatePhone(v, country);
}

export function validateName(name: string): string | undefined {
  const n = name.trim();
  if (n.length < 2) return 'El nombre debe tener al menos 2 caracteres';
  if (n.length > 50) return 'El nombre no puede superar los 50 caracteres';
}

export function validateNewPassword(password: string): string | undefined {
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (password.length > 72) return 'La contraseña no puede superar los 72 caracteres';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir letras y números';
}

export function passwordChecks(password: string) {
  return [
    { ok: password.length >= 8, label: '8 caracteres o más' },
    { ok: /[A-Za-z]/.test(password), label: 'Una letra' },
    { ok: /\d/.test(password), label: 'Un número' },
  ];
}

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

/**
 * Puntúa la contraseña de 0 (vacía) a 4 (fuerte) según largo y variedad de caracteres,
 * y penaliza patrones fáciles de adivinar.
 */
export function passwordStrength(password: string): { level: StrengthLevel; label: string; tip: string } {
  if (!password) return { level: 0, label: '', tip: '' };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const common = /^(?:12345|password|contrase|qwerty|abc123|taskflow|admin)/i.test(password);
  const repeated = /(.)\1{2,}/.test(password);
  if (common || repeated) score -= 2;
  if (password.length < 8) score = Math.min(score, 1);

  const level = Math.max(1, Math.min(4, score)) as StrengthLevel;
  const labels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];

  let tip = '';
  if (common) tip = 'Evita palabras o secuencias muy comunes.';
  else if (repeated) tip = 'Evita repetir el mismo carácter varias veces.';
  else if (password.length < 12) tip = 'Usa 12 caracteres o más para hacerla más segura.';
  else if (!/[^A-Za-z0-9]/.test(password)) tip = 'Agrega un símbolo, por ejemplo ! # o @.';
  else if (!(/[a-z]/.test(password) && /[A-Z]/.test(password))) tip = 'Combina mayúsculas y minúsculas.';
  else tip = 'Excelente, es una contraseña difícil de adivinar.';

  return { level, label: labels[level], tip };
}

const clean = <T extends string>(errors: Errors<T>): Errors<T> =>
  Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as Errors<T>;

export function validateLogin(identifier: string, password: string, country: string = DEFAULT_COUNTRY) {
  return clean<'identifier' | 'password'>({
    identifier: validateIdentifier(identifier, country),
    password: password ? undefined : 'La contraseña es obligatoria',
  });
}

export function validateRegister(data: {
  name: string;
  country: string;
  phone: string;
  email: string;
  password: string;
  confirm: string;
}) {
  return clean<'name' | 'phone' | 'email' | 'password' | 'confirm'>({
    name: validateName(data.name),
    phone: validatePhone(data.phone, data.country),
    email: validateOptionalEmail(data.email),
    password: validateNewPassword(data.password),
    confirm: data.confirm !== data.password ? 'Las contraseñas no coinciden' : undefined,
  });
}

export function validateTask(title: string, description: string) {
  return clean<'title' | 'description'>({
    title: !title.trim() ? 'Escribe un nombre para la tarea' : title.trim().length > 100 ? 'Máximo 100 caracteres' : undefined,
    description: description.trim().length > 500 ? 'Máximo 500 caracteres' : undefined,
  });
} 
export function formatDate(value?: string | Date | null): string {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
