import mongoose from 'mongoose';
import { env } from './env';
import { migrateUserIndexes } from './migrations';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => console.error('❌ Error de MongoDB:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB desconectado'));

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`✅ MongoDB conectado (${mongoose.connection.host}/${mongoose.connection.name})`);
  await migrateUserIndexes();
}

export async function disconnectDB(): Promise<void> {
  await mongoose.connection.close();
}
