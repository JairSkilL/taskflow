'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import PwaSetup from './PwaSetup';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <PwaSetup />
      <AuthProvider>{children}</AuthProvider>
    </ToastProvider>
  );
}
