import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Falta la variable de entorno ${name}. Revisa tu archivo .env (usa .env.example como guía).`);
  }
  return value.trim();
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  /** Duración de la sesión cuando el usuario marca "Recordarme" */
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN ?? '30d',
  clientUrls: (process.env.CLIENT_URL ?? 'http://localhost:3000')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean),
  /** Claves VAPID para notificaciones push (opcional; sin ellas solo hay avisos con la app abierta) */
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY?.trim() || '',
    privateKey: process.env.VAPID_PRIVATE_KEY?.trim() || '',
    subject: process.env.VAPID_SUBJECT?.trim() || 'mailto:admin@taskflow.app',
  },
  /** Correo saliente para recuperar contraseña (opcional; sin SMTP, en desarrollo el enlace se muestra en consola) */
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM?.trim() || 'TaskFlow <no-reply@taskflow.app>',
  },
};

if (env.jwtSecret.length < 32) {
  const msg = 'JWT_SECRET debe tener al menos 32 caracteres.';
  if (env.isProduction) throw new Error(msg);
  console.warn(`⚠️  ${msg} (permitido solo en desarrollo)`);
}
