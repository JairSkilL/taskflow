import type { Request, RequestHandler } from 'express';
import { isValidObjectId } from 'mongoose';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyToken } from '../utils/jwt';

/** Protege rutas: exige un JWT válido en el encabezado Authorization: Bearer <token>. */
export const protect: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'No autenticado. Inicia sesión para continuar.');
  }

  let userId: string;
  let issuedAt: number;
  try {
    ({ userId, issuedAt } = verifyToken(header.slice(7).trim()));
  } catch {
    throw new AppError(401, 'Tu sesión no es válida o ha expirado. Inicia sesión nuevamente.');
  }

  const user = isValidObjectId(userId)
    ? await User.findById(userId).select('passwordChangedAt role isActive mustChangePassword').lean()
    : null;
  if (!user) {
    throw new AppError(401, 'La cuenta asociada a esta sesión ya no existe.');
  }
  if (user.isActive === false) {
    throw new AppError(401, 'Tu cuenta está desactivada. Comunícate con el administrador.');
  }

  // Si la contraseña se restableció después de emitir el token, esa sesión ya no vale
  if (user.passwordChangedAt && issuedAt * 1000 < user.passwordChangedAt.getTime()) {
    throw new AppError(401, 'Tu contraseña cambió. Inicia sesión nuevamente.');
  }

  const mustChangePassword = Boolean(user.mustChangePassword);
  // Con una clave temporal solo puede ver su sesión, cambiarla o salir; nada más
  if (mustChangePassword && !TEMP_PASSWORD_ALLOWED.has(req.originalUrl.split('?')[0])) {
    throw new AppError(403, 'Debes cambiar tu contraseña temporal antes de continuar.');
  }

  req.userId = userId;
  req.user = { id: userId, role: user.role ?? 'user', mustChangePassword };
  next();
});

const TEMP_PASSWORD_ALLOWED = new Set(['/api/auth/me', '/api/auth/change-temp-password', '/api/auth/logout']);

/** Solo administradores. Va siempre después de protect (que ya validó el JWT). */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    next(new AppError(403, 'No tienes permiso para entrar al panel de administración.'));
    return;
  }
  next();
};

/** Devuelve el id del usuario autenticado (solo usar en rutas protegidas). */
export function getUserId(req: Request): string {
  if (!req.userId) throw new AppError(401, 'No autenticado.');
  return req.userId;
}
