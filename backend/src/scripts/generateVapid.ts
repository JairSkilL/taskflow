import webpush from 'web-push';

// Genera las claves para notificaciones push. Cópialas en tu .env (la privada NUNCA se sube a GitHub).
const keys = webpush.generateVAPIDKeys();
console.log('\nAgrega estas líneas a backend/.env:\n');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log('VAPID_SUBJECT=mailto:tu-correo@ejemplo.com\n');
