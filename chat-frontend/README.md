# Enlace

Cliente web de chat en tiempo real con React 19, Vite, Tailwind CSS 4, Socket.IO y Animate UI. Usa la API REST y el servidor Socket.IO del proyecto hermano [backend](../backend/README.md).

## Inicio local

Requiere Bun y Docker Compose. Desde la raíz del repositorio:

```bash
docker compose up -d
cd backend
cp .env.example .env
```

En PowerShell, puedes usar `Copy-Item .env.example .env`. Edita el archivo local del backend y sustituye `JWT_SECRET` por una clave aleatoria de al menos 32 caracteres. Con la configuración de ejemplo, la API usa el puerto 3100 y acepta el origen `http://localhost:3000`.

```bash
bun install --frozen-lockfile
bun run db:generate
bunx --bun prisma migrate deploy
bun run dev
```

En otra terminal, desde la raíz del repositorio:

```bash
cd chat-frontend
cp .env.example .env.local
bun install --frozen-lockfile
bun run dev
```

Abre [http://localhost:3000](http://localhost:3000). Comprueba el backend en [http://localhost:3100/api/health](http://localhost:3100/api/health). Si cambias el puerto o el dominio del frontend, ajusta también `CLIENT_ORIGIN` en el backend. `VITE_BACKEND_URL` contiene el origen público de la API y de Socket.IO, sin el sufijo `/api`.

```bash
bun run lint
bun run build
```

## Estructura

| Ruta | Responsabilidad |
| --- | --- |
| `src/App.jsx` | Sesión por pestaña en `sessionStorage` y entrada al chat. |
| `src/features/chat/ChatPage.jsx` | Composición de la pantalla del chat. |
| `src/features/chat/useChat.js` | Conversaciones, borradores e historial. |
| `src/features/chat/components/` | Navegación, selector de personas con Animate UI, historial y campo de mensaje. |
| `src/features/chat/useChatSocket.js` | Conexión autenticada, reconexión, eventos y confirmación de envío. |
| `src/shared/api.js` | Solicitudes REST, encabezado Bearer y errores de la API. |
| `src/index.css` | Tailwind, colores, controles y foco compartidos. |
| `src/features/{auth,chat}/` | Estilos del acceso, el chat y el diálogo. |

## Flujo del chat

1. Registra dos cuentas en perfiles independientes del navegador.
2. En la primera sesión, pulsa **+** y elige a la segunda persona. En la otra sesión, pulsa **Actualizar lista** si la conversación aún no aparece.
3. Envía un mensaje desde cada sesión. Se muestran los últimos 30 mensajes guardados al abrir el chat, recargar o recuperar la conexión.

REST maneja el acceso, los usuarios, las conversaciones y el historial. Socket.IO recibe el JWT en `auth.token`, envía con `message:send` y recibe con `message:new`. Los componentes reciben su estado por props desde `ChatPage` y comunican las acciones con callbacks. El cliente combina por ID el historial, los eventos y la confirmación del envío. La confirmación indica que el servidor aceptó el mensaje. Si se pierde, el cliente consulta de nuevo el historial y conserva el borrador para que el usuario pueda verificar qué pasó.

La [matriz de pruebas](docs/pruebas.md) enlaza las capturas de la ejecución local.
