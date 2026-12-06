// Extiende el objeto Request de Express para guardar el id del usuario autenticado
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      /** Datos mínimos del usuario autenticado, cargados por el middleware protect */
      user?: { id: string; role: 'user' | 'admin'; mustChangePassword: boolean };
    }
  }
}

export {};
