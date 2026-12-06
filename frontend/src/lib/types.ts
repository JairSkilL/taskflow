export type TaskStatus = 'pendiente' | 'completada';
export type TaskCategory = 'trabajo' | 'personal' | 'estudios' | 'hogar' | 'otros';
export type TaskPriority = 'alta' | 'media' | 'baja';
export type AvatarColor = 'tinta' | 'azul' | 'verde' | 'naranja' | 'rosa' | 'violeta';

export type UserRole = 'user' | 'admin';

/** Fila del panel de administración */
export interface AdminUser {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface UserPreferences {
  notifyDeadline: boolean;
  notifyOverdue: boolean;
  notifyPending: boolean;
  notifyCompleted: boolean;
  notifyHour: boolean;
  notifyTenMin: boolean;
}

export interface User {
  id: string;
  name: string;
  /** Celular en formato internacional (+51987654321) */
  phone: string | null;
  /** Correo opcional */
  email: string | null;
  role: UserRole;
  /** true si entró con una clave temporal y debe cambiarla */
  mustChangePassword: boolean;
  /** data URL de la foto o null para mostrar la inicial */
  avatar: string | null;
  avatarColor: AvatarColor;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface Task {
  id: string;
  title: string;
  /** Texto con **negrita** y *cursiva* */
  description: string;
  status: TaskStatus;
  category: TaskCategory;
  priority: TaskPriority;
  /** YYYY-MM-DD o null */
  dueDate: string | null;
  /** HH:MM o null */
  dueTime: string | null;
  favorite: boolean;
  subtasks: Subtask[];
  attachments: Attachment[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string | null;
  dueTime: string | null;
}

export type NotificationType = 'deadline' | 'overdue' | 'pending' | 'completed' | 'soon60' | 'soon10';

export interface AppNotification {
  id: string;
  type: NotificationType;
  taskId: string | null;
  data: { title: string | null; dueDate: string | null; dueTime: string | null; count: number | null };
  read: boolean;
  createdAt: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
