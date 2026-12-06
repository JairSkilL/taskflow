import { Router } from 'express';
import {
  changePassword,
  changeTempPassword,
  deleteAccount,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
  updatePreferences,
  updateProfile,
} from '../controllers/auth.controller';
import { protect } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';
import {
  changePasswordSchema,
  changeTempPasswordSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  preferencesSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator';

const router = Router();

// Públicas
router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/forgot-password', validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPassword);

// Protegidas
router.get('/me', protect, me);
router.put('/profile', protect, validateBody(updateProfileSchema), updateProfile);
router.put('/preferences', protect, validateBody(preferencesSchema), updatePreferences);
router.put('/password', protect, validateBody(changePasswordSchema), changePassword);
router.post('/change-temp-password', protect, validateBody(changeTempPasswordSchema), changeTempPassword);
router.delete('/account', protect, validateBody(deleteAccountSchema), deleteAccount);
router.post('/logout', protect, logout);

export default router;
