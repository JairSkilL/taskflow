import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env';
import { errorHandler, notFound } from './middlewares/errorHandler';
import adminRoutes from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import notificationRoutes from './routes/notification.routes';
import pushRoutes from './routes/push.routes';
import taskRoutes from './routes/task.routes';

const app = express();

// Necesario detrás del proxy de servicios como Render o Railway
if (env.isProduction) app.set('trust proxy', 1);

app.disable('x-powered-by');
// cross-origin: permite que el frontend (otro dominio) lea los archivos adjuntos
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, callback) {
      // Permite herramientas sin origen (Postman, curl) y los frontends configurados en CLIENT_URL
      if (!origin || env.clientUrls.includes(origin)) return callback(null, true);
      callback(new Error(`Origen no permitido por CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
// 600 KB alcanza para la foto de perfil reducida; los adjuntos van por multipart (máx. 5 MB)
app.use(express.json({ limit: '600kb' }));

// Limita intentos de login/registro para dificultar ataques de fuerza bruta
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' },
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada',
    timestamp: new Date().toISOString(),
  });
});

// Límite más estricto para recuperar contraseña (evita usar el servidor para enviar correos en masa)
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes. Espera unos minutos e inténtalo de nuevo.' },
});

app.use(['/api/auth/login', '/api/auth/register'], authLimiter);
app.use(['/api/auth/forgot-password', '/api/auth/reset-password'], resetLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
