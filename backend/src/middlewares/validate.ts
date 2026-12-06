import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

/** Valida y limpia req.body con un esquema Zod. Los errores los formatea errorHandler. */
export const validateBody =
  (schema: ZodTypeAny): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
