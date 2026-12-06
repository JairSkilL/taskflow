import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { env } from '../config/env';
import { deleteFile } from '../config/storage';
import { getUserId } from '../middlewares/auth';
import { Notification } from '../models/Notification';
import { Task } from '../models/Task';
import { User, type IUser } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { signToken } from '../utils/jwt';
import { mailerConfigured, sendMail } from '../utils/mailer';
import { toPublicUser } from '../utils/serializers';
import type {
  ChangePasswordInput,
  ChangeTempPasswordInput,
  DeleteAccountInput,
  ForgotPasswordInput,
  LoginInput,
  PreferencesInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from '../validators/auth.validator';

const SALT_ROUNDS = 10;

/** POST /api/auth/register */
export const register = asyncHandler(async (req, res) => {
  const { name, phone, email, password } = req.body as RegisterInput;

  if (await User.exists({ phone })) {
    throw new AppError(409, 'Ya existe una cuenta con este número de celular');
  }
  if (email && (await User.exists({ email }))) {
    throw new AppError(409, 'Ya existe una cuenta registrada con este correo electrónico');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, phone, ...(email ? { email } : {}), password: hashedPassword });
  const token = signToken(user._id.toString());

  res.status(201).json({
    success: true,
    message: 'Cuenta creada',
    data: { token, user: toPublicUser(user) },
  });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { identifier, password, remember = false } = req.body as LoginInput;

  const user = await User.findOne(identifier.email ? { email: identifier.email } : { phone: identifier.phone }).select(
    '+password',
  );
  // Mensaje genérico: no revelamos si la cuenta existe o no
  const valid = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !valid) {
    throw new AppError(401, 'Datos de acceso incorrectos. Revisa tu correo o celular y tu contraseña.');
  }
  if (!user.isActive) {
    throw new AppError(403, 'Tu cuenta está desactivada. Comunícate con el administrador.');
  }

  const token = signToken(user._id.toString(), remember);
  res.json({
    success: true,
    message: user.mustChangePassword
      ? 'Entraste con una clave temporal. Crea tu nueva contraseña.'
      : `Hola de nuevo, ${user.name.split(' ')[0]}`,
    data: { token, user: toPublicUser(user) },
  });
});

/** GET /api/auth/me — devuelve el usuario de la sesión actual */
export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(getUserId(req));
  if (!user) throw new AppError(404, 'Usuario no encontrado');
  res.json({ success: true, data: { user: toPublicUser(user) } });
});

/** PUT /api/auth/profile — editar nombre, correo, foto o color del avatar */
export const updateProfile = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { name, phone, email, avatar, avatarColor } = req.body as UpdateProfileInput;

  if (email && (await User.exists({ email, _id: { $ne: userId } }))) {
    throw new AppError(409, 'Ese correo ya está en uso por otra cuenta');
  }
  if (phone && (await User.exists({ phone, _id: { $ne: userId } }))) {
    throw new AppError(409, 'Ese número de celular ya está en uso por otra cuenta');
  }

  const update: Partial<Pick<IUser, 'name' | 'phone' | 'email' | 'avatar' | 'avatarColor'>> = {};
  const unset: Record<string, 1> = {};
  if (name !== undefined) update.name = name;
  if (phone !== undefined) update.phone = phone;
  if (email) update.email = email;
  else if (email === '' || email === null) unset.email = 1; // quitar el correo
  if (avatar !== undefined) update.avatar = avatar;
  if (avatarColor !== undefined) update.avatarColor = avatarColor;

  const user = await User.findByIdAndUpdate(
    userId,
    Object.keys(unset).length ? { $set: update, $unset: unset } : update,
    { new: true, runValidators: true },
  );
  if (!user) throw new AppError(404, 'Usuario no encontrado');

  const message =
    avatar !== undefined && name === undefined && email === undefined && phone === undefined
      ? avatar
        ? 'Foto actualizada'
        : 'Foto eliminada'
      : 'Perfil actualizado';
  res.json({ success: true, message, data: { user: toPublicUser(user) } });
});

/** PUT /api/auth/preferences — qué avisos quiere recibir el usuario */
export const updatePreferences = asyncHandler(async (req, res) => {
  const input = req.body as PreferencesInput;
  const set: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'boolean') set[`preferences.${key}`] = value;
  }
  const user = await User.findByIdAndUpdate(getUserId(req), { $set: set }, { new: true });
  if (!user) throw new AppError(404, 'Usuario no encontrado');
  res.json({ success: true, message: 'Preferencias guardadas', data: { user: toPublicUser(user) } });
});

/** PUT /api/auth/password — cambiar contraseña verificando la actual */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;

  const user = await User.findById(getUserId(req)).select('+password');
  if (!user) throw new AppError(404, 'Usuario no encontrado');

  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new AppError(400, 'La contraseña actual no es correcta');
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();
  res.json({ success: true, message: 'Contraseña actualizada', data: null });
});

/** DELETE /api/auth/account — elimina la cuenta, sus tareas, archivos y avisos (pide la contraseña) */
export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body as DeleteAccountInput;

  const user = await User.findById(getUserId(req)).select('+password');
  if (!user) throw new AppError(404, 'Usuario no encontrado');

  if (!(await bcrypt.compare(password, user.password))) {
    throw new AppError(400, 'La contraseña no es correcta');
  }

  const tasks = await Task.find({ user: user._id }).select('attachments');
  await Promise.all(tasks.flatMap((t) => t.attachments.map((a) => deleteFile(a.fileId))));
  await Task.deleteMany({ user: user._id });
  await Notification.deleteMany({ user: user._id });
  await user.deleteOne();
  res.json({ success: true, message: 'Cuenta eliminada', data: null });
});

/**
 * POST /api/auth/logout
 * Con JWT la sesión vive en el cliente: el frontend elimina el token.
 */
export const logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Sesión cerrada', data: null });
});

/* ---------- Recuperar contraseña ---------- */

const RESET_MINUTES = 30;
const hashResetToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
const GENERIC_RESET_MESSAGE = 'Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña.';

/** POST /api/auth/forgot-password — envía un enlace de un solo uso, válido por 30 minutos */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body as ForgotPasswordInput;
  const user = await User.findOne({ email, isActive: { $ne: false } });

  // Misma respuesta exista o no el correo, para no revelar qué cuentas existen
  if (!user) {
    res.json({ success: true, message: GENERIC_RESET_MESSAGE, data: null });
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  await User.updateOne(
    { _id: user._id },
    { resetPasswordHash: hashResetToken(token), resetPasswordExpires: new Date(Date.now() + RESET_MINUTES * 60_000) },
  );

  const link = `${env.clientUrls[0]}/reset-password?token=${token}`;
  const firstName = user.name.split(' ')[0];
  const safeName = firstName.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  if (mailerConfigured()) {
  if (!user.email) {
    res.json({ success: true, message: GENERIC_RESET_MESSAGE, data: null });
    return;
  }

  try {
    await sendMail({
      to: user.email,
      subject: 'Restablece tu contraseña de TaskFlow',
      text: `Hola ${firstName}:\n\nRecibimos una solicitud para restablecer tu contraseña. Abre este enlace para crear una nueva (vence en ${RESET_MINUTES} minutos):\n\n${link}\n\nSi no fuiste tú, ignora este correo; tu contraseña no cambiará.`,
      html: `<p>Hola ${safeName}:</p><p>Recibimos una solicitud para restablecer tu contraseña de TaskFlow.</p><p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#16171b;color:#fff;border-radius:8px;text-decoration:none">Crear nueva contraseña</a></p><p>El enlace vence en ${RESET_MINUTES} minutos. Si no fuiste tú, ignora este correo.</p>`,
    });
  } catch (error) {
    console.error('No se pudo enviar el correo de recuperación:', error);
  }
  res.json({ success: true, message: GENERIC_RESET_MESSAGE, data: null });
  return;
}

  // Sin SMTP configurado: solo en desarrollo se muestra el enlace para poder probar el flujo
  if (env.isProduction) {
    console.error('SMTP no configurado: no se pudo enviar el enlace de recuperación.');
    res.json({ success: true, message: GENERIC_RESET_MESSAGE, data: null });
    return;
  }
  console.info(`🔑 Enlace de recuperación para ${user.email}: ${link}`);
  res.json({ success: true, message: GENERIC_RESET_MESSAGE, data: { devResetUrl: link } });
});

/** POST /api/auth/reset-password — guarda la nueva contraseña si el enlace es válido */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body as ResetPasswordInput;

  const user = await User.findOne({
    resetPasswordHash: hashResetToken(token),
    resetPasswordExpires: { $gt: new Date() },
  });
  if (!user) {
    throw new AppError(400, 'El enlace no es válido o ya venció. Solicita uno nuevo.');
  }

  await User.updateOne(
    { _id: user._id },
    {
      password: await bcrypt.hash(password, SALT_ROUNDS),
      resetPasswordHash: null,
      resetPasswordExpires: null,
      mustChangePassword: false,
      // Cierra las sesiones abiertas con la contraseña anterior
      passwordChangedAt: new Date(Date.now() - 1000),
    },
  );

  res.json({ success: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.', data: null });
});

/** POST /api/auth/change-temp-password — reemplaza la clave temporal por una definitiva */
export const changeTempPassword = asyncHandler(async (req, res) => {
  const { newPassword } = req.body as ChangeTempPasswordInput;

  const user = await User.findById(getUserId(req)).select('+password');
  if (!user) throw new AppError(404, 'Usuario no encontrado');
  if (!user.mustChangePassword) {
    throw new AppError(400, 'Tu cuenta no tiene una clave temporal pendiente.');
  }
  if (await bcrypt.compare(newPassword, user.password)) {
    throw new AppError(400, 'La nueva contraseña debe ser distinta de la clave temporal.');
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.mustChangePassword = false;
  await user.save();

  res.json({ success: true, message: 'Contraseña creada. ¡Bienvenido de nuevo!', data: { user: toPublicUser(user) } });
});
