import mongoose, { Types } from 'mongoose';
import multer from 'multer';
import path from 'path';
import { AppError } from '../utils/AppError';

/** Tamaño máximo por archivo: 5 MB */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Tipos permitidos según la extensión. El tipo MIME que guardamos sale de esta
 * tabla (no del navegador), así el servidor nunca entrega un archivo con un tipo inesperado.
 */
export const ALLOWED_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
};

/** Corrige la codificación del nombre que entrega multer y elimina caracteres peligrosos */
export function cleanFileName(original: string): string {
  const decoded = Buffer.from(original, 'latin1').toString('utf8');
  const base = path.basename(decoded).replace(/[\u0000-\u001f<>:"/\\|?*]/g, '').trim();
  return (base || 'archivo').slice(-140);
}

/** Middleware de subida: un archivo en memoria, campo "file" */
export const uploadSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(_req, file, callback) {
    const ext = path.extname(cleanFileName(file.originalname)).toLowerCase();
    if (!ALLOWED_TYPES[ext]) {
      return callback(new AppError(400, 'Tipo de archivo no permitido. Usa PDF, imágenes o documentos de Office.'));
    }
    callback(null, true);
  },
}).single('file');

function bucket() {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(503, 'La base de datos no está disponible');
  return new mongoose.mongo.GridFSBucket(db, { bucketName: 'attachments' });
}

/** Guarda un archivo en GridFS y devuelve su id */
export function saveFile(buffer: Buffer, filename: string, metadata: Record<string, unknown>): Promise<Types.ObjectId> {
  return new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(filename, { metadata });
    stream.on('error', reject);
    stream.on('finish', () => resolve(stream.id as unknown as Types.ObjectId));
    stream.end(buffer);
  });
}

export function openFile(fileId: Types.ObjectId) {
  return bucket().openDownloadStream(fileId);
}

export async function deleteFile(fileId: Types.ObjectId): Promise<void> {
  try {
    await bucket().delete(fileId);
  } catch {
    // si el archivo ya no existe, no hay nada que borrar
  }
}
