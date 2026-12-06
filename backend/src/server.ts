import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import app from './app';
import { startPushScheduler } from './services/push.service';

async function bootstrap() {
  try {
    await connectDB();
    startPushScheduler();
    const server = app.listen(env.port, () => {
      console.log(`🚀 API de TaskFlow escuchando en http://localhost:${env.port}/api (${env.nodeEnv})`);
    });

    const shutdown = (signal: string) => {
      console.log(`\n${signal} recibido. Cerrando servidor...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ No se pudo iniciar el servidor:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

void bootstrap();
