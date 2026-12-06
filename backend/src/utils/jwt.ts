import jwt from 'jsonwebtoken';
import { env } from '../config/env';

/** Firma un JWT. Con `remember` la sesión dura más (JWT_REMEMBER_EXPIRES_IN, 30 días por defecto). */
export function signToken(userId: string, remember = false): string {
  return jwt.sign({}, env.jwtSecret, {
    subject: userId,
    expiresIn: (remember ? env.jwtRememberExpiresIn : env.jwtExpiresIn) as jwt.SignOptions['expiresIn'],
  });
}

/** Devuelve el id del usuario y la fecha de emisión (segundos) o lanza un error si es inválido/expirado. */
export function verifyToken(token: string): { userId: string; issuedAt: number } {
  const payload = jwt.verify(token, env.jwtSecret);
  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new Error('Token mal formado');
  }
  return { userId: payload.sub, issuedAt: payload.iat ?? 0 };
}
