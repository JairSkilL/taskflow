'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Spinner from '@/components/Spinner';
import { useAuth } from '@/context/AuthContext';

/** Página raíz: redirige al Dashboard o al Login según la sesión. */
export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) router.replace(user ? '/dashboard' : '/login');
  }, [user, loading, router]);

  return (
    <main className="center-screen">
      <Spinner />
    </main>
  );
}
