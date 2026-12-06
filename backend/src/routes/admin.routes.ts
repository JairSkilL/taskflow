import { Router } from 'express';
import { listUsers, resetUserPassword, updateUserStatus } from '../controllers/admin.controller';
import { protect, requireAdmin } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';
import { userStatusSchema } from '../validators/admin.validator';

const router = Router();

// Todas las rutas exigen sesión válida y rol de administrador
router.use(protect, requireAdmin);

router.get('/users', listUsers);
router.post('/users/:id/reset-password', resetUserPassword);
router.patch('/users/:id/status', validateBody(userStatusSchema), updateUserStatus);

export default router;
