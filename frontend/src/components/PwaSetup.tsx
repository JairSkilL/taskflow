'use client';

import { useEffect } from 'react';
import { unlockAudio } from '@/lib/notifications';
import { registerServiceWorker } from '@/lib/pwa';

/** Registra el service worker (instalación y avisos) y prepara el sonido */
export default function PwaSetup() {
  useEffect(() => {
    void registerServiceWorker();
    unlockAudio();
  }, []);
  return null;
}
