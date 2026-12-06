import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { isValidObjectId } from 'mongoose';
import { getUserId } from '../middlewares/auth';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { toAdminUser } from '../utils/serializers';
import type { UserStatusInput } from '../validators/admin.validator';

const SALT_ROUNDS = 10;
const MAX_RESULTS = 100;

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Clave temporal legible de 10 caracteres (sin letras confusas como O/0 o l/1),
 * con al menos una mayúscula, una minúscula y un número.
 */
function generateTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = upper + lower + digits;
  const pick = (set: string) => set[crypto.randomInt(set.length)];

  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 10) chars.push(pick(all));
  // Mezcla (Fisher-Yates) para que la posición de cada tipo no sea predecible
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

async function findTarget(id: string, adminId: string, action: string) {
  if (!isValidObjectId(id)) throw new AppError(404, 'Usuario no encontrado');
  if (id === adminId) throw new AppError(400, `No puedes ${action} tu propia cuenta desde el panel.`);
  const user = await User.findById(id);
  if (!user) throw new AppError(404, 'Usuario no encontrado');
  return user;
}

/** GET /api/admin/users?search= — busca por teléfono, nombre o correo */
export const listUsers = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 60) : '';

  const filter: Record<string, unknown> = {};
  if (search) {
    const or: Record<string, unknown>[] = [
      { name: { $regex: escapeRegex(search), $options: 'i' } },
      { email: { $regex: escapeRegex(search.toLowerCase()) } },
    ];
    // Para el teléfono se comparan solo los dígitos ("987 654" encuentra "+51987654321")
    const digits = search.replace(/\D/g, '');
    if (digits.length >= 3) or.push({ phone: { $regex: escapeRegex(digits) } });
    filter.$or = or;
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).limit(MAX_RESULTS),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, data: { users: users.map(toAdminUser), total } });
});

/** POST /api/admin/users/:id/reset-password — asigna una clave temporal y la devuelve UNA sola vez */
export const resetUserPassword = asyncHandler(async (req, res) => {
  const user = await findTarget(req.params.id, getUserId(req), 'restablecer la clave de');

  const temporaryPassword = generateTempPassword();
  user.password = await bcrypt.hash(temporaryPassword, SALT_ROUNDS);
  user.mustChangePassword = true;
  user.resetPasswordHash = null;
  user.resetPasswordExpires = null;
  // Cierra las sesiones que el usuario tenga abiertas
  user.passwordChangedAt = new Date(Date.now() - 1000);
  await user.save();

  // La clave en texto plano no se guarda en ningún lado: solo viaja en esta respuesta
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    message: 'Clave temporal generada',
    data: { user: toAdminUser(user), temporaryPassword },
  });
});

/** PATCH /api/admin/users/:id/status — activa o desactiva la cuenta */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body as UserStatusInput;
  const user = await findTarget(req.params.id, getUserId(req), 'desactivar');

  user.isActive = isActive;
  await user.save();

  res.json({
    success: true,
    message: isActive ? `Cuenta de ${user.name} activada` : `Cuenta de ${user.name} desactivada`,
    data: { user: toAdminUser(user) },
  });
});
