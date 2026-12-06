import type {
  ApiResponse,
  AppNotification,
  AvatarColor,
  FieldError,
  Task,
  TaskInput,
  TaskStatus,
  User,
  UserPreferences,
  AdminUser,
} from './types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api').replace(/\/$/, '');
const TOKEN_KEY = 'taskflow_token';

/**
 * Guarda el JWT en el navegador.
 * Con "Recordarme" va a localStorage (sobrevive al cerrar el navegador);
 * sin marcarlo va a sessionStorage (se borra al cerrar la pestaña).
 */
export const tokenStorage = {
  get(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string, remember = true) {
    try {
      const keep = remember ? window.localStorage : window.sessionStorage;
      const drop = remember ? window.sessionStorage : window.localStorage;
      drop.removeItem(TOKEN_KEY);
      keep.setItem(TOKEN_KEY, token);
    } catch {
      /* almacenamiento no disponible */
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* almacenamiento no disponible */
    }
  },
};

export class ApiError extends Error {
  status: number;
  errors?: FieldError[];

  constructor(message: string, status: number, errors?: FieldError[]) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Se ejecuta cuando el backend responde 401 en una ruta protegida (token expirado o inválido)
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

async function send(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  // Para FormData el navegador define el Content-Type (multipart con boundary)
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const token = tokenStorage.get();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.', 0);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const isLogin = path === '/auth/login' || path === '/auth/register';
    if (response.status === 401 && token && !isLogin) unauthorizedHandler?.();
    throw new ApiError(body?.message ?? 'Ocurrió un error inesperado', response.status, body?.errors);
  }
  return response;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const response = await send(path, options);
  return (await response.json()) as ApiResponse<T>;
}

const json = (method: string, data?: unknown): RequestInit => ({
  method,
  body: data === undefined ? undefined : JSON.stringify(data),
});

type AuthPayload = { token: string; user: User };
type TaskPayload = { task: Task };

export const authApi = {
  register: (data: { name: string; phone: string; email?: string; password: string }) =>
    request<AuthPayload>('/auth/register', json('POST', data)),
  /** identifier = correo o número de celular */
  login: (identifier: string, password: string, remember: boolean) =>
    request<AuthPayload>('/auth/login', json('POST', { identifier, password, remember })),
  changeTempPassword: (newPassword: string) =>
    request<{ user: User }>('/auth/change-temp-password', json('POST', { newPassword })),
  forgotPassword: (email: string) =>
    request<{ devResetUrl?: string } | null>('/auth/forgot-password', json('POST', { email })),
  resetPassword: (token: string, password: string) =>
    request<null>('/auth/reset-password', json('POST', { token, password })),
  me: () => request<{ user: User }>('/auth/me'),
  updateProfile: (data: { name?: string; phone?: string; email?: string | null; avatar?: string | null; avatarColor?: AvatarColor }) =>
    request<{ user: User }>('/auth/profile', json('PUT', data)),
  updatePreferences: (data: Partial<UserPreferences>) =>
    request<{ user: User }>('/auth/preferences', json('PUT', data)),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<null>('/auth/password', json('PUT', { currentPassword, newPassword })),
  deleteAccount: (password: string) => request<null>('/auth/account', json('DELETE', { password })),
  logout: () => request<null>('/auth/logout', json('POST')),
};

export const tasksApi = {
  list: () => request<{ tasks: Task[] }>('/tasks'),
  create: (input: TaskInput & { subtasks?: string[] }) => request<TaskPayload>('/tasks', json('POST', input)),
  update: (id: string, input: Partial<TaskInput> & { status?: TaskStatus; favorite?: boolean }) =>
    request<TaskPayload>(`/tasks/${id}`, json('PUT', input)),
  setStatus: (id: string, status: TaskStatus) => request<TaskPayload>(`/tasks/${id}/status`, json('PATCH', { status })),
  setFavorite: (id: string, favorite: boolean) =>
    request<TaskPayload>(`/tasks/${id}/favorite`, json('PATCH', { favorite })),
  remove: (id: string) => request<{ id: string }>(`/tasks/${id}`, json('DELETE')),

  addSubtask: (id: string, title: string) => request<TaskPayload>(`/tasks/${id}/subtasks`, json('POST', { title })),
  updateSubtask: (id: string, subId: string, data: { title?: string; done?: boolean }) =>
    request<TaskPayload>(`/tasks/${id}/subtasks/${subId}`, json('PATCH', data)),
  deleteSubtask: (id: string, subId: string) => request<TaskPayload>(`/tasks/${id}/subtasks/${subId}`, json('DELETE')),

  uploadAttachment: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<TaskPayload>(`/tasks/${id}/attachments`, { method: 'POST', body: form });
  },
  /** Descarga el archivo con el token y devuelve un Blob (para vista previa o descarga) */
  downloadAttachment: async (id: string, attId: string) => (await send(`/tasks/${id}/attachments/${attId}`)).blob(),
  deleteAttachment: (id: string, attId: string) =>
    request<TaskPayload>(`/tasks/${id}/attachments/${attId}`, json('DELETE')),
};

export const pushApi = {
  key: () => request<{ enabled: boolean; publicKey: string | null }>('/push/key'),
  subscribe: (sub: { endpoint: string; keys: { p256dh: string; auth: string }; timeZone: string }) =>
    request<null>('/push/subscribe', json('POST', sub)),
  unsubscribe: (endpoint: string) => request<null>('/push/unsubscribe', json('POST', { endpoint })),
  test: () => request<{ sent: number }>('/push/test', json('POST')),
};

export const notificationsApi = {
  list: (today: string, now: string) =>
    request<{ notifications: AppNotification[]; unread: number }>(`/notifications?today=${today}&now=${now}`),
  markRead: (id: string) => request<{ notification: AppNotification }>(`/notifications/${id}/read`, json('PATCH')),
  markAllRead: () => request<null>('/notifications/read-all', json('PATCH')),
  remove: (id: string) => request<{ id: string }>(`/notifications/${id}`, json('DELETE')),
  clearRead: () => request<null>('/notifications', json('DELETE')),
};

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado';
}

export const adminApi = {
  listUsers: (search = '') =>
    request<{ users: AdminUser[]; total: number }>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  /** Devuelve la clave temporal en texto plano UNA sola vez */
  resetPassword: (id: string) =>
    request<{ user: AdminUser; temporaryPassword: string }>(`/admin/users/${id}/reset-password`, json('POST')),
  setStatus: (id: string, isActive: boolean) =>
    request<{ user: AdminUser }>(`/admin/users/${id}/status`, json('PATCH', { isActive })),
};
