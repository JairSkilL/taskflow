/**
 * Países disponibles en el selector de celular.
 * - dial: código de país sin "+".
 * - lengths: cuántos dígitos tiene un celular sin el código de país.
 * - mobilePrefix: dígito que WhatsApp exige entre el código y el número (Argentina usa +54 9).
 * - example: número de ejemplo; sus espacios definen cómo se agrupan los dígitos al mostrarlo.
 */
export interface Country {
  iso: string;
  name: string;
  dial: string;
  lengths: number[];
  example: string;
  mobilePrefix?: string;
}

export const COUNTRIES: Country[] = [
  { iso: 'PE', name: 'Perú', dial: '51', lengths: [9], example: '987 654 321' },
  { iso: 'AR', name: 'Argentina', dial: '54', lengths: [10], example: '11 2345 6789', mobilePrefix: '9' },
  { iso: 'BO', name: 'Bolivia', dial: '591', lengths: [8], example: '7123 4567' },
  { iso: 'BR', name: 'Brasil', dial: '55', lengths: [10, 11], example: '11 91234 5678' },
  { iso: 'CL', name: 'Chile', dial: '56', lengths: [9], example: '9 1234 5678' },
  { iso: 'CO', name: 'Colombia', dial: '57', lengths: [10], example: '301 234 5678' },
  { iso: 'EC', name: 'Ecuador', dial: '593', lengths: [9], example: '99 123 4567' },
  { iso: 'ES', name: 'España', dial: '34', lengths: [9], example: '612 345 678' },
  { iso: 'US', name: 'Estados Unidos', dial: '1', lengths: [10], example: '201 555 0123' },
  { iso: 'MX', name: 'México', dial: '52', lengths: [10], example: '55 1234 5678' },
  { iso: 'PY', name: 'Paraguay', dial: '595', lengths: [9], example: '981 123 456' },
  { iso: 'UY', name: 'Uruguay', dial: '598', lengths: [8], example: '94 123 456' },
  { iso: 'VE', name: 'Venezuela', dial: '58', lengths: [10], example: '412 123 4567' },
];

export const DEFAULT_COUNTRY = 'PE';
const COUNTRY_KEY = 'taskflow_country';

export const getCountry = (iso: string): Country => COUNTRIES.find((c) => c.iso === iso) ?? COUNTRIES[0];

/** País recordado en este navegador (el último que se usó) */
export function savedCountry(): string {
  try {
    const iso = localStorage.getItem(COUNTRY_KEY);
    if (iso && COUNTRIES.some((c) => c.iso === iso)) return iso;
  } catch {
    /* sin almacenamiento */
  }
  return DEFAULT_COUNTRY;
}

export function rememberCountry(iso: string): void {
  try {
    localStorage.setItem(COUNTRY_KEY, iso);
  } catch {
    /* sin almacenamiento */
  }
}

/**
 * Une el país elegido y el número escrito en formato internacional: "+56912345678".
 * Acepta el número con espacios, con el 0 inicial de larga distancia o con el código
 * de país ya escrito. Si el número empieza con "+", se respeta tal cual (otro país).
 * Devuelve null si la cantidad de dígitos no corresponde al país.
 */
export function buildPhone(iso: string, input: string): string | null {
  const raw = input.trim();
  let digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  if (raw.startsWith('+')) return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;

  const c = getCountry(iso);
  const full = c.dial + (c.mobilePrefix ?? '');
  // Escribieron el código de país (con o sin el prefijo móvil)
  if (digits.startsWith(full) && c.lengths.includes(digits.length - full.length)) digits = digits.slice(full.length);
  else if (digits.startsWith(c.dial) && c.lengths.includes(digits.length - c.dial.length)) digits = digits.slice(c.dial.length);
  // 0 de larga distancia (Ecuador, Argentina...) o el 9 móvil de Argentina
  digits = digits.replace(/^0+/, '');
  if (c.mobilePrefix && digits.length === c.lengths[0] + 1 && digits.startsWith(c.mobilePrefix)) digits = digits.slice(1);

  return c.lengths.includes(digits.length) ? `+${full}${digits}` : null;
}

/** Separa "+56912345678" en país y número local (para editar el perfil) */
export function splitPhone(phone: string | null | undefined): { country: string; national: string } {
  if (!phone) return { country: DEFAULT_COUNTRY, national: '' };
  const digits = phone.replace(/\D/g, '');
  const match = [...COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => {
      const full = c.dial + (c.mobilePrefix ?? '');
      return digits.startsWith(full) && c.lengths.includes(digits.length - full.length);
    });
  if (!match) return { country: DEFAULT_COUNTRY, national: phone };
  const full = match.dial + (match.mobilePrefix ?? '');
  return { country: match.iso, national: groupDigits(digits.slice(full.length), match) };
}

/** Agrupa los dígitos como el número de ejemplo del país: "912345678" -> "9 1234 5678" */
function groupDigits(digits: string, c: Country): string {
  const pattern = c.example.split(' ').map((g) => g.length);
  if (pattern.reduce((a, b) => a + b, 0) !== digits.length) {
    return digits.replace(/(\d{3})(?=\d{4,})/g, '$1 ');
  }
  let i = 0;
  return pattern.map((len) => digits.slice(i, (i += len))).join(' ');
}

/** "+51987654321" -> "+51 987 654 321" */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const { country, national } = splitPhone(phone);
  const c = getCountry(country);
  if (national === phone) return phone;
  return `+${c.dial}${c.mobilePrefix ? ` ${c.mobilePrefix}` : ''} ${national}`;
}

/** Compatibilidad: número suelto de Perú o con "+" -> formato internacional */
export function normalizePhone(input: string): string | null {
  return buildPhone(DEFAULT_COUNTRY, input);
}

/** Número de WhatsApp de soporte (solo dígitos, con código de país). Se configura en .env.local */
export const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');

/** Enlace wa.me con mensaje prellenado. Sin número abre WhatsApp para elegir el contacto. */
export function whatsappLink(text: string, to: string = SUPPORT_WHATSAPP): string {
  const target = to.replace(/\D/g, '');
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

/** Mensaje para pedir ayuda. Recibe el número ya en formato internacional. */
export function supportMessage(phone?: string | null): string {
  return phone
    ? `Hola, olvidé mi contraseña de TaskFlow. Mi número registrado es ${formatPhone(phone)}. ¿Me ayudan a recuperarla?`
    : 'Hola, olvidé mi contraseña de TaskFlow. ¿Me ayudan a recuperarla?';
}
