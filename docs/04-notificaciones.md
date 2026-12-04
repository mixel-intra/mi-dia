# 04 · Notificaciones

Una sola campana en el encabezado. Cada aviso es un atajo: lo tocas y te lleva al lugar.

## Tipos

| Tipo | Quién lo recibe | Cuándo nace | Título | Segunda línea | Color | A dónde lleva |
| --- | --- | --- | --- | --- | --- | --- |
| `nudge` | Destinatario | El remitente da un toque | "Diego te dio un toque: esto urge" | Título del pendiente | **Rojo**, icono de campana | Abre la ficha |
| `done` | Remitente | El destinatario pasa a Hecho algo que le mandaste | "Diego terminó un pendiente tuyo" | Título del pendiente | **Verde**, palomita | Enviados, filtro "Hechos", esa persona |
| `new` | Destinatario | Te llega un pendiente | "Ana te envió un pendiente" | Título del pendiente | Normal, iniciales | Abre la ficha |
| `comment` | Destinatario | El remitente escribe en un pendiente que te mandó | «Diego comentó en "Título"» | El mensaje | Normal, iniciales | Abre la ficha |
| `reply` | Remitente | El destinatario escribe en algo que mandaste | «Ana respondió en "Título"» | El mensaje | Normal, iniciales | Enviados, esa persona, con la conversación abierta |
| `status` | Remitente | El destinatario mueve tu pendiente a otra columna (que no sea Hecho) | "Ana pasó un pendiente tuyo a Hoy" | Título del pendiente | Normal, iniciales | Enviados, filtro "Abiertos", esa persona |

## Orden

1. Los toques (rojos).
2. Los terminados (verdes).
3. Todo lo demás.

## Cuándo se da por visto

| Tipo | Se apaga cuando |
| --- | --- |
| `nudge` | El destinatario abre la ficha. La marca "Urge" en la ficha sigue hasta que la mueva de columna. |
| `new` | El destinatario abre la ficha o la mueve de columna. |
| `comment`, `reply` | Se abre la conversación. |
| `status`, `done` | El remitente abre Enviados. |
| Todos | "Marcar todo como visto" en la campana. |

**Falta tu visto bueno (paquete 1, punto 7).** Si el remitente pidió su visto bueno, el aviso de terminado dice «Ana cerró un pendiente tuyo: falta tu visto bueno» (verde, con los terminados) y **no se da por visto**: se queda hasta que responda «Sí, quedó» o «Regresarlo» en Enviados, o hasta que la otra persona la reabra. Al tocarlo abre Enviados en «Hechos», en esa tarea. No es un tipo nuevo: es el aviso `done` con `falta_ok` (lo calcula `mis_avisos()`). Cuando el remitente regresa la ficha, no recibe aviso de su propio movimiento; a la otra persona le llega el del comentario.

## Globo de la campana

- Muestra el total sin ver.
- **Se pone rojo si hay al menos un toque.**
- En modo concentración solo cuenta los toques; lo demás espera.

## Lo que NO genera aviso (decisión tomada)

- Que alguien suba el avance de un pendiente. Se ve en Enviados, pero no suena la campana.
- Que un pendiente llegue a Recibidos del otro y siga ahí: eso sale como consejo al cerrar el día, no como aviso.
- Un cambio de estatus de texto. Se ve en Enviados.

## Para construirlo de verdad

El prototipo calcula los avisos al vuelo, comparando el estado. En el producto conviene:

- Guardar cada aviso como fila (tabla `notifications`), creada por la operación que lo origina.
- Entregar en tiempo real al usuario conectado (websocket, eventos del servidor o el tiempo real de la base de datos).
- No duplicar: un solo aviso `status` vivo por pendiente (se reemplaza si vuelve a cambiar); un solo `comment`/`reply` vivo por pendiente (muestra el último mensaje).
- Fuera de alcance por ahora: notificaciones push del sistema, correo, WhatsApp. Ver `docs/10-pendientes-abiertos.md`.

## Casos de prueba

- Diego da un toque → Eyder: campana roja, el toque primero en la lista.
- Diego termina un pendiente que Eyder le mandó → Eyder: aviso verde, segundo en la lista si hay un toque.
- Ana mueve un pendiente de Recibidos a Hoy → Eyder: "Ana pasó un pendiente tuyo a Hoy".
- Un pendiente recién enviado que sigue en Recibidos no genera aviso `status`.
- Tocar un aviso `done` abre Enviados en "Hechos".
- "Marcar todo como visto" deja la campana en cero y muestra "Estás al día. Nada nuevo."
