# Chat en tiempo real (MVC)

Backend de mensajería: API REST (Express 5) + Socket.IO, PostgreSQL y Prisma 7, ejecutado con Bun.

## Requisitos

- Bun
- Docker con Compose
- Postman (opcional)

## Puesta en marcha

Desde la raíz del repositorio:

```bash
docker compose up -d
```

Desde `backend/`:

```bash
cp .env.example .env        # y reemplaza JWT_SECRET (32+ caracteres)
bun install
bun run db:migrate          # aplica migraciones
bun run db:generate         # genera Prisma Client
bun run dev                 # servidor en el puerto de PORT (3100 por defecto)
```

## Prueba del chat en terminal

Registra dos usuarios (`POST /api/auth/register`), crea una conversación
(`POST /api/conversations` con `memberIds`) y abre dos terminales:

```bash
bun run test:chat "TOKEN_JUNIOR" "ID_CONVERSACION"
bun run test:chat "TOKEN_ANA" "ID_CONVERSACION"
```

## API

| Método y ruta | Descripción |
| --- | --- |
| POST /api/auth/register | Crea usuario. 201 con `user` y `token`. |
| POST /api/auth/login | 200 con `user` y `token`. |
| GET /api/users?q= | Búsqueda por nombre o correo. Devuelve hasta 50 coincidencias (requiere token). |
| POST /api/conversations | Crea una conversación con el usuario autenticado. Las conversaciones directas sin título se reutilizan. |
| GET /api/conversations | Conversaciones del usuario. |
| GET /api/conversations/:id/messages?limit&before | Historial paginado. |
| POST /api/conversations/:id/messages | Guarda y emite `message:new`. |
| GET /api/health | Comprueba PostgreSQL. |

Eventos Socket.IO: `message:send` (con callback), `message:new`, `typing:start`, `typing:stop`.
La conexión exige `auth.token`.

Consulta la [auditoría](../docs/auditoria.md) para ejecutar las pruebas de integración.
