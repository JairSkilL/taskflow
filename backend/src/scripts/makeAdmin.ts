/**
 * Convierte una cuenta existente en administrador.
 * Uso:  npm run make-admin -- 987654321      (celular o correo)
 *
 * Se hace por consola a propósito: así nadie puede darse permisos de admin desde la web.
 */
import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../models/User';
import { looksLikeEmail, normalizePhone } from '../utils/phone';

async function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('Indica el celular o correo de la cuenta. Ejemplo: npm run make-admin -- 987654321');
    process.exit(1);
  }

  const filter: { email?: string; phone?: string } = {};
  if (looksLikeEmail(input)) filter.email = input.trim().toLowerCase();
  else filter.phone = normalizePhone(input) ?? undefined;
  if (!filter.email && !filter.phone) {
    console.error('Ese número no parece válido.');
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);
  const user = await User.findOneAndUpdate(filter, { role: 'admin', isActive: true }, { new: true });
  if (!user) {
    console.error('No se encontró ninguna cuenta con ese dato. Regístrala primero desde la web.');
  } else {
    console.info(`✅ ${user.name} (${user.phone ?? user.email}) ahora es administrador.`);
  }
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
