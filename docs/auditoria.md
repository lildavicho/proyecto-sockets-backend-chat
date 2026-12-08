# Auditoría del chat

Verificación local del 1 de diciembre de 2026 con Bun, Express, Socket.IO y PostgreSQL 17 en Docker.

| Hallazgo | Corrección | Verificación |
| --- | --- | --- |
| La búsqueda del selector se limitaba a los primeros 50 usuarios. | El directorio filtra por nombre o correo en PostgreSQL antes de aplicar el límite. | Se encontró una cuenta que quedaba fuera de los primeros 50. |
| La creación simultánea podía duplicar una conversación directa. | Los chats directos sin título se reutilizan dentro de una transacción serializable con reintentos. | Tres solicitudes concurrentes devolvieron el mismo ID. Un chat titulado mantuvo un ID propio. |
| HTTP y Socket.IO repetían parte del flujo de envío. | Ambos transportes llaman a la misma operación para guardar y publicar el mensaje. | Los dos envíos se persistieron, llegaron al destinatario y respetaron la membresía. |
| Se enviaban errores 500 al superar el tamaño permitido en JSON. | Express devuelve HTTP 413 para ese caso. | Se comprobó el código de respuesta en la prueba de autenticación. |
| Faltaban índices para recorrer participantes y páginas del historial. | Una migración agrega el índice por conversación y el índice compuesto de mensajes. | Las migraciones se aplicaron en la base local y en una base vacía. La prueba recorrió dos páginas del historial. |
| El acceso local necesitaba un usuario de prueba con una clave corta. | El acceso por alias se habilita explícitamente en desarrollo y se limita al servidor local. La contraseña se guarda como hash. | Funcionó desde Chromium. El acceso anterior devolvió HTTP 401 en local. La instancia de producción también rechazó el alias y su token con HTTP 401. |

## Pruebas reproducibles

Usa una base de datos PostgreSQL local vacía cuyo nombre empiece por `enlace_audit_`. En `backend`, exporta `DATABASE_URL` apuntando a esa base y aplica las migraciones con `bunx --bun prisma migrate deploy`. Inicia el backend con esa misma configuración en un puerto de prueba.

En una segunda terminal, exporta la misma `DATABASE_URL` y define `CHAT_TEST_URL` con la dirección del backend de prueba, por ejemplo `http://127.0.0.1:3101`. Ejecuta:

```bash
cd backend
bun test test/chat.integration.test.js
```

La suite crea datos de prueba en la base aislada. Verifica registro, login por correo, errores de entrada, directorio, concurrencia, membresía, mensajes REST y Socket.IO, evento de escritura y paginación. El frontend se comprueba con `bun run lint` y `bun run build` desde `chat-frontend`.

Pasaron cuatro casos de integración con 38 comprobaciones. Chromium verificó el favicon, el acceso local, el envío entre dos sesiones, la recuperación tras recargar, la reconexión y la vista móvil.

La ejecución cubrió una instancia por servidor. La distribución de eventos entre réplicas y el rendimiento bajo carga quedan fuera del alcance medido.
