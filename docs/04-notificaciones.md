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
| Todos | "Marcar todo como leído" en la campana. |

**Quién (9 dic, decisión 190).** El nombre de la primera línea viene de la lista del equipo o, si ahí no está, del que manda la base con el aviso; si no hay ninguno, «Alguien».

**Falta tu visto bueno (paquete 1, punto 7).** Si el remitente pidió su visto bueno, el aviso de terminado dice «Ana cerró un pendiente tuyo: falta tu visto bueno» (verde, con los terminados) y **no se da por visto**: se queda hasta que responda «Sí, quedó» o «Regresarlo» en Enviados, o hasta que la otra persona la reabra. Al tocarlo abre Enviados en «Hechos», en esa tarea. No es un tipo nuevo: es el aviso `done` con `falta_ok` (lo calcula `mis_avisos()`). Cuando el remitente regresa la ficha, no recibe aviso de su propio movimiento; a la otra persona le llega el del comentario.

## Historial: lo leído no desaparece (paquete 1, punto 11)

Antes, un aviso visto dejaba de salir. Ahora se conserva.

- **Nuevo** = su condición sigue viva (no has abierto esa ficha, no has visto ese cambio). **Leído** = ya la viste (la tabla de arriba dice cuándo).
- Arriba van los nuevos, en su orden: **punto azul a la izquierda** (rojo si es un toque) y título en negrita. Una línea fina separa cada aviso.
- El botón dice **«Marcar todo como leído»** y solo sale si hay nuevos.
- Debajo, separado por una línea y el rótulo **«Ya leídas»**: hasta 20, de la más reciente a la más vieja, sin punto, sin color, con iniciales, texto más tenue y su hora («hoy 8:37 a.m.», «ayer 6:05 p.m.», «29 nov»). La hora es la del aviso, en la zona de la persona.
- Tocar una leída lleva al mismo lugar que cuando era nueva. Si el pendiente ya no está: «Ese pendiente ya no está en tu tablero.»
- Sin nada nuevo: «Estás al día. Nada nuevo.» y debajo las leídas.
- Un aviso leído no revive: si su condición vuelve (otro comentario en la misma ficha, otro cambio de columna), nace **otro aviso**, nuevo, y el anterior se queda en «Ya leídas».
- Cada persona guarda 40 avisos a lo mucho: al llegar uno nuevo se borran los leídos más viejos (un aviso nuevo nunca se borra por el tope).
- En concentración no se ve el historial: solo los toques.
- En la base no cambió la tabla: es `notifications.read_at`. `mis_avisos()` regresa los nuevos y hasta 20 leídos, con la columna `leido`. El conector de Claude (`ver_avisos`) sigue dando solo los nuevos.

Lo que se pierde del historial (decisión 136): retirar una enviada o eliminar la ficha borra sus avisos, también los leídos; y un aviso sin ver que es reemplazado por uno más nuevo del mismo pendiente (otro mensaje, otro cambio de columna) no pasa a «Ya leídas».

## Globo de la campana

- Muestra el total de **nuevos**; los leídos no cuentan.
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
- "Marcar todo como leído" deja la campana en cero y muestra "Estás al día. Nada nuevo."
- Con 5 avisos nuevos, "Marcar todo como leído": la cuenta queda en 0 y los 5 aparecen bajo "Ya leídas".
- Abrir un aviso por error y cerrar: sigue estando en "Ya leídas".
- Tocar una leída de una ficha que ya eliminé: "Ese pendiente ya no está en tu tablero."
- 45 avisos leídos de una persona: se guardan 40 y se muestran 20.
