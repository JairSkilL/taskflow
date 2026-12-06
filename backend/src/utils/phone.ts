/**
 * Normaliza un teléfono al formato internacional "+<código><número>".
 * - 9 dígitos que empiezan con 9 (celular de Perú)  -> +51 987654321
 * - 51 + 9 dígitos                                  -> +51987654321
 * - Cualquier número con "+" y 8 a 15 dígitos       -> se respeta (cualquier país)
 * Devuelve null si no parece un teléfono válido.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  const digits = raw.replace(/\D/g, '');
  // Con "+" el número ya trae su código de país (lo arma el selector de país del frontend)
  if (raw.startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  if (/^9\d{8}$/.test(digits)) return `+51${digits}`;
  if (/^519\d{8}$/.test(digits)) return `+${digits}`;
  return null;
}

/** true si el texto parece un correo (para el campo "correo o teléfono" del login) */
export const looksLikeEmail = (value: string) => value.includes('@');
