import { Schema, model } from 'mongoose';

export const AVATAR_COLORS = ['tinta', 'azul', 'verde', 'naranja', 'rosa', 'violeta'] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface UserPreferences {
  notifyDeadline: boolean; // fecha límite cercana
  notifyOverdue: boolean; // tareas atrasadas
  notifyPending: boolean; // resumen diario de pendientes
  notifyCompleted: boolean; // al completar una tarea
  notifyHour: boolean; // 1 hora antes de que venza
  notifyTenMin: boolean; // 10 minutos antes de que venza
}

export interface IUser {
  name: string;
  /** Teléfono en formato internacional (+51987654321). Es el dato principal para entrar. */
  phone?: string;
  /** Correo opcional: solo sirve para iniciar sesión y recuperar la contraseña por correo */
  email?: string;
  password: string; // siempre guardada como hash bcrypt, nunca en texto plano
  role: UserRole;
  /** false = cuenta desactivada por un administrador (no puede iniciar sesión) */
  isActive: boolean;
  /** true cuando un administrador asignó una clave temporal: debe cambiarla al entrar */
  mustChangePassword: boolean;
  /** Foto de perfil como data URL (imagen reducida a 256 px en el navegador) o null para usar la inicial */
  avatar: string | null;
  avatarColor: AvatarColor;
  preferences: UserPreferences;
  /** Hash SHA-256 del enlace de recuperación (el enlace en sí nunca se guarda) */
  resetPasswordHash: string | null;
  resetPasswordExpires: Date | null;
  /** Momento del último restablecimiento: invalida las sesiones anteriores */
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    phone: { type: String, trim: true, maxlength: 16 },
    // Opcional: sin valor por defecto para que el índice único ignore a quienes no lo tienen
    email: { type: String, lowercase: true, trim: true, maxlength: 120 },
    // select:false -> la contraseña no se devuelve en las consultas salvo que se pida explícitamente
    password: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'user' },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    avatar: { type: String, default: null },
    avatarColor: { type: String, enum: AVATAR_COLORS, default: 'tinta' },
    preferences: {
      notifyDeadline: { type: Boolean, default: true },
      notifyOverdue: { type: Boolean, default: true },
      notifyPending: { type: Boolean, default: true },
      notifyCompleted: { type: Boolean, default: true },
      notifyHour: { type: Boolean, default: true },
      notifyTenMin: { type: Boolean, default: true },
    },
    resetPasswordHash: { type: String, default: null, select: false, index: true },
    resetPasswordExpires: { type: Date, default: null, select: false },
    passwordChangedAt: { type: Date, default: null, select: false },
  },
  { timestamps: true },
);

// Únicos solo cuando el campo existe (correo y teléfono pueden faltar en algunas cuentas)
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } });
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });

export const User = model<IUser>('User', userSchema);
