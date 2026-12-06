import { User } from '../models/User';

/**
 * Ajusta la base de datos creada con versiones anteriores de TaskFlow.
 *
 * Antes el correo era obligatorio y tenía un índice único "normal". Con ese índice,
 * MongoDB trata a todos los usuarios sin correo como si tuvieran email = null, así que
 * solo el primero podía registrarse sin correo y los siguientes recibían
 * "Ya existe un registro con esos datos". Aquí se elimina ese índice viejo y se crean
 * los índices parciales del modelo (únicos solo cuando el campo tiene un valor).
 */
export async function migrateUserIndexes(): Promise<void> {
  const collection = User.collection;

  // Usuarios que quedaron con email/phone en null o vacío: se quita el campo
  await collection.updateMany({ email: { $in: [null, ''] } }, { $unset: { email: '' } });
  await collection.updateMany({ phone: { $in: [null, ''] } }, { $unset: { phone: '' } });

  let existing: Array<{ name?: string; key: Record<string, unknown>; partialFilterExpression?: unknown }> = [];
  try {
    existing = await collection.indexes();
  } catch {
    existing = []; // la colección aún no existe
  }

  for (const index of existing) {
    const fields = Object.keys(index.key);
    const isOld = fields.length === 1 && (fields[0] === 'email' || fields[0] === 'phone') && !index.partialFilterExpression;
    if (isOld && index.name) {
      await collection.dropIndex(index.name);
      console.log(`🔧 Índice antiguo "${index.name}" eliminado (ahora el correo es opcional)`);
    }
  }

  await User.syncIndexes();
}
