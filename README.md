# Enlace

Chat en tiempo real con React, Express, Socket.IO y PostgreSQL. El frontend y el backend se ejecutan por separado, en los puertos 3000 y 3100.

- [Puesta en marcha del backend](backend/README.md)
- [Puesta en marcha del frontend](chat-frontend/README.md)
- [Auditoría y pruebas reproducibles](docs/auditoria.md)
- Informe del backend en [PDF](docs/Informe_Backend_Enlace_David_Mendez.pdf) y [Word](docs/Informe_Backend_Enlace_David_Mendez.docx).
- Informe del frontend en [PDF](docs/Informe_Frontend_Enlace_David_Mendez.pdf) y [Word](docs/Informe_Frontend_Enlace_David_Mendez.docx).

## Abrir en Visual Studio Code

Abre la carpeta raíz con **Archivo → Abrir carpeta** o ejecuta `code .` desde esta carpeta. Usa una terminal para `backend` y otra para `chat-frontend`.

## Estructura

| Ubicación | Responsabilidad |
| --- | --- |
| `backend/src/features/auth` | Registro, inicio de sesión y validación de JWT. |
| `backend/src/features/users` | Directorio autenticado y búsqueda de usuarios. |
| `backend/src/features/chat` | Conversaciones, membresía, historial y eventos Socket.IO. |
| `backend/src/app.js` y `server.js` | Ensamblaje HTTP y conexión del transporte de eventos. |
| `backend/prisma` | Modelo y migraciones versionadas de PostgreSQL. |
| `chat-frontend/src/features/auth` | Formulario y estilos de acceso. |
| `chat-frontend/src/features/chat` | Vista del chat, componentes, estado y acceso a REST y Socket.IO. |
| `chat-frontend/src/shared` | Cliente HTTP y componentes compartidos. |

REST y Socket.IO llaman a la misma operación de envío. La operación valida la membresía, guarda el mensaje y publica el evento a los participantes. El historial se recupera desde PostgreSQL y el cliente combina los mensajes por ID.

## Cuenta local con usuario

El registro por correo exige una contraseña de al menos ocho caracteres. Para habilitar la cuenta de desarrollo, define `LOCAL_DEV_LOGIN=true` en `backend/.env` y `VITE_LOCAL_LOGIN=true` en `chat-frontend/.env.local`. El servidor se enlaza a `127.0.0.1` mientras está habilitada. En producción se rechazan tanto este inicio de sesión como sus tokens.

Desde `backend`, configura `LOCAL_ACCOUNT_PASSWORD` solo para la ejecución de `bun run db:local-account`. El script guarda el hash en PostgreSQL. Acepta el correo previo como argumento opcional para actualizar esa cuenta y conservar su ID, membresías e historial. Reinicia ambos servicios después de cambiar las variables de entorno.
