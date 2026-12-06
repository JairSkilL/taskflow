'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, setUnauthorizedHandler, tokenStorage } from '@/lib/api';
import type { User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string, remember?: boolean) => Promise<User>;
  register: (data: { name: string; phone: string; email?: string; password: string }) => Promise<string | undefined>;
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
  /** Limpia la sesión local sin llamar al backend (p. ej. tras eliminar la cuenta) */
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Si el token expira, el backend responde 401: cerramos la sesión localmente
  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStorage.clear();
      setUser(null);
      router.replace('/login?expired=1');
    });
    return () => setUnauthorizedHandler(null);
  }, [router]);

  // Al cargar la app, recupera la sesión guardada
  useEffect(() => {
    if (!tokenStorage.get()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((res) => setUser(res.data.user))
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  /** Devuelve el usuario para decidir a dónde ir (dashboard o cambio de clave obligatorio) */
  const login = useCallback(async (identifier: string, password: string, remember = false) => {
    const res = await authApi.login(identifier.trim(), password, remember);
    tokenStorage.set(res.data.token, remember);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (data: { name: string; phone: string; email?: string; password: string }) => {
    const res = await authApi.register({
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      password: data.password,
    });
    tokenStorage.set(res.data.token);
    setUser(res.data.user);
    return res.message;
  }, []);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    router.replace('/login');
  }, [router]);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, updateUser: setUser, logout, clearSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
