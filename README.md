<div align="center">
 
# TaskFlow
 
**Gestor de tareas personal, full stack, instalable como app en iPhone y Android.**
 
Organiza tus pendientes por categoría y prioridad, recibe avisos antes de que venzan y mira tu progreso en un solo lugar.
 
[**Ver demo en vivo**](https://taskflow-frontend-jair-9814.vercel.app)
 
![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat&logo=pwa&logoColor=white)
 
</div>
 
---
 
## Sobre el proyecto
 
TaskFlow es una aplicación web full stack para gestionar tareas personales. Cada persona crea su cuenta y administra **solo sus propias tareas**: las organiza, les pone fecha y hora límite, adjunta archivos, las divide en subtareas y sigue su avance en un panel con estadísticas.
 
Está pensada para usarse desde el celular. Se instala en la pantalla de inicio como una app, se ve a pantalla completa y avisa **1 hora y 10 minutos antes** de que venza una tarea, incluso con la app cerrada.
 
La interfaz es minimalista, con modo claro y oscuro, y está construida sin librerías de componentes: todo el diseño, los íconos, las banderas y los gráficos son propios.
 
## Funcionalidades
 
**Tareas**
- Crear, editar, completar y eliminar tareas, con título, descripción con **negrita** y *cursiva*, categoría, prioridad, fecha y hora límite.
- **Subtareas** con barra de progreso.
- **Adjuntos** (PDF, imágenes, Word, Excel, PowerPoint, TXT y CSV, hasta 5 MB por archivo) guardados en MongoDB GridFS.
- **Favoritos** con estrella y una sección propia.
- Filtros, orden y buscador global con atajo `Ctrl + K`.
 
**Panel y seguimiento**
- Dashboard con total, pendientes, completadas y progreso.
- Gráfico de productividad con selector de **semana, mes o año**.
- **Racha** de días seguidos completando tareas.
- Avance por categoría y próximas fechas límite.
- **Calendario** mensual con arrastrar y soltar para cambiar la fecha de una tarea.
 
**Avisos**
- Notificación **1 hora antes** y alerta **10 minutos antes** de la hora límite, con sonido y vibración.
- Panel de notificaciones: fecha cercana, tareas atrasadas, resumen de pendientes y tarea completada.
- Notificaciones del sistema en iPhone y Android mediante **Web Push**, aunque la app esté cerrada.
- Cada tipo de aviso se puede activar o desactivar en Configuración.
 
**Cuentas y acceso**
- Registro con **número de celular** y selector de país con bandera y prefijo (Perú, Chile, Argentina, México, Colombia y más). El correo es opcional.
- Inicio de sesión con celular o correo, opción **Recordarme** y medidor de fortaleza de contraseña.
- Recuperación de contraseña **por WhatsApp** (enlace `wa.me`, sin costo) o por correo.
- Perfil con foto, edición de datos, cambio de contraseña y eliminación de cuenta.
 
**Administración**
- Panel solo para el rol `admin`: buscar usuarios por celular o nombre, activar o desactivar cuentas y generar una **clave temporal de un solo uso**.
- La persona que entra con una clave temporal queda obligada a crear su propia contraseña antes de usar la app.
 
**App instalable (PWA)**
- Ícono propio, manifiesto y service worker.
- Se instala en la pantalla de inicio de iPhone (iOS 16.4 o superior) y Android.
 
## Arquitectura
 
```mermaid
flowchart LR
    subgraph Cliente
        PWA["Next.js 15 + React 19<br/>PWA con Service Worker"]
    end
 
    subgraph Servidor["API REST · Node.js + Express + TypeScript"]
        MW["Middlewares<br/>Helmet · CORS · Rate limit<br/>JWT · Validación con Zod"]
        CTRL["Controladores"]
        SRV["Servicios<br/>Avisos · Push"]
        CRON["Programador<br/>cada minuto"]
        MW --> CTRL --> SRV
        CRON --> SRV
    end
 
    DB[("MongoDB<br/>Usuarios · Tareas · Avisos<br/>GridFS: adjuntos")]
    PUSH["Servicios Push<br/>Apple · Google · Mozilla"]
 
    PWA -- "HTTPS · JSON · Bearer JWT" --> MW
    CTRL --> DB
    SRV --> DB
    SRV -- "Web Push · VAPID" --> PUSH
    PUSH -. "notificación" .-> PWA
```
 
### Cómo fluye una petición
 
1. El navegador llama a la API con el token JWT en la cabecera `Authorization`.
2. `protect` verifica el token, comprueba que la cuenta siga activa y carga el rol.
3. Zod valida el cuerpo de la petición antes de llegar al controlador.
4. El controlador consulta MongoDB siempre filtrando por el usuario autenticado, así nadie puede ver ni tocar tareas ajenas.
5. Cada minuto, el programador revisa las tareas próximas a vencer según la zona horaria de cada usuario y envía los avisos por Web Push.
 
### Decisiones de diseño
 
- **Fecha y hora como texto local** (`YYYY-MM-DD` y `HH:MM`): evita desfases de zona horaria. "Falta 1 hora" se calcula con la hora del usuario, no con la del servidor.
- **Estado global ligero con Context**: autenticación, tareas, notificaciones y avisos en pantalla, sin librerías de estado.
- **Adjuntos en GridFS**: los archivos viven en la misma base de datos, así el despliegue no necesita un servicio de almacenamiento aparte.
- **Tipos de archivo por extensión**: el servidor decide el tipo MIME a partir de una lista permitida, no a partir de lo que declara el navegador.
- **Notificaciones locales y push a la vez**: con la app abierta se avisa desde el cliente; con la app cerrada, desde el servidor. Ambas usan la misma etiqueta para que el aviso nunca aparezca duplicado.
 
## Seguridad
 
| Medida | Detalle |
|---|---|
| Contraseñas | Cifradas con **bcrypt**; nunca se guardan ni se devuelven en texto plano |
| Sesión | **JWT** con vencimiento; 30 días si se marca Recordarme. Cambiar la contraseña invalida las sesiones anteriores |
| Aislamiento | Cada consulta filtra por el usuario autenticado |
| Roles | `user` y `admin`; las rutas `/api/admin` exigen `requireAdmin`. El rol admin solo se otorga desde el servidor |
| Clave temporal | Aleatoria con `crypto`, guardada con hash, mostrada una sola vez y con cambio obligatorio. El backend bloquea todo lo demás hasta que la cambie |
| Recuperación | Token aleatorio de 32 bytes, solo se guarda su hash, vence a los 30 minutos y es de un solo uso |
| Cuentas | Una cuenta desactivada pierde el acceso en la siguiente petición |
| Validación | Esquemas **Zod** en todas las entradas |
| Cabeceras y abuso | **Helmet**, **CORS** con lista de orígenes y límite de intentos en login y recuperación |
| Secretos | Todo va en variables de entorno; `.env` está en `.gitignore` |
 
## Tecnologías
 
| Capa | Tecnologías |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, CSS propio con variables y modo oscuro |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Base de datos | MongoDB y GridFS |
| Autenticación | bcryptjs, JSON Web Tokens |
| Validación | Zod |
| Notificaciones | Web Push (`web-push`), Service Worker, Web Audio API |
| Correo | Nodemailer (opcional) |
| Despliegue | Vercel (frontend), Render (backend), MongoDB Atlas |
 
El frontend no usa librerías de interfaz: solo `next`, `react` y `react-dom`.
 
## Estructura del repositorio
 
```
taskflow/
├── backend/
│   └── src/
│       ├── config/          # entorno, conexión a MongoDB, GridFS, migraciones
│       ├── controllers/     # auth, tareas, subtareas, adjuntos, avisos, push, admin
│       ├── middlewares/     # autenticación y roles, validación, errores
│       ├── models/          # User, Task, Notification, PushSubscription
│       ├── routes/          # definición de endpoints
│       ├── services/        # generación de avisos y envío push
│       ├── validators/      # esquemas Zod
│       ├── scripts/         # make-admin, generador de claves VAPID
│       └── utils/           # JWT, fechas, teléfonos, correo, serializadores
├── frontend/
│   ├── public/              # manifiesto, service worker e íconos
│   └── src/
│       ├── app/             # rutas: login, registro, dashboard, tareas, calendario...
│       ├── components/      # interfaz reutilizable
│       ├── context/         # sesión, tareas, avisos, mensajes
│       └── lib/             # cliente de la API, validaciones, fechas, avisos, PWA
└── docker-compose.yml       # MongoDB local para desarrollo
```
 
## Empezar
 
### Requisitos
 
- Node.js 18 o superior
- MongoDB local (con Docker) o una cuenta gratuita en MongoDB Atlas
 
### 1. Clonar el repositorio
 
```bash
git clone https://github.com/JairSkilL/taskflow.git
cd taskflow
```
 
### 2. Base de datos
 
```bash
docker compose up -d
```
 
Si usas Atlas, copia su cadena de conexión en `MONGODB_URI`.
 
### 3. Backend
 
```bash
cd backend
cp .env.example .env     # completa los valores
npm install
npm run dev              # http://localhost:4000/api
```
 
### 4. Frontend
 
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev              # http://localhost:3000
```
 
### Variables de entorno
 
**Backend (`backend/.env`)**
 
| Variable | Descripción |
|---|---|
| `MONGODB_URI` | Cadena de conexión a MongoDB |
| `JWT_SECRET` | Clave para firmar tokens (mínimo 32 caracteres aleatorios) |
| `JWT_EXPIRES_IN` / `JWT_REMEMBER_EXPIRES_IN` | Duración de la sesión normal y con "Recordarme" |
| `CLIENT_URL` | Orígenes permitidos por CORS, separados por coma |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Claves para notificaciones push (opcional) |
| `SMTP_*` y `MAIL_FROM` | Correo saliente para recuperar contraseña (opcional) |
 
**Frontend (`frontend/.env.local`)**
 
| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL de la API, terminada en `/api` |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | WhatsApp del administrador, solo dígitos con código de país |
 
### Crear el primer administrador
 
Regístrate desde la web y luego, en `backend`:
 
```bash
npm run make-admin -- 987654321
```
 
### Activar las notificaciones push
 
```bash
npm run vapid
```
 
Copia las tres líneas que muestra en `backend/.env` y reinicia el servidor. La clave privada nunca debe subirse al repositorio.
 
## Instalar TaskFlow en el celular
 
- **iPhone (iOS 16.4 o superior):** abre la web en Safari, toca **Compartir**, luego **Añadir a pantalla de inicio**. Abre TaskFlow desde su ícono y activa los avisos en **Configuración**.
- **Android:** en Chrome, menú **⋮** y luego **Instalar app**, o usa el botón *Instalar TaskFlow* en Configuración.
 
Las notificaciones del sistema requieren que la web se sirva por **HTTPS**.
 
## API REST
 
Base: `/api`. Las rutas marcadas con 🔒 requieren `Authorization: Bearer <token>`.
 
<details>
<summary><b>Autenticación</b></summary>
 
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/register` | Crear cuenta |
| POST | `/auth/login` | Iniciar sesión con celular o correo |
| POST | `/auth/forgot-password` | Pedir enlace de recuperación por correo |
| POST | `/auth/reset-password` | Crear una contraseña nueva con el enlace |
| POST | `/auth/change-temp-password` 🔒 | Reemplazar la clave temporal |
| GET | `/auth/me` 🔒 | Usuario autenticado |
| PUT | `/auth/profile` 🔒 | Editar perfil |
| PUT | `/auth/preferences` 🔒 | Preferencias de avisos |
| PUT | `/auth/password` 🔒 | Cambiar contraseña |
| DELETE | `/auth/account` 🔒 | Eliminar cuenta |
| POST | `/auth/logout` 🔒 | Cerrar sesión |
 
</details>
 
<details>
<summary><b>Tareas</b> 🔒</summary>
 
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/tasks` | Listar y filtrar tareas |
| GET | `/tasks/stats` | Estadísticas del panel |
| POST | `/tasks` | Crear tarea |
| GET | `/tasks/:id` | Ver una tarea |
| PUT | `/tasks/:id` | Editar tarea |
| PATCH | `/tasks/:id/status` | Completar o reabrir |
| PATCH | `/tasks/:id/favorite` | Marcar o quitar favorito |
| DELETE | `/tasks/:id` | Eliminar tarea |
| POST | `/tasks/:id/subtasks` | Agregar subtarea |
| PATCH | `/tasks/:id/subtasks/:subId` | Editar o completar subtarea |
| DELETE | `/tasks/:id/subtasks/:subId` | Eliminar subtarea |
| POST | `/tasks/:id/attachments` | Subir adjunto |
| GET | `/tasks/:id/attachments/:attId` | Descargar adjunto |
| DELETE | `/tasks/:id/attachments/:attId` | Eliminar adjunto |
 
</details>
 
<details>
<summary><b>Notificaciones y push</b> 🔒</summary>
 
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/notifications` | Listar avisos (acepta `today` y `now` con la hora local) |
| PATCH | `/notifications/read-all` | Marcar todos como leídos |
| PATCH | `/notifications/:id/read` | Marcar uno como leído |
| DELETE | `/notifications` | Borrar los leídos |
| DELETE | `/notifications/:id` | Borrar uno |
| GET | `/push/key` | Clave pública VAPID |
| POST | `/push/subscribe` | Registrar un dispositivo |
| POST | `/push/unsubscribe` | Quitar un dispositivo |
| POST | `/push/test` | Enviar un aviso de prueba |
 
</details>
 
<details>
<summary><b>Administración</b> 🔒 solo <code>admin</code></summary>
 
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admin/users?search=` | Listar usuarios por celular o nombre |
| POST | `/admin/users/:id/reset-password` | Generar clave temporal |
| PATCH | `/admin/users/:id/status` | Activar o desactivar cuenta |
 
</details>
 
`GET /api/health` responde el estado del servidor y de la base de datos.
 
## Despliegue
 
| Parte | Servicio | Notas |
|---|---|---|
| Frontend | Vercel | Directorio raíz `frontend`. Variables `NEXT_PUBLIC_*` |
| Backend | Render | Directorio raíz `backend`. Build `npm install && npm run build`, inicio `npm start` |
| Base de datos | MongoDB Atlas | Plan gratuito |
 
Para que los avisos lleguen con la app cerrada, el backend debe estar encendido de forma continua. En el plan gratuito de Render el servicio se duerme tras unos minutos sin visitas.
 
## Ideas a futuro
 
- Tareas recurrentes (diarias, semanales, mensuales).
- Compartir una tarea o una lista con otras personas.
- Etiquetas personalizadas además de las categorías.
- Modo sin conexión con sincronización.
- Pruebas automáticas y despliegue continuo.
 
## Autor
 
**Jair Albornoz** · [@JairSkilL](https://github.com/JairSkilL)
 
Si el proyecto te sirvió o te gustó, déjale una ⭐ al repositorio.
 