/* Service worker de TaskFlow: recibe avisos push y muestra las notificaciones del sistema.
   Android exige mostrarlas desde aquí (new Notification() falla), y en iPhone funcionan solo con la app instalada. */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const OPTIONS = {
  soon10: { vibrate: [300, 150, 300, 150, 600], requireInteraction: true },
  soon60: { vibrate: [200, 100, 200], requireInteraction: false },
};

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'TaskFlow', body: event.data ? event.data.text() : '' };
  }
  const extra = OPTIONS[data.kind] || { vibrate: [200, 100, 200] };
  event.waitUntil(
    self.registration.showNotification(data.title || 'TaskFlow', {
      body: data.body || '',
      tag: data.tag || 'taskflow',
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      renotify: true,
      silent: false,
      data: { url: data.url || '/dashboard', taskId: data.taskId || null },
      ...extra,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/dashboard';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
