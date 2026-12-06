# TaskFlow ✅

Aplicación web **Full Stack** para la gestión personal de tareas. Cada usuario se registra, inicia sesión y administra **solo sus propias tareas**: crearlas, editarlas, marcarlas como completadas o pendientes, y eliminarlas.

### Funcionalidades
- **Registro con número de celular** (obligatorio; el correo es opcional) con **selector de país** (bandera y prefijo: Perú +51, Chile +56, Argentina +54 9, México +52 y más; el número se guarda en formato internacional) e **inicio de sesión con celular o correo**, con validación, contraseñas cifradas con bcrypt y sesión con JWT. Medidor de **fortaleza de contraseña** al registrarse, opción **Recordarme** (sesión de 30 días; sin marcarla, la sesión se cierra al cerrar el navegador) y **recuperar contraseña** de dos formas: **por WhatsApp** (el usuario escribe al administrador con un enlace `wa.me` gratuito) o por correo con un enlace de un solo uso que vence en 30 minutos.
- **Avisos antes de vencer**: una notificación **1 hora antes** y una alerta **10 minutos antes** (con sonido y vibración) de la hora límite de cada tarea. Si la tarea solo tiene fecha, se toma como vencimiento las 11:59 p. m. Aparecen en el panel de notificaciones y en la barra de notificaciones del celular.
- **App instalable (PWA)** para iPhone y Android: ícono propio, pantalla completa y avisos con la app cerrada (push).
- **Panel de administración** (solo rol `admin`): buscar usuarios por celular o nombre, **generar una clave temporal** de un solo uso (se muestra una sola vez, con botón Copiar y Enviar por WhatsApp) y **activar/desactivar** cuentas. Quien entra con una clave temporal debe **crear su propia contraseña** antes de usar la app.
- **Barra superior**: buscador global (Ctrl+K), botón **Crear**, panel de **notificaciones** y menú de perfil con foto.
- **Dashboard**: total, pendientes (y vencidas), completadas, progreso, gráfico de productividad con selector **Semana / Mes / Año**, **racha** de días seguidos completando tareas, avance por categoría y próximas fechas límite.
- **Tareas**: crear, editar, completar/reabrir y eliminar. Cada tarea tiene categoría, prioridad, fecha y **hora** límite opcional, descripción con **negrita** y *cursiva* (Ctrl+B / Ctrl+I), **subtareas** con barra de progreso ("2 de 4") y **archivos adjuntos** (PDF, imágenes, Word, Excel, PowerPoint, TXT/CSV, hasta 5 MB y 10 por tarea) con vista previa.
- **Favoritos**: marca tareas con la estrella y encuéntralas en su propia sección.
- **Notificaciones**: TaskFlow avisa cuando se acerca una fecha límite, cuando hay tareas atrasadas, un resumen diario de pendientes y cuando completas una tarea. Opcionalmente también como notificación del navegador.
- **Calendario** mensual: **arrastra una tarea a otro día** para reprogramarla (en computadora); al elegir un día se ven sus tareas.
- **Perfil**: foto de perfil (o tu inicial sobre el color que elijas), nombre, celular, correo opcional, contraseña y eliminar cuenta.
- **Configuración** (abajo a la izquierda): tema claro / oscuro / según el sistema y qué avisos recibir.
- Diseño adaptable a celulares.

| Capa | Tecnología |
|---|---|
| Frontend | **Next.js 15** (App Router) + **React 19** + TypeScript, HTML5 y CSS3 |
| Backend | **Node.js** + **Express** + **TypeScript** (API REST) |
| Base de datos | **MongoDB** con **Mongoose** |
| Seguridad | **bcrypt** (bcryptjs) para hash de contraseñas, **JWT**, Zod para validación, Helmet, CORS, rate limiting |

---

## 📁 Estructura del proyecto

```
taskflow/
├── backend/                     # API REST (Node + Express + TypeScript)
│   ├── src/
│   │   ├── config/              # env.ts, db.ts (MongoDB), storage.ts (archivos en GridFS)
│   │   ├── models/              # User.ts, Task.ts (con subtareas y adjuntos), Notification.ts
│   │   ├── controllers/         # auth, admin, task, subtask, attachment, notification
│   │   ├── services/            # notification.service.ts (genera los avisos)
│   │   ├── routes/              # auth, admin, task, notification.routes.ts
│   │   ├── middlewares/         # auth.ts (JWT, requireAdmin), validate.ts, errorHandler.ts
│   │   ├── validators/          # esquemas Zod de registro, login y tareas
│   │   ├── utils/               # AppError, asyncHandler, jwt, serializers, phone, mailer
│   │   ├── scripts/             # makeAdmin.ts (dar rol de administrador)
│   │   ├── types/               # extensión de tipos de Express
│   │   ├── app.ts               # configuración de Express
│   │   └── server.ts            # punto de entrada
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/                    # Interfaz (Next.js + React)
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/           # Pantalla de inicio de sesión
│   │   │   ├── register/        # Pantalla de registro
│   │   │   ├── forgot-password/ # Recuperar por WhatsApp o por correo
│   │   │   ├── change-password/ # Cambio obligatorio tras una clave temporal
│   │   │   ├── reset-password/  # Crear nueva contraseña desde el enlace
│   │   │   ├── (app)/           # Rutas protegidas (requieren sesión)
│   │   │   │   ├── dashboard/   # Panel principal con resumen y gráficos
│   │   │   │   ├── tasks/       # Gestión de tareas (CRUD + filtros)
│   │   │   │   ├── calendar/    # Calendario mensual
│   │   │   │   ├── favorites/   # Tareas marcadas con estrella
│   │   │   │   ├── profile/     # Foto, datos y contraseña
│   │   │   │   ├── settings/    # Tema y preferencias de notificaciones
│   │   │   │   └── admin/       # Panel de administración (solo admin)
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/          # Topbar, Sidebar, TaskModal, TaskDetail, RichEditor, NotificationsPanel...
│   │   ├── context/             # Auth, Tasks, Notifications y Toast
│   │   └── lib/                 # api.ts (cliente REST), types.ts, constants.ts, dates.ts, validation.ts
│   ├── .env.example
│   └── package.json
├── docker-compose.yml           # MongoDB local (opcional)
└── README.md
```

---

## ⚙️ Requisitos

- **Node.js 18.18 o superior** (recomendado 20 o 22)
- **MongoDB**: una de estas opciones
  - MongoDB Atlas (gratis, en la nube) → <https://www.mongodb.com/atlas>
  - MongoDB Community instalado en tu PC
  - Docker: `docker compose up -d` (usa el `docker-compose.yml` incluido)

---

## 🚀 Instalación y ejecución local

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Edita `backend/.env`:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=una_clave_larga_y_aleatoria_de_al_menos_32_caracteres
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:3000
```

> Genera un `JWT_SECRET` seguro con:
> `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

```bash
npm run dev
```

Deberías ver:
```
✅ MongoDB conectado (127.0.0.1/taskflow)
🚀 API de TaskFlow escuchando en http://localhost:4000/api (development)
```

Comprueba en el navegador: <http://localhost:4000/api/health>

#### Crear el primer administrador
Regístrate normalmente desde la web y luego, en la carpeta `backend`, ejecuta con tu celular (o correo):

```bash
npm run make-admin -- 987654321
```

El rol de administrador **solo** se puede asignar así, desde el servidor; no existe ninguna ruta web para hacerlo. Cierra sesión y vuelve a entrar para ver **Administración** en el menú.

#### Correo para recuperar contraseña (opcional)
Completa `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `MAIL_FROM` en `backend/.env` (por ejemplo Gmail con una *contraseña de aplicación*, puerto 465). Si los dejas vacíos, **en desarrollo** el enlace de recuperación aparece en la consola del backend y en la misma pantalla para que puedas probar el flujo; en producción no se muestra.

### 2. Frontend (en otra terminal)

```bash
cd frontend
npm install
cp .env.example .env.local   # en Windows: copy .env.example .env.local
npm run dev
```

En `frontend/.env.local` coloca el número de WhatsApp del administrador (solo dígitos, con código de país) para el botón **Recuperar vía WhatsApp**:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_SUPPORT_WHATSAPP=51987654321
```

Abre <http://localhost:3000> 🎉

---

#### Si al registrarte sin correo sale "Ya existe una cuenta…"
Pasa si tu base de datos se creó con una versión anterior, cuando el correo era obligatorio. Al iniciar, el backend elimina ese índice antiguo automáticamente (verás `🔧 Índice antiguo "email_1" eliminado`). Solo reinicia el backend con `npm run dev`.

---

### 📱 Instalar TaskFlow en el celular y activar avisos

**iPhone (iOS 16.4 o superior)** – Apple solo permite avisos y aparecer en *Ajustes* a las apps instaladas:
1. Abre la página en **Safari** → botón **Compartir** → **Añadir a pantalla de inicio**.
2. Abre TaskFlow desde el ícono nuevo → **Configuración** → **Este dispositivo** → activa **Avisos en el dispositivo** y acepta el permiso.
3. Desde ese momento TaskFlow aparece en *Ajustes → Notificaciones*.

**Android (Chrome)** – menú ⋮ → **Instalar app** (o el botón *Instalar TaskFlow* en Configuración) y luego activa los avisos igual que arriba.

> Los avisos **con la app cerrada** necesitan que el servidor tenga claves VAPID. Genera el par una sola vez con `npm run vapid` (en `backend`), pega las 3 líneas `VAPID_*` en `backend/.env` y reinicia. Sin ellas los avisos funcionan igual, pero solo mientras TaskFlow esté abierta o en segundo plano reciente.
> La web debe abrirse por **HTTPS** (al publicarla en Vercel/Render ya lo es). En `localhost` los avisos funcionan en el computador, pero el celular exige HTTPS.

## 🔌 API REST

Base: `http://localhost:4000/api` · Formato de respuesta: `{ success, message?, data }`

### Autenticación
| Método | Ruta | Protegida | Descripción |
|---|---|---|---|
| POST | `/auth/register` | No | Crear cuenta `{ name, phone, email?, password }` (celular de 9 dígitos o con código de país) |
| POST | `/auth/login` | No | Iniciar sesión `{ identifier, password, remember? }` (`identifier` = celular o correo) → devuelve `token` (30 días con `remember`) |
| POST | `/auth/forgot-password` | No | Envía el enlace de recuperación `{ email }` (misma respuesta exista o no el correo) |
| POST | `/auth/reset-password` | No | Guarda la nueva contraseña `{ token, password }` y cierra las sesiones anteriores |
| POST | `/auth/change-temp-password` | Sí | Reemplaza la clave temporal `{ newPassword }` y quita `mustChangePassword` |
| GET | `/auth/me` | Sí | Datos del usuario de la sesión |
| PUT | `/auth/profile` | Sí | Editar perfil `{ name?, phone?, email? ("" o null para quitarlo), avatar?, avatarColor? }` (avatar = imagen en base64 o `null` para usar la inicial) |
| PUT | `/auth/preferences` | Sí | Avisos `{ notifyDeadline?, notifyOverdue?, notifyPending?, notifyCompleted? }` |
| PUT | `/auth/password` | Sí | Cambiar contraseña `{ currentPassword, newPassword }` |
| DELETE | `/auth/account` | Sí | Eliminar la cuenta y sus tareas `{ password }` |
| POST | `/auth/logout` | Sí | Cerrar sesión |

### Tareas (todas requieren `Authorization: Bearer <token>`)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/tasks` | Listar mis tareas. Filtros: `status`, `category`, `priority`, `search`, `from`, `to` (rango de fecha límite) |
| GET | `/tasks/stats` | Resumen: total, pendientes, completadas, vencidas, % y avance por categoría |
| POST | `/tasks` | Crear `{ title, description?, category?, priority?, dueDate?, dueTime?, favorite?, subtasks?: string[] }` |
| GET | `/tasks/:id` | Ver una tarea |
| PUT | `/tasks/:id` | Editar `{ title?, description?, category?, priority?, dueDate?, dueTime?, status? }` |
| PATCH | `/tasks/:id/status` | Cambiar estado `{ status: "pendiente" \| "completada" }` |
| DELETE | `/tasks/:id` | Eliminar tarea (y sus archivos) |
| PATCH | `/tasks/:id/favorite` | Marcar o quitar favorito `{ favorite }` |
| POST | `/tasks/:id/subtasks` | Agregar subtarea `{ title }` |
| PATCH | `/tasks/:id/subtasks/:subId` | Editar subtarea `{ title?, done? }` |
| DELETE | `/tasks/:id/subtasks/:subId` | Eliminar subtarea |
| POST | `/tasks/:id/attachments` | Subir archivo (`multipart/form-data`, campo `file`) |
| GET | `/tasks/:id/attachments/:attId` | Descargar archivo |
| DELETE | `/tasks/:id/attachments/:attId` | Eliminar archivo |

### Notificaciones (requieren token)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/notifications?today=YYYY-MM-DD` | Genera los avisos pendientes y devuelve los últimos 50 y el número sin leer |
| PATCH | `/notifications/:id/read` | Marcar como leída |
| PATCH | `/notifications/read-all` | Marcar todas como leídas |
| DELETE | `/notifications/:id` | Eliminar un aviso |
| DELETE | `/notifications` | Borrar las leídas |

### Push (requieren token)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/push/key` | Clave pública VAPID y si el servidor tiene push activo |
| POST | `/push/subscribe` | Registra este dispositivo `{ endpoint, keys, timeZone }` |
| POST | `/push/unsubscribe` | Quita el dispositivo `{ endpoint }` |
| POST | `/push/test` | Envía un aviso de prueba a tus dispositivos |

`GET /notifications` ahora acepta `now=HH:MM` (hora local del usuario) para generar los avisos `soon60` y `soon10`.

### Administración (requieren token de un usuario con rol `admin`)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admin/users?search=` | Lista usuarios (filtra por celular o nombre). Nunca incluye el hash de la contraseña |
| POST | `/admin/users/:id/reset-password` | Genera una clave temporal aleatoria, guarda su hash, marca `mustChangePassword: true` y devuelve la clave **una sola vez** |
| PATCH | `/admin/users/:id/status` | Activa o desactiva la cuenta `{ isActive }` |

### Códigos de respuesta
| Código | Significado |
|---|---|
| 200 | OK |
| 201 | Creado |
| 400 | Datos inválidos o contraseña actual incorrecta |
| 401 | No autenticado, sesión expirada o cuenta desactivada |
| 403 | Sin permiso (no es admin) o debe cambiar su clave temporal primero |
| 404 | No encontrado (incluye tareas de otro usuario) |
| 409 | Celular o correo ya registrado |
| 413 | Archivo o imagen demasiado grande |
| 429 | Demasiados intentos de login/registro |
| 500 | Error del servidor |

Valores válidos: `category` = trabajo, personal, estudios, hogar, otros · `priority` = alta, media, baja · `dueDate` = `AAAA-MM-DD` o `null`.

---

## 🔒 Seguridad implementada

- **Hash de contraseñas con bcrypt** (10 rondas de sal). La contraseña nunca se guarda ni se devuelve en texto plano (`select: false` en el modelo). Para cambiar la contraseña o eliminar la cuenta se pide la contraseña actual.
- **JWT**: al iniciar sesión el servidor firma un token con `JWT_SECRET`; el middleware `protect` lo verifica en cada ruta privada.
- **Separación de usuarios**: todas las consultas de tareas filtran por `{ _id, user: <id del token> }`. Si un usuario intenta acceder a la tarea de otro, recibe **404**.
- **Validación doble**: en el frontend (mensajes inmediatos) y en el backend con **Zod** (la que realmente protege).
- **Rutas protegidas en el frontend**: el layout `(app)` redirige al login si no hay sesión; si el token expira, se cierra la sesión automáticamente.
- **Variables de entorno** en `.env` (no se sube al repositorio, ver `.gitignore`).
- **Recuperar contraseña**: el enlace usa un token aleatorio de 32 bytes; en la base de datos solo se guarda su hash SHA-256, vence en 30 minutos y sirve una sola vez. Al restablecer, los JWT emitidos antes dejan de ser válidos. La respuesta no revela si el correo existe y hay un límite de 10 solicitudes cada 15 minutos.
- **Roles**: cada usuario tiene `role` (`user` por defecto o `admin`). Las rutas `/api/admin/*` pasan por `protect` y `requireAdmin`. El rol admin solo se otorga con `npm run make-admin`. Un admin no puede resetear ni desactivar su propia cuenta desde el panel.
- **Clave temporal**: 10 caracteres generados con `crypto.randomInt` (mayúscula, minúscula y número, sin caracteres confusos). Se guarda **solo su hash bcrypt**, se devuelve en texto plano una única vez (con `Cache-Control: no-store`) y cierra las sesiones abiertas del usuario.
- **Cambio obligatorio**: con `mustChangePassword: true` el backend responde **403** a todo excepto `/auth/me`, `/auth/change-temp-password` y `/auth/logout`, así que no basta con saltarse la pantalla en el frontend. La nueva contraseña no puede ser igual a la temporal.
- **Cuentas desactivadas** (`isActive: false`): no pueden iniciar sesión y sus tokens dejan de funcionar al instante, porque `protect` revisa el estado en cada petición. Sus tareas se conservan.
- **Recuperar por WhatsApp**: se usa un enlace gratuito `https://wa.me/<número>?text=...` con el mensaje prellenado; el administrador verifica que el número coincida con el registrado antes de generar la clave. No se usa ninguna API de pago.
- **Archivos**: solo se aceptan extensiones de una lista permitida, máximo 5 MB, y se guardan en **MongoDB GridFS** (no en el disco del servidor, así no se pierden al desplegar). Solo el dueño de la tarea puede descargarlos.
- **Texto con formato seguro**: la negrita y cursiva se guardan como `**texto**` y `*texto*` y se muestran sin insertar HTML, así no hay riesgo de XSS.
- Helmet (cabeceras HTTP seguras), CORS restringido a `CLIENT_URL`, límite de intentos en `/auth`, límite de tamaño del body, mensajes de error sin detalles internos en producción.

---

## 🧪 Cómo verificar que cada usuario ve solo sus tareas

1. Regístrate con el usuario **A** y crea 2 tareas.
2. Cierra sesión, regístrate con el usuario **B** y crea 1 tarea → solo verás la tuya.
3. (Opcional, con Postman/Thunder Client) Con el token de B, haz `GET /api/tasks/<id de una tarea de A>` → responde `404 Tarea no encontrada`.
4. Sin token: `GET /api/tasks` → `401 No autenticado`.

### Probar la recuperación con clave temporal
1. Crea un admin con `npm run make-admin -- <tu celular>` y entra a **Administración**.
2. Busca al usuario B por su celular y pulsa **Clave temporal** → copia la clave (solo se muestra una vez).
3. Inicia sesión como B con esa clave → la app te lleva a **Crea tu nueva contraseña** y no deja abrir el dashboard. Con Postman, `GET /api/tasks` con ese token responde **403**.
4. Guarda la nueva contraseña → entras normalmente. Si **desactivas** a B, su sesión se cierra y no puede volver a entrar.

---

## ☁️ Despliegue en producción (gratis)

### 1. Base de datos — MongoDB Atlas
1. Crea un cluster gratuito (M0).
2. *Database Access* → crea un usuario y contraseña.
3. *Network Access* → agrega `0.0.0.0/0`.
4. Copia la cadena de conexión: `mongodb+srv://usuario:clave@cluster.xxxx.mongodb.net/taskflow`

### 2. Backend — Render (<https://render.com>)
1. Sube el proyecto a GitHub.
2. *New → Web Service* → elige el repositorio.
3. **Root Directory**: `backend`
4. **Build Command**: `npm install --include=dev && npm run build`
5. **Start Command**: `npm start`
6. *Environment*: agrega `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d` y `CLIENT_URL` (la URL de Vercel, la completas en el paso 3).

### 3. Frontend — Vercel (<https://vercel.com>)
1. *Add New → Project* → elige el repositorio.
2. **Root Directory**: `frontend` (Vercel detecta Next.js solo).
3. Variable de entorno: `NEXT_PUBLIC_API_URL=https://tu-backend.onrender.com/api`
4. Deploy. Copia la URL (`https://taskflow-xxx.vercel.app`) y ponla en `CLIENT_URL` del backend en Render (sin `/` al final).

> En el plan gratuito de Render el backend "se duerme" tras 15 min sin uso; la primera petición puede tardar ~50 s.

### Ejecutar en modo producción localmente
```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```

---

## 📦 Entrega en ZIP

Comprime la carpeta `taskflow/` **sin** `node_modules/`, `.next/`, `dist/` ni los archivos `.env` / `.env.local`. Los `package.json` y `.env.example` permiten reinstalar todo con `npm install`.
