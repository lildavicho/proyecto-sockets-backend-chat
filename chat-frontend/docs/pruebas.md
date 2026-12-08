# Pruebas del chat

Verificación local del 24 de noviembre de 2026 con el backend Express y Socket.IO del repositorio y PostgreSQL 17 en Docker. La prueba de extremo a extremo se ejecutó en Chromium. Las comprobaciones de interfaz se repitieron en Chromium, Firefox y WebKit mediante Playwright. Se usaron dos contextos independientes de navegador y una tercera cuenta de prueba para las comprobaciones de acceso.

| Caso | Resultado observado |
| --- | --- |
| Registro y sesión | Se registraron dos cuentas. Una cerró sesión, volvió a entrar y conservó la sesión al recargar su pestaña. |
| Conversación y envío | Se creó la conversación desde el diálogo de Animate UI. Cada persona envió un mensaje y ambas sesiones mostraron una sola copia de cada uno, sin recarga. |
| Persistencia | Una sesión recargó y volvió a abrir la conversación. El historial devolvió los dos mensajes guardados. |
| Reconexión | Con el WebSocket cerrado y el navegador fuera de línea, la otra cuenta envió un mensaje. Al volver a conectarse, la sesión recuperó el mensaje en el chat abierto. |
| Acceso ajeno | GET y POST al historial devolvieron HTTP 403 con la cuenta ajena. |
| Diseño adaptable | El chat se abrió a 320, 390, 720, 768 y 1440 px sin desbordamiento horizontal. El regreso a la lista en móvil devolvió el foco a su encabezado. |
| Teclado y movimiento | Enter abrió el diálogo y enfocó la búsqueda. Tab mantuvo el foco dentro del diálogo y Escape lo devolvió al botón de apertura. Con movimiento reducido, el botón quedó sin transición. |
| Accesibilidad automatizada | axe-core no detectó infracciones en las reglas ejecutadas sobre acceso, registro, diálogo y chat activo en Chromium. |
| Borrador largo y varias líneas | Shift + Enter insertó un salto de línea. Enter envió el texto, conservó el foco y respetó los eventos de composición simulados. Un borrador de 3900 caracteres mantuvo su desplazamiento dentro del campo. |
| Mensaje vacío | Con solo espacios, el botón de envío quedó desactivado. |
| Cruce REST y Socket.IO | Un POST de un participante devolvió HTTP 201 y el mensaje apareció en la otra sesión sin recarga. |
| Calidad del código | `bun run lint` y `bun run build` terminaron correctamente. |

## Capturas

- [Pantalla de ingreso](evidencias/acceso.png)
- [Diálogo de nueva conversación](evidencias/nueva-conversacion.png)
- [Dos sesiones conversando](evidencias/dos-sesiones.png)
- [Historial después de recargar](evidencias/historial-tras-recarga.png)
- [Respuestas HTTP 403](evidencias/acceso-ajeno-403.png)
- [Vista móvil de 390 px](evidencias/chat-movil.png)

La captura de HTTP 403 presenta el código y el cuerpo de las respuestas de la API. Los encabezados de autorización se excluyeron de la captura.
