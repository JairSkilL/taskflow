import { z } from 'zod';
import { AVATAR_COLORS } from '../models/User';
import { looksLikeEmail, normalizePhone } from '../utils/phone';

const email = z
  .string({ required_error: 'El correo es obligatorio' })
  .trim()
  .toLowerCase()
  .min(1, 'El correo es obligatorio')
  .max(120, 'El correo es demasiado largo')
  .email('Ingresa un correo electrónico válido');

/** Teléfono: acepta "987 654 321", "+51 987654321", etc. y lo guarda normalizado */
const phone = z
  .string({ required_error: 'El número de celular es obligatorio' })
  .trim()
  .min(1, 'El número de celular es obligatorio')
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingresa un celular válido, por ejemplo 987 654 321' });
      return z.NEVER;
    }
    return normalized;
  });

/** Correo opcional: vacío se convierte en undefined */
const optionalEmail = z
  .union([z.literal(''), email])
  .optional()
  .transform((value) => (value ? value : undefined));

const name = z
  .string({ required_error: 'El nombre es obligatorio' })
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres')
  .max(50, 'El nombre no puede superar los 50 caracteres');

const strongPassword = z
  .string({ required_error: 'La contraseña es obligatoria' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra')
  .regex(/\d/, 'La contraseña debe incluir al menos un número');

const requiredPassword = z
  .string({ required_error: 'La contraseña es obligatoria' })
  .min(1, 'La contraseña es obligatoria');

/** Foto de perfil: imagen PNG, JPEG o WebP en base64 (máx. ~300 KB) */
const avatar = z
  .string()
  .max(400_000, 'La foto es demasiado pesada. Prueba con otra imagen.')
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/, 'La foto debe ser una imagen PNG, JPG o WebP');

export const registerSchema = z.object({ name, phone, email: optionalEmail, password: strongPassword });

/** Login con correo o teléfono en un solo campo */
export const loginSchema = z.object({
  identifier: z
    .string({ required_error: 'Ingresa tu correo o tu número de celular' })
    .trim()
    .min(1, 'Ingresa tu correo o tu número de celular')
    .max(120)
    .transform((value, ctx) => {
      if (looksLikeEmail(value)) return { email: value.toLowerCase() } as { email?: string; phone?: string };
      const normalized = normalizePhone(value);
      if (!normalized) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingresa un correo o un celular válido' });
        return z.NEVER;
      }
      return { phone: normalized } as { email?: string; phone?: string };
    }),
  password: requiredPassword,
  remember: z.boolean().optional(),
});

/** Cambio obligatorio de la clave temporal asignada por un administrador */
export const changeTempPasswordSchema = z.object({ newPassword: strongPassword });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z
    .string({ required_error: 'El enlace no es válido' })
    .regex(/^[a-f0-9]{64}$/, 'El enlace no es válido o está incompleto'),
  password: strongPassword,
});

export const updateProfileSchema = z
  .object({
    name: name.optional(),
    phone: phone.optional(),
    // "" o null quitan el correo de la cuenta
    email: z.union([email, z.literal(''), z.null()]).optional(),
    avatar: z.union([avatar, z.null()]).optional(),
    avatarColor: z.enum(AVATAR_COLORS, { errorMap: () => ({ message: 'Color no válido' }) }).optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Envía al menos un campo para actualizar',
  });

export const preferencesSchema = z
  .object({
    notifyDeadline: z.boolean().optional(),
    notifyOverdue: z.boolean().optional(),
    notifyPending: z.boolean().optional(),
    notifyCompleted: z.boolean().optional(),
    notifyHour: z.boolean().optional(),
    notifyTenMin: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Envía al menos una preferencia' });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Ingresa tu contraseña actual' })
      .min(1, 'Ingresa tu contraseña actual'),
    newPassword: strongPassword,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'La nueva contraseña debe ser distinta de la actual',
    path: ['newPassword'],
  });

export const deleteAccountSchema = z.object({ password: requiredPassword });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangeTempPasswordInput = z.infer<typeof changeTempPasswordSchema>;
