# 03 · Flujos y pantallas

Los textos entre comillas son los de la interfaz. Úsalos tal cual.

## Mapa de la pantalla principal

```
┌──────────────────────────────────────────────────────────────────────┐
│ domingo, 29 de noviembre                                             │
│ Mi día                 [Enviados] [vista] [campana] [···] [+ Nuevo]  │
│ [Buscar…] [Filtros]  pastillas…                    12 fichas Limpiar │
├───────────────────────────────────────────────────────────┬──────────┤
│ Recibidos  Por hacer +  Hoy +  En revisión +  Hecho +     │  ◯ Hoy   │
│ ┌──────┐   ┌──────┐   ┌──────┐  ┌──────┐     ┌──────┐     │  ◯ Racha │
│ │ficha │   │ficha │   │ficha │  │ficha │     │ficha │     │  ─────   │
│ └──────┘   └──────┘   └──────┘  └──────┘     └──────┘     │  ◯ Envi. │
├───────────────────────────────────────────────────────────┴──────────┤
│                    ◠ 10:00 a.m.  │  [Empezar mi día]                 │
└──────────────────────────────────────────────────────────────────────┘
```

- **Escritorio (760 px o más):** el tablero se desplaza en horizontal dentro de su área y nunca pasa por debajo de la columna derecha. Columnas de 200 px de ancho mínimo.
- **Teléfono:** una columna a la vez con deslizamiento y un selector de columnas arriba. Los anillos van en una tira superior. En el encabezado quedan campana, menú y "Nuevo"; Enviados se abre desde su anillo y el cambio de vista desde el menú.

## Encabezado

| Elemento | Qué hace |
| --- | --- |
| Fecha | Fecha larga en español. En teléfono, corta. |
| Título | "Mi día" |
| Enviados | Abre el panel de Enviados. |
| Vista | Alterna expandida y compacta. Tooltip: "Vista expandida · cambiar a vista compacta". |
| Campana | Abre notificaciones. Globo con el número; rojo si hay un toque. |
| `···` | Menú: cambiar de vista, y en el prototipo las simulaciones y "entrar como". |
| + Nuevo | Abre la ficha para crear con detalle. |

## Columna derecha: tres anillos

| Anillo | Muestra | Al tocarlo |
| --- | --- | --- |
| Hoy | Con plan: "2/4". Sin plan: cuántas terminaste hoy. | Entra o sale del modo concentración. |
| Racha | "3 días" y cinco puntitos de lunes a viernes. Roja con 5 o más. | Nada. |
| Enviados | "1/6": resueltos de lo que mandaste. Punto azul si hay novedades. | Abre el panel de Enviados. |

Una raya separa Racha de Enviados: arriba lo tuyo, abajo lo que depende de otros.

## La ficha en el tablero

De arriba a abajo:
- Palomita (marcar hecho) y título.
- Último estatus, con un icono de flecha (solo en vista expandida).
- Fila de datos: "De Ana" (en Recibidos), etiqueta con punto de color, "Urge", fecha de vencimiento, marca "Hoy" (si está en el plan pero fuera de la columna Hoy), globo de mensajes, iniciales del remitente (fuera de Recibidos).
- Barra de avance con porcentaje, si lo tiene.

## Flujo: abrir una ficha existente

Se abre una hoja. De arriba a abajo:

1. Nombre de la columna con su punto de color, y "Listo" a la derecha.
2. Si te la mandaron: "De Ana Ríos · ayer", chiquito.
3. Título, editable.
4. Si hay toque activo: franja roja "Diego te dio un toque: esto urge."
5. **Último estatus** (texto con su hora) y debajo el campo **"Actualizar estatus"**. Si no hay estatus, un solo campo "Estatus" con el ejemplo "Ej. Ya se facturó; en espera del pago".
6. Barra de **Avance**, solo si la ficha ya tiene avance.
7. **Conversación**, solo si te la mandaron.
8. **"Más detalles"** (cerrado por defecto), en este orden: Notas, Entrega deseada y Mi etiqueta, Repetir (`02` §18), Enviar a, Agregar avance (%), Historial, "Eliminar pendiente". La columna se cambia desde su nombre en el encabezado. Detalle en `02` §17 (paquete 1).

Se guarda al tocar "Listo", al dar Enter en el estatus o al cerrar. No hay botón Guardar.

## Flujo: crear con detalle

Misma hoja, con todo visible y sin "Más detalles". Botones "Cancelar" y "Agregar". Si eliges a alguien en "Para", el botón cambia a "Enviar", se oculta el campo Estado y la ficha va al Recibidos de esa persona. En una ficha propia ya creada, elegir a alguien en "Para" también cambia "Listo" por "Enviar". Al crear, si escribiste algo y cierras sin elegir (clic fuera o Esc), la hoja pregunta: "¿Enviar a Ana Ríos?" o "¿Agregar este pendiente?", con "Enviar" o "Agregar", "Descartar" y "Seguir editando" (decisión 112).

## Flujo: empezar el día

Diálogo con ilustración de amanecer (sol que sube, nubes, pájaros).

- "Buenos días, Eyder"
- Resumen de ayer y de lo que ya traes.
- "Ya traes en Hoy" → fichas marcadas → "Lo que desmarques regresa a Por hacer."
- "Te sugiero agregar" → sugerencias con su motivo.
- "Ver los otros N"
- "Empezar mi día con N" · "Ahora no"

Título, resumen y botones quedan fijos; solo la lista se desplaza, con un desvanecido al final. En pantallas bajas la ilustración se encoge.

## Flujo: cerrar el día

Diálogo con ilustración de anochecer (luna, estrellas).

- "Así te fue hoy, Eyder"
- Marcador con anillo: "2 de 4 de tu plan"
- Cada ficha del plan; las pendientes con "Mañana / Después".
- "Para mañana" → hasta 3 consejos.
- "Cerrar el día" · "Seguir trabajando"

Misma regla: botones fijos, lista desplazable.

## Flujo: Enviados

Panel que entra desde la derecha (en teléfono, desde abajo).

- "Enviados" · "Listo"
- "6 enviados · 1 hecho · 2 sin acomodar"
- Pastillas de personas (selección múltiple).
- "Abiertos · Hechos · Todos"
- Un bloque por persona: iniciales, nombre, "0 de 2 hechos".
- Cada fila: título, "Enviado hace 3 días · sigue sin acomodar", último estatus, barra de avance, estatus a la derecha, globo de mensajes.
- Al abrir una fila: "Conversación con Ana", campo "Escríbele a Ana…" (con el campo vacío, el botón es un micrófono para mandar una nota de voz de hasta 2 minutos; `02` §25), "Dar un toque: esto urge", y si aplica "Retirar y regresarlo a mi tablero".
- Vacío: "Aún no envías nada. Crea un pendiente con el botón Nuevo y elige a quién va en "Para"."
- Con filtro Abiertos y nada abierto: "Nada abierto: todo lo que enviaste ya está hecho."

**Fila abierta (decisión 153).** Arriba el detalle de la ficha: notas, «Entrega 8 dic» y mi etiqueta. La conversación va en su propia caja y solo aparece si ya hay mensajes o al tocar el icono de escribir. Abajo, iconos sin texto: escribirle (si no hay conversación), dar un toque (rojo; no en Hecho; uno por día), retirar (solo en Recibidos) y, a la derecha, eliminar. Cada uno pregunta antes: «¿Darle un toque a Ana? Le avisa que urge.» / «¿Retirarlo y regresarlo a tu tablero?» / «¿Eliminarlo del tablero de Ana?», con «Cancelar» y el botón de la acción.

**Paquete 1, bloque 3** (`02` §19). Dentro de la fila abierta, abajo: a la izquierda «Retirar y regresarlo a mi tablero» (solo en Recibidos) y a la derecha un basurero rojo sin texto, que al tocarlo cambia por «¿Eliminarlo del tablero de Ana?» con «Cancelar» y «Eliminar». Si pedí mi visto bueno y ya la cerraron, debajo va una franja verde: «Ana ya lo cerró. ¿Quedó bien?» con «Regresarlo» y «Sí, quedó». Con Enviados abierto, el aviso inferior se pinta dentro del panel. En la hoja, «Pedir mi visto bueno» va justo debajo de «Para» / «Enviar a» cuando hay otra persona elegida. En la tarjeta, la barra de avance se arrastra y el título se corta a tres líneas.

## Flujo: notificaciones

Ver `docs/04-notificaciones.md`.

## Flujo: Configuración, archivo y buscador (paquete 1, puntos 12 y 13)

- **Cómo se abre.** En escritorio el botón de la esquina es mi foto o mi inicial y abre Configuración directo. En teléfono son los tres puntos y abre un menú corto: mi nombre y puesto (abre Configuración), «Vista» (Expandida, Compacta) y «Configuración».
- **La ventana.** Escritorio: 900 × 640 px a lo mucho, centrada; barra de 248 px con mi foto, nombre y puesto y la lista de secciones (la activa con fondo de acento suave); a la derecha el título, «Listo» y el contenido. Teléfono: hoja inferior al 92 %; primero la lista de secciones y, al tocar una, la sección con su flecha para volver.
- **Secciones.** Perfil (foto con anillo, nombre, «Tu puesto», «¿En qué andas hoy?», «Hoy llevas 1 de 6 · racha de 3 días.»), Etiquetas («Son tuyas. Quien recibe una ficha usa las suyas.», renombrar, color e icono, eliminar con deshacer, «Nueva etiqueta»), Mi día (Archivo: «Lo hecho se guarda solo en el archivo después de:» 3, 7, 14, 30 días o Nunca y «Ver el archivo (N)»; Se repiten: «Ver las tareas que se repiten (N)» o «Todavía no se repite ninguna»; Jornada, solo texto) y Atajos. No hay Habilidades ni Pruebas.
- **Tareas que se repiten.** Lista con título, la frase de la regla y la próxima fecha; el botón de cada una la deja de repetir, con «Deshacer». Las fichas ya creadas se quedan.
- **Archivo.** La caja en el encabezado de Hecho («Archivar lo hecho»). Aviso: «Se archivaron 2. Búscalos con F.» con «Deshacer».
- **Buscador.** F o ⌘K: barra grande arriba, «Buscar un pendiente», con «esc» a la derecha en escritorio. Grupos: «En tu día» (sin texto), «Mi tablero», «Enviados», «Archivo · toca para regresarlo a Hecho». Flechas y Enter eligen. Sin resultados: «Nada con «texto».». Desde «Ver el archivo» abre solo el archivo («Buscar en el archivo»; vacío: «El archivo está vacío.»).
- **Enviados.** Arriba de los filtros, «Buscar en enviados». Cada pendiente es su propia tarjeta; la que tiene la conversación abierta lleva borde de acento.
- **Etiqueta con icono.** En la tarjeta, la marca de la etiqueta es su icono en su color en lugar del punto.

## Cierre del día y cuenta (paquete 1, punto 14)

- **Anillo de Hoy.** La etiqueta dice «Hoy» o, si vas atrás para la hora, «Vas atrás» en naranja.
- **Cortes.** Aviso inferior a las 12:00 y a las 15:00: «Corte de mediodía: llevas 1 de 4. Vas atrás.» / «Vas bien.». Sin botón.
- **Cerrar mi día.** El párrafo bajo el título es el veredicto y la racha (ver `02`, sección 21). Lo demás del diálogo no cambia.
- **Plan cumplido antes de las 17:00.** En el pie, «Plan cumplido · adelantar algo» con el sol; abre el diálogo de empezar con el título «Plan cumplido», sin nada nuevo premarcado y el botón «Agregar a mi día».

## Paquete 2: bienvenida, teléfono, Enviados y ficha

Reglas y textos en `02` §22; capturas en `docs/capturas/paquete-2/`.

- **Bienvenida** (`Bienvenida.tsx`): pantalla completa sobre la foto, con fecha, saludo, hasta tres líneas y una sola entrada en texto, «Ver tablero» (decisión 173). Abajo a la derecha, «Cambiar el fondo». En teléfono, «Desliza hacia arriba». Mientras está, el tablero queda detrás y no recibe foco.
- **Tablero** (`paquete2.css`): la foto desenfocada de fondo; las columnas son una capa suave que se regula en Configuración; el contador de cada columna es un número sin pastilla; las fichas con radio 20 y vidrio más claro; la etiqueta sin pastilla. El pie ya no trae la ayuda de arrastrar (los atajos están en Configuración › Atajos).
- **Teléfono** (`TituloColumna.tsx`): título de la columna a la vista, que abre la lista de columnas y Enviados; puntitos; «+» flotante; menú «···» con el resumen, el día y «Buscar y filtrar».
- **Enviados** (`PanelEnviados.tsx`): resumen con barra, «Te toca» plegable arriba y una sección plegable por persona; cada tarea es una ficha suave.
- **Ficha** (`HojaFicha.tsx`): panel lateral en escritorio; tres datos bajo el título y «Marcar como hecho» abajo.

### Pulido del 5 dic (`02` §23, `pulido.css`)

- **Tablero:** columnas y fichas sin desenfoque; la lista se desvanece al final de su columna.
- **Crear:** al centro en escritorio, igual que su pregunta al salir. En teléfono, una tarjeta arriba de la pantalla: «Cancelar», «Nuevo en …» y «Agregar», el título, «Hoy» o «Por hacer» y «Más detalles», que abre el formulario completo ahí mismo (decisiones 174 y 179).
- **Ficha abierta:** tocar otra tarjeta la cambia.
- **Enviados:** sin rojo en «sin acomodar»; la fila abierta trae los iconos arriba a la derecha y el chat en una sola caja.
- **Configuración › Archivo:** lista, buscador, «Regresar al tablero» y cada cuánto se archiva.
- **Teléfono:** columnas sin marco y alineadas con el título, con la siguiente asomando; icono de Enviados arriba; mi foto con el anillo de hoy, y «Cómo vas» al abrir el menú.
- **Buscar en teléfono:** lupa flotante abajo a la izquierda; abre el buscador a pantalla completa, con «Cancelar». En el menú queda «Filtrar».

## Pie de página

- **Día sin empezar:** reloj + raya + "Empezar mi día".
- **Día empezado, antes de las 17:00:** solo el reloj, centrado.
- **Día empezado, desde las 17:00:** reloj + raya + "Cerrar mi día". La raya y el botón entran deslizándose y el conjunto se vuelve a centrar.
- **Día cerrado:** reloj + raya + "Día cerrado · 2 de 4".
- **Sin pendientes:** "Todo hecho" o "Sin pendientes".
- **En concentración:** a la derecha, "Salir de concentración".

## Estados vacíos y avisos

| Situación | Texto |
| --- | --- |
| Mover de columna | "Movido a Por hacer" + Deshacer |
| Regresar de Hecho | "Regresó a Hoy" |
| Creado pero oculto por filtro | "Agregado, pero el filtro lo oculta" + "Ver todo" |
| Plan listo | "Plan listo: 4 para hoy · 1 regresó a Por hacer" |
| Avance guardado | "Avance: 55%" |
| Retirar un enviado | "Regresó a tu Por hacer" |
| Campana vacía | "Estás al día. Nada nuevo." (debajo, «Ya leídas» si las hay) |
| Campana, botón | "Marcar todo como leído" |
| Campana, rótulo del historial | "Ya leídas" |
| Aviso leído de un pendiente que ya no está | "Ese pendiente ya no está en tu tablero." |
| Campana en concentración | "En concentración solo pasan los toques. 3 avisos te esperan al salir." |

## Accesibilidad

- Todo se puede hacer con teclado: Tab para llegar, Enter o Espacio para abrir, Mayús + flechas para mover, Esc para cerrar.
- Cada movimiento se anuncia a lectores de pantalla ("Título: Hoy, posición 2 de 4").
- Los anillos y el reloj tienen descripción en texto ("Plan de hoy: 2 de 4 hechos, con avance o ya en manos de alguien más", "Son las 10:00 a.m. Va el 31% del día.").
- El color nunca es la única señal: "Urge" lleva texto e icono; lo vencido dice "Venció".
- Con `prefers-reduced-motion` se apagan animaciones y confeti.

Desde el 6 de diciembre (decisión 175), donde este documento dice «Listo» el botón es una palomita con ese nombre.

Desde la tarde del 6 de diciembre (decisiones 183 a 187): «Empezar mi día» no sale en el pie ni en el menú mientras se pule; Esc en el tablero, sin nada abierto, regresa a la bienvenida; en escritorio, la ficha y Enviados ya no llevan la palomita (se sale con clic fuera o Esc) y la ficha se recoge hacia la derecha al cerrar; Enviados tiene, junto al icono de persona, un icono de filtros para mi etiqueta.

Clientes (7 dic, decisión 188; `02` §28): en «Más detalles» de la ficha, después de la entrega y la etiqueta, va «Cliente», una lista con «Ninguno» y los clientes del equipo (no sale si no hay clientes). En la tarjeta, el nombre del cliente va en gris en la fila de datos. Filtros tiene el grupo «Cliente». Configuración tiene la sección «Clientes», solo para quien lleva el catálogo: «Todo el equipo los ve. Solo tú los cambias.», un renglón por cliente (nombre y eliminar) y «Agregar cliente».
