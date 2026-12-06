import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Errores de validación de datos (Zod)
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: err.issues[0]?.message ?? 'Datos inválidos',
      errors: err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    });
    return;
  }

  // Errores al subir archivos
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo supera el máximo de 5 MB'
        : err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Envía un solo archivo en el campo "file"'
          : 'No se pudo procesar el archivo';
    res.status(400).json({ success: false, message });
    return;
  }

  // Cuerpo de la petición demasiado grande
  if (typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({ success: false, message: 'Los datos enviados son demasiado grandes' });
    return;
  }

  // Errores controlados
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }

  // JSON mal formado en el body
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ success: false, message: 'El cuerpo de la petición no es un JSON válido' });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ success: false, message: 'Identificador inválido' });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ success: false, message: Object.values(err.errors)[0]?.message ?? 'Datos inválidos' });
    return;
  }

  // Clave duplicada en MongoDB (p. ej. correo ya registrado)
  if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    const field = Object.keys((err as { keyValue?: Record<string, unknown> }).keyValue ?? {})[0];
    const message =
      field === 'phone'
        ? 'Ya existe una cuenta con este número de celular'
        : field === 'email'
          ? 'Ya existe una cuenta registrada con este correo electrónico'
          : 'Ya existe un registro con esos datos';
    res.status(409).json({ success: false, message });
    return;
  }

  console.error('💥 Error no controlado:', err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    // en producción nunca se exponen detalles internos
    ...(env.isProduction ? {} : { detail: err instanceof Error ? err.message : String(err) }),
  });
};
