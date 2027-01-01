# Conectar un robot

Un robot escribe en los grupos de Mi día por su cuenta: avisos, reportes, lo que le mande tu sistema.

1. **Créalo.** Configuración → Robots → Nuevo robot. Ponle nombre y avatar, y copia su enlace.
2. **Mételo a un grupo.** Abre el grupo, pica su nombre, «Agregar persona o robot» y elige tu robot.
3. **Mándale mensajes** a su enlace:

```bash
curl -X POST "https://midia.intralabs.ai/api/robot/…" -H "Content-Type: application/json" -d '{"text": "Hola"}'
```

Si tu sistema ya manda a un webhook de Slack (Incoming Webhook), cambia la dirección y listo: entiende `text`, `blocks` y `attachments`. Si hoy usa un bot de Slack con token (`chat.postMessage`), hay que cambiarlo a mandar a este enlace.

- Un salto de renglón (`\n`) se respeta. Las negritas de Slack salen sin asteriscos y una liga `<https://…|texto>` sale como `texto: https://…`. Es texto: todavía no recibe botones, fotos ni archivos.
- Lo de más de 2,000 letras sigue en otro mensaje.
- Escribe en todos los grupos donde esté. Para mandar a uno solo, usa un robot por grupo.
- Solo escribe: no lee el grupo ni contesta.
- El enlace es una llave: quien lo tenga puede escribir como el robot. Si se filtra, elimina el robot y crea otro.

| Contesta | Qué pasó |
| --- | --- |
| `200 ok` | Ya está en el grupo |
| `400` | Falta el texto, o no es JSON |
| `404` | Ese robot no existe o se eliminó |
| `409` | El robot no está en ningún grupo |
| `413` | Pesa más de 200 KB |
| `502` | No se pudo guardar; intenta otra vez |

Por dentro: `src/app/api/robot/[secreto]/route.ts` recibe, `src/lib/robots/mensaje.ts` lo hace texto y `public.robot_escribe` (`*_robots.sql`) lo guarda.
