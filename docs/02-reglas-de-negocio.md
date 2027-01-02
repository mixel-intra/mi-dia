# 02 · Reglas de negocio

Cada sección termina con **casos de prueba**. Conviértelos en pruebas automatizadas: son el criterio de "funciona".

Nombres internos de las columnas: `inbox` (Recibidos), `todo` (Por hacer), `doing` (Hoy), `review` (En revisión), `done` (Hecho).

---

## 0. Tiempo y zona horaria

- Cada usuario tiene una zona horaria (IANA). Por defecto, la del espacio de trabajo: `America/Merida`.
- **"Hoy" es la fecha local del usuario.** Plan, cierre, racha, toque diario y "vence hoy" se calculan con esa fecha, no con UTC.
- Los instantes (creado, comentado, hecho) se guardan en UTC. Las fechas de calendario (vence, día del plan, día del toque) se guardan como fecha sin hora.
- **Días hábiles: lunes a viernes.** Sin días festivos por ahora (ver pendientes abiertos).
- **El día va de 6:00 a 19:00.** De 19:00 a 6:00 es de noche: reloj con luna e interfaz en paleta nocturna.
- Saludo por hora local: antes de 12:00 "Buenos días", antes de 19:00 "Buenas tardes", después "Buenas noches".
- Fechas relativas: hoy, ayer, "hace N días". Vencimientos: "Hoy", "Mañana", "Ayer", o "3 dic". Vencido: "Venció ayer" o "Venció 3 dic".

**Casos de prueba**
- Usuario en Mérida a las 23:30 del lunes: un pendiente terminado cuenta para el lunes, aunque en UTC ya sea martes.
- Sábado y domingo no son días hábiles.
- A las 18:59 es de día; a las 19:00 es de noche; a las 5:59 es de noche; a las 6:00 es de día.

---

## 1. Fichas y columnas

- Una ficha vive en una sola columna de un solo tablero, con una posición dentro de la columna.
- Mover una ficha a otra columna registra la fecha local en que entró (`since`). Sirve para "ahí desde hace N días".
- Mover a **Hecho**: guarda de qué columna venía y la fecha en que se terminó.
- Sacar de **Hecho**: borra la fecha de terminado.
- **Palomita en la ficha:** la manda a Hecho, arriba de la columna. Si ya está en Hecho, la regresa a la columna de donde venía; si venía de Recibidos o no se sabe, a Por hacer.
- **Recibidos solo recibe por envío.** No se puede arrastrar ni mover con teclado una ficha hacia Recibidos, salvo regresar una que salió de ahí durante el mismo arrastre. Recibidos no tiene botón "+".
- Cambiar de columna apaga la marca de "nuevo" y la marca "Urge" (ver Toque).
- Cada cambio de columna muestra un aviso con **Deshacer** durante 5 segundos. Deshacer restaura el estado completo anterior.

**Arrastrar**
- Ratón: el arrastre empieza al mover más de 4 px.
- Dedo o lápiz: mantener presionado 220 ms.
- Mientras arrastras: la ficha flota, queda un hueco donde caerá, las demás se recorren, y el tablero se desplaza solo cerca de los bordes.
- Teclado: con una ficha enfocada, Mayús + flechas la mueve; Enter o Espacio la abre.

**Casos de prueba**
- Ficha en Hoy → palomita → queda en Hecho con fecha de hoy. Palomita otra vez → regresa a Hoy.
- Ficha que llegó a Recibidos y se marcó hecha → al desmarcar regresa a Por hacer, no a Recibidos.
- Mayús + flecha izquierda sobre una ficha en Por hacer no hace nada.
- Mover y luego Deshacer deja el tablero idéntico a antes.

---

## 2. Crear

Dos caminos:

- **Rápido:** el "+" del encabezado de una columna abre un campo ahí mismo. Enter guarda, Esc cancela, salir del campo guarda si hay texto. La ficha queda arriba de esa columna.
- **Con detalle:** el botón "Nuevo" abre la ficha completa (paquete 1: título, «Para» y «Más detalles» cerrado; ver §17). Por defecto va a Por hacer.

Reglas:
- El título es obligatorio; se limpian espacios repetidos.
- No hay prioridad (paquete 1, punto 15): la prioridad es el orden de las fichas dentro de su columna.
- Una ficha nueva hereda los filtros activos cuando son únicos (una etiqueta, fecha de hoy), para que no desaparezca al crearse. Si aun así el filtro la oculta, el aviso lo dice y ofrece "Ver todo".
- Crear directamente en Hecho le pone fecha de terminado de hoy.

**Casos de prueba**
- "+" en Hoy, escribir "Llamar al banco", Enter → ficha arriba de Hoy.
- Título vacío → no se crea nada.
- Con filtro "Etiqueta: Ventas" activo, lo creado nace con etiqueta Ventas.

---

## 3. Enviar, Recibidos y Enviados

**Enviar**
- En la ficha, el campo "Para" elige a quién va. Solo aparece en fichas propias (las que nadie te mandó).
- Al enviar: la ficha deja tu tablero y aparece arriba del **Recibidos** del destinatario, marcada como nueva.
- Queda registrado quién la envió y cuándo.
- Si estaba en tu plan del día, sale del plan.
- Una ficha recibida no se puede reenviar a un tercero (ver pendientes abiertos).

**Recibidos (el destinatario)**
- La ficha muestra "De Ana". Al abrirla, bajo el nombre de la columna dice "De Ana Ríos · ayer". Ese dato se conserva aunque la mueva a otra columna.
- El destinatario decide a qué columna la pasa. El remitente no puede moverla.

**Enviados (el remitente)**
- Panel lateral derecho con todo lo que mandó, agrupado por persona. Cada grupo muestra "N de M hechos".
- Cada fila: título, "Enviado hace N días", una nota de estado y el estatus a la derecha.
  - En Recibidos: estatus "Recibido"; nota "aún sin acomodar" (menos de 2 días) o "sigue sin acomodar" (2 días o más, resaltado).
  - En otra columna: estatus con el nombre de la columna; nota "ahí desde ayer".
  - En Hecho: estatus "Hecho"; nota "hecho ayer".
- Muestra también el último estatus que escribió el destinatario y su barra de avance, si los tiene.
- Filtros del panel: por persona (varias a la vez) y por estado. **Por defecto abre en "Abiertos"**; luego "Hechos" y "Todos".
- Encabezado: "6 enviados · 1 hecho · 2 sin acomodar".
- Una fila que cambió de columna desde la última vez que abriste el panel se marca "Cambió".

**Retirar**
- Solo mientras siga en Recibidos del otro: "Retirar y regresarlo a mi tablero". Vuelve a tu Por hacer, sin remitente.

**Casos de prueba**
- Eyder envía a Ana → desaparece del tablero de Eyder, aparece primera en Recibidos de Ana con "De Eyder".
- Ana la pasa a Hoy → Eyder ve estatus "Hoy" y "ahí desde hoy".
- Ana ya la movió → Eyder no ve el botón de retirar.
- Enviado hace 3 días y sigue en Recibidos → nota "sigue sin acomodar".

---

## 4. Conversación

- Existe solo en fichas enviadas, entre remitente y destinatario.
- El remitente escribe desde Enviados (abriendo la fila). El destinatario, desde la ficha.
- La conversación muestra los últimos mensajes con altura limitada (4 o 5) y un botón para abrirla completa.
- Lo no leído se cuenta por persona. Abrir la conversación la marca como leída.
- La ficha muestra un globo con el número de mensajes; resaltado cuando hay sin leer.

**Casos de prueba**
- Ana escribe → Eyder tiene 1 sin leer en esa fila → la abre → 0.
- Los mensajes propios nunca cuentan como no leídos.

---

## 5. El toque ("esto urge")

- En Enviados, al abrir una fila que no está en Hecho: botón "Dar un toque: esto urge".
- **Uno por pendiente por día** (fecha local del remitente). Después el botón dice "Toque enviado hoy" y queda deshabilitado. El servidor debe rechazar un segundo.
- Deja una línea en la conversación: "Diste un toque: esto urge · hoy 9:46 a.m." (el otro lee "Eyder dio un toque: esto urge"). Esa línea **no cuenta como mensaje**: no suma al globo ni a no leídos.
- Al destinatario:
  - Le llega una notificación roja, hasta arriba de la campana, y la campana se pone roja.
  - La ficha muestra "Urge" en rojo y, al abrirla, una franja roja "Eyder te dio un toque: esto urge."
- La notificación se da por vista cuando abre la ficha.
- **La marca "Urge" se queda hasta que la ficha cambie de columna.**
- En Enviados, la fila muestra "· Toque hoy" en rojo mientras siga activa.

**Casos de prueba**
- Dos toques el mismo día al mismo pendiente → solo uno se registra, una sola línea en la conversación.
- Toque el lunes, otro el martes → permitido.
- El destinatario abre la ficha → la notificación desaparece, "Urge" sigue.
- El destinatario la mueve a Hoy → "Urge" desaparece.
- No se puede dar toque a un pendiente en Hecho.

---

## 6. Último estatus e historial

- Cada ficha tiene un estatus de texto libre ("Ya cayó el pago; falta el complemento"). El título no cambia.
- Al abrir una ficha con estatus: se ve el estatus actual como texto, con su hora, y debajo un campo vacío "Actualizar estatus". Escribir y Enter lo reemplaza.
- Sin estatus: un solo campo "Estatus".
- Cada estatus nuevo se agrega al historial con hora y columna. El historial está en "Más detalles".
- No se puede dejar en blanco, solo reemplazar.
- En el tablero, la vista expandida muestra el último estatus en la ficha; la compacta no.

**Casos de prueba**
- Estatus "A" → actualizar a "B" → la ficha muestra "B"; historial: A, B.
- Guardar con el campo vacío no cambia nada.

---

## 7. Avance (opcional)

- Para pendientes que no se terminan en un día. Por defecto una ficha no tiene avance.
- Se activa en "Más detalles" → "Agregar avance (%)". Una vez activo, la barra vive arriba, junto al estatus. "Quitar" lo elimina.
- De 0 a 100. Mientras arrastras sube de uno en uno; al soltar se acomoda al múltiplo de 5 más cercano. Con teclado va de 5 en 5 (decisión 86). Se guarda siempre en múltiplos de 5.
- Solo lo mueve quien tiene la ficha. El remitente lo ve en Enviados.
- La ficha muestra una barra verde delgada con el porcentaje (no en Hecho).
- Cada cambio queda en el historial: "Avance 55%".
- **Subir el avance cuenta como haber trabajado el pendiente ese día** (ver secciones 9 y 11). Bajarlo no. Agregar la barra en 0% tampoco: cuenta de nada a 5% o más (decisión 82).
- **Llegar a 100% manda la ficha a Hecho**, con celebración y Deshacer.

**Casos de prueba**
- 40% → 55%: historial "Avance 55%"; cuenta como avanzado hoy.
- 55% → 40%: se guarda, pero no cuenta como avanzado hoy.
- Soltar en 37% → queda 35%. Soltar en 38% → 40%.
- 100% → la ficha pasa a Hecho.
- Sin avance → agregar la barra y dejarla en 0%: no cuenta como avanzado hoy. A 5%: sí.

---

## 8. Empezar el día

- **Una vez al día.** La primera vez que entras en el día, si no hay plan y hay pendientes, se abre solo.
- Si eliges "Ahora no": abajo, junto al reloj, queda el botón **"Empezar mi día"** hasta que lo empieces. A cualquier hora.
- Sin pendientes no hay nada que planear: no aparece.

**Qué muestra**
1. Saludo y resumen: "Ayer planeaste 3 y cerraste 2. Ya traes 4 en Hoy. Decide qué sigue y qué agregas: lo marcado es el total de tu día."
2. **"Ya traes en Hoy":** las fichas de la columna Hoy, marcadas. "Lo que desmarques regresa a Por hacer."
3. **"Te sugiero agregar":** candidatos del resto del tablero, ordenados por puntaje.
4. "Ver los otros N": lo demás.
5. Botón "Empezar mi día con N" (N = total marcado) y "Ahora no", siempre a la vista. Solo la lista se desplaza.

**Puntaje de candidatos** (el motivo es el texto bajo cada ficha)

| Puntaje | Condición | Motivo |
| --- | --- | --- |
| 100 | La dejaste para hoy al cerrar el día anterior | "Lo dejaste para hoy" |
| 90 | Vencida | "Venció ayer" |
| 80 | Vence hoy | "Vence hoy" |
| 70 | Está en Recibidos | "Te lo envió Ana ayer" |
| 60 | Lleva 4 días o más en Hoy o En revisión | "Lleva 5 días en Hoy sin cerrarse" / "4 días en En revisión" |
| 55 | Lleva 7 días o más en Por hacer | "8 días sin moverse" |
| 30 | Vence mañana | "Vence mañana" |
| 0 | Nada de lo anterior | nombre de la columna |

Se aplica la primera condición que se cumpla, en ese orden. Las de Hecho no participan.

**Cuántas sugerencias y cuántas premarcadas**
- Número objetivo `n`: 3 por defecto. Si hay un día anterior cerrado: si cerraste todo lo planeado, el mismo número; si no, lo que cerraste + 1 (mínimo 2). Siempre entre 1 y 5.
- Se muestran como sugerencia las de puntaje mayor a 0, hasta `max(3, 6 − las que ya traes en Hoy)`.
- Se premarcan sugerencias solo para completar `n`: `max(0, n − las que ya traes en Hoy)`.
- Con más de 5 marcadas: "Más de 5 suele ser demasiado para un solo día."
- Con cero marcadas el botón dice "Elige al menos uno" y está deshabilitado.

**Al confirmar**
- Lo marcado que estaba en Recibidos o Por hacer **brinca a Hoy** (al final de la columna).
- Lo marcado que estaba en En revisión se queda ahí, con la marca "Hoy".
- Lo desmarcado que estaba en Hoy **regresa a Por hacer** (arriba).
- Se guarda el plan del día con las fichas elegidas. Se borra la lista de "dejadas para hoy".
- Aviso: "Plan listo: 4 para hoy · 1 regresó a Por hacer".

**Casos de prueba**
- 4 fichas en Hoy, `n` = 3 → 4 marcadas arriba, 0 sugerencias premarcadas, botón "Empezar mi día con 4".
- 1 ficha en Hoy, `n` = 3 → se premarcan las 2 sugerencias de mayor puntaje.
- Desmarcar una de Hoy y confirmar → esa ficha queda en Por hacer.
- Marcar una de Recibidos y confirmar → queda en Hoy, sin marca de nueva.
- Ayer planeó 4 y cerró 1 → `n` = 2. Planeó 3 y cerró 3 → `n` = 3.
- "Ahora no" → sin plan; el botón "Empezar mi día" sigue abajo; no se vuelve a abrir solo ese día.

---

## 9. Cómo cuenta el día

- Con plan: el anillo "Hoy" muestra `hechas o avanzadas / planeadas`.
- **Una ficha del plan cuenta si está en Hecho o si su avance subió hoy.**
- Sin plan: el anillo muestra cuántas terminaste hoy.
- "Fuera del plan": lo que terminaste hoy que no estaba en el plan.
- Los números se calculan sobre todo el tablero, no sobre lo filtrado.

**Casos de prueba**
- Plan de 4, una terminada y a otra le subió el avance → 2/4.
- Plan de 4, terminó 4 del plan y 1 que no estaba → 4/4 y 1 fuera del plan.

---

## 10. Cerrar el día

- El botón **"Cerrar mi día" aparece a partir de las 17:00 hora local**, y solo si el día se empezó. Antes de esa hora el reloj queda solo y centrado.
- Si el día no se empezó, nunca aparece "Cerrar mi día": aparece "Empezar mi día".
- Una vez cerrado: "Día cerrado · 2 de 4". No se vuelve a abrir ese día.

**Qué muestra**
1. "Así te fue hoy, Eyder" y una línea según el resultado:
   - Todo cerrado: "Cerraste todo lo que te propusiste."
   - Algo cerrado: "Avanzaste. Veamos qué quedó y qué haces con ello."
   - Nada: "Hoy no salió, y pasa. Lo que cuenta es cómo acomodas mañana."
   - (Paquete 1, punto 14: estas frases se sustituyeron por el veredicto de la sección 21.)
2. Marcador: "2 de 4 de tu plan · y 1 más fuera del plan".
3. Cada ficha del plan. Las no terminadas tienen dos opciones: **Mañana** (por defecto) o **Después**. Si tienen avance: "· 55% (avanzó hoy)".
4. "Para mañana": hasta 3 consejos.
5. "Cerrar el día" y "Seguir trabajando", siempre a la vista.

**Al confirmar**
- Las marcadas "Mañana" quedan como "dejadas para hoy": mañana salen primero, con puntaje 100.
- Se guarda el resumen del día: planeadas, cerradas, fuera del plan.
- Si cerraste todo el plan: confeti grande.
- Aviso: "Día cerrado. Descansa."

**Consejos** (en este orden, máximo 3)
1. Siempre uno sobre el plan:
   - Todo cerrado: "Cerraste todo lo que te propusiste. Mañana repite la dosis o súbele a N+1 si traes aire." (sin la segunda parte si ya eran 5).
   - La mitad o más: "Te quedaste a N de cerrar el plan. Mañana empieza por lo que quedó, antes que cualquier otra cosa."
   - Menos de la mitad: "Planeaste N y cerraste M. Mañana elige M+1: pesa más cerrar todo lo planeado que planear mucho."
2. Si algo lleva 4 días o más en Hoy o En revisión (el más viejo): «"Título" lleva N días en tu Hoy. Pártelo en un paso que sí puedas cerrar mañana.»
3. Si algo que mandaste lleva 2 días o más en Recibidos del otro (el más viejo): «Ana no ha revisado "Título" desde hace N días. Vale un mensaje.»
4. Si tienes fichas en Recibidos: "Tienes N en Recibidos sin acomodar. Decide temprano: lo haces, lo agendas o lo regresas."
5. Si cerraste algo fuera del plan: "Además cerraste N fuera del plan. Si eran urgentes, bien; si no, te jalaron de lo importante."
6. Racha de 3 o más: "Llevas N días seguidos cerrando algo. Esa constancia vale más que un día heroico."

**Casos de prueba**
- Día empezado, 16:59 → no hay botón. 17:00 → aparece.
- Día sin empezar, 20:00 → "Empezar mi día", nunca "Cerrar mi día".
- Cerrar con 2 pendientes en "Mañana" → al día siguiente salen primero con "Lo dejaste para hoy".
- Plan de 4, cerró 1 → consejo "Planeaste 4 y cerraste 1. Mañana elige 2…".

---

## 11. Racha

> **Cambio del 4 dic (decisión 149).** La racha cuenta los días hábiles seguidos en que **cerraste tu día**, no los días con actividad. Donde abajo dice «actividad», léase «día cerrado»: terminar algo o subir un avance ya no la mueve. Casos: cerré lunes y miércoles, martes no → el miércoles la racha es 1; cerré jueves, viernes y lunes, hoy martes sin cerrar → 3, y al cerrar hoy, 4.


- Cuenta **días hábiles seguidos** en que terminaste algo **o** subiste el avance de algo.
- Los fines de semana no suman ni rompen.
- Si hoy es día hábil y aún no haces nada, hoy no rompe la racha: se cuenta desde el día hábil anterior.
- **Siempre 5 puntitos** (lunes a viernes de la semana en curso); se encienden los días con actividad.
- **Sigue contando después de 5:** 6 días, 7 días, 10 días.
- **Con 5 o más se pone roja** y los cinco puntitos quedan encendidos. No dice "semana completa".
- Al llegar a 5 por primera vez: confeti grande y "5 días en racha".

**Casos de prueba**
- Actividad jueves, viernes y lunes; hoy martes sin actividad → racha 3.
- Actividad lunes y miércoles, martes no → el miércoles la racha es 1.
- Viernes con actividad, sábado y domingo sin nada, lunes con actividad → racha 2.
- Racha 7 → "7 días", roja, 5 puntitos encendidos.

---

## 12. Celebraciones

| Evento | Qué pasa | Texto |
| --- | --- | --- |
| Marcar una ficha como hecha | Confeti chico desde la palomita | "Marcado como hecho" |
| Terminar la última del plan | Confeti grande en toda la pantalla | "Plan de hoy cumplido" |
| Cumplir el plan subiendo un avance | Confeti grande | "Plan de hoy cumplido" |
| Dejar el tablero sin pendientes | Confeti grande | "Todo hecho. Tablero limpio." |
| Llegar a 5 días de racha | Confeti grande | "5 días en racha" |
| Cerrar el día con todo el plan cumplido | Confeti grande | "Día cerrado. Descansa." |

- Con `prefers-reduced-motion` no hay confeti.
- En teléfono, vibración corta al marcar hecho; más larga en las grandes.

---

## 13. Modo concentración

- Se activa tocando el anillo "Hoy". Se sale con el mismo anillo, con Esc o con "Salir de concentración" abajo.
- Solo se ve la columna Hoy, centrada. Se ocultan las demás columnas, los filtros y el selector de columnas del teléfono.
- **La campana solo deja pasar los toques.** Lo demás se guarda; la campana dice cuántos avisos esperan al salir.
- Sin temporizador, sin pomodoro, sin tocar el calendario.
- No se guarda entre sesiones: al recargar, sale.

**Casos de prueba**
- 4 avisos normales y 1 toque → en concentración la campana muestra 1, roja.
- Al salir → vuelve a mostrar 5.

---

## 14. Búsqueda y filtros

- Búsqueda por texto en título, notas, etiqueta y nombre del remitente; ignora acentos y mayúsculas.
- Grupos: **Enviado por** (cada persona y "Propios"), **Fecha** (Mi plan de hoy, Vencidos, Hoy, Próximos 7 días, Sin fecha), **Etiqueta** (las mías; el grupo no sale si no tengo ninguna).
- Varios valores en un grupo: cualquiera de ellos. Entre grupos: todos deben cumplirse.
- Cada valor elegido se vuelve una pastilla que se quita con un toque. "Limpiar" quita todo. Se muestra cuántas fichas quedan.
- Los filtros no afectan los anillos ni los conteos del día.
- No se guardan entre sesiones.

**Casos de prueba**
- Etiqueta "Ventas" + "Marketing" → fichas de cualquiera de las dos.
- Etiqueta "Ventas" + Fecha "Vencidos" → solo las que cumplen ambas.
- Buscar "facturacion" encuentra "Facturación".

---

## 15. Vista expandida y compacta

- Un icono junto a los tres puntos alterna; al pasar el cursor dice a cuál cambia. En teléfono vive en el menú.
- Se guarda como preferencia del usuario.
- **Expandida:** título, último estatus, etiqueta, fecha, remitente, mensajes, avance.
- **Compacta:** título y solo lo que pide actuar: de quién viene (en Recibidos), "Urge", vence hoy o ya venció, mensajes sin leer, y la barra de avance. Una ficha sin nada de eso queda en puro título.

---

## 16. Reloj y cielo

- El reloj es un medio círculo: el sol recorre el arco de 6:00 a 19:00. De noche, una luna y estrellas.
- Posición en el día: `f = (minutos − 360) / 780`, entre 0 y 1.
- El color del sol y del fondo dependen de `f`. Tablas en `design/sky.json`; el detalle está en `docs/06-diseno.md`.
- Se actualiza cada 30 segundos.

---

## 17. Paquete 1, bloque 1: la ficha a dieta y «Mi etiqueta»

Viene de `REQUERIMIENTOS-paquete-1.md` y `prototipo-paquete-1.html` (puntos 15, 1, 2, 3, 4 y 5), que para estos puntos mandan sobre `prototype/index.html` (decisión 123).

**La ficha (punto 1).** Encabezado con el nombre de la columna y «Listo»; «De Ana Ríos · ayer» si te la enviaron; título; **Estatus**; conversación si es enviada o recibida; «Más detalles», cerrado. Dentro, en orden: Notas, **Entrega deseada** y **Mi etiqueta** lado a lado, **Enviar a** (no sale si te la enviaron), «Agregar avance (%)» si no tiene, Historial plegado («Historial (N)») y «Eliminar pendiente». Ya no hay renglón Estado ni prioridad. «Más detalles» e Historial abren creciendo (340 ms) y cierran encogiéndose (220 ms), curva `cubic-bezier(.2,.8,.2,1)`; con «reducir movimiento», de golpe.

**La columna se cambia desde el nombre (punto 2).** El nombre es un botón: abre debajo el selector de columna. Al elegir, cambian nombre y color y el selector se esconde solo 160 ms después. Se aplica al dar «Listo». Si elegiste enviar la ficha, el botón se desactiva y pierde la flechita.

**Ficha nueva (punto 3).** «Cancelar», «Nuevo en Por hacer», «Agregar»; Título; **Para** (por defecto «Mí»), fuera de «Más detalles»; sin Estatus. Si «Para» es otra persona, el botón dice «Enviar». «Nuevo» y la tecla N crean en Por hacer; el «+» de cada columna crea ahí mismo, con el renglón rápido de siempre.

**Entrega deseada (punto 4).** Solo cambia el nombre del campo de la ficha. En tarjetas, filtros y avisos sigue «Vence hoy», «Venció ayer».

**Mi etiqueta (punto 5).** Las etiquetas son de cada persona: nadie ve las de otro y al enviar una ficha la etiqueta no viaja (quien la recibe pone la suya). Campo de texto con sugerencias que abre hacia arriba; si lo escrito no existe, «Crear «texto»». Enter elige (no cierra la ficha). Lo que quede escrito al cerrar también se guarda. Una «×» la quita. Nombre de 24 letras a lo mucho, sin repetir (sin importar mayúsculas ni acentos). La nueva recibe el siguiente color de la paleta de 6. Todos empiezan sin etiquetas (decisión 125).

**Sin prioridad (punto 15).** Fuera de la ficha, la tarjeta, el filtro, las sugerencias de «Empezar mi día» y el conector de Claude. El dato se queda en la base, sin uso.

Casos de prueba (en `e2e/configuracion.escritorio.spec.ts`, `etiquetas.test.ts` y `supabase/pruebas/mi-etiqueta.test.ts`):
- Abrir cualquier ficha: no se ve Estado, ni prioridad, ni notas hasta tocar «Más detalles».
- Tocar «Más detalles»: se despliega con animación; con «reducir movimiento», sin ella.
- Tocar el nombre de la columna, elegir «Hoy»: el encabezado dice «Hoy», el selector se esconde y al dar «Listo» la ficha está en Hoy.
- Elegir a alguien en «Enviar a»: el botón de la columna queda desactivado.
- «Nuevo»: Título, Para y «Más detalles» cerrado; sin Estatus. Con «Para» = Ana, el botón dice «Enviar».
- Escribir «Clientes» en Mi etiqueta sin tenerla: sale «Crear «Clientes»»; Enter la crea y la pone. Escribir «clientes» después: propone la misma, no otra.
- Escribir una etiqueta y dar «Listo» sin confirmar: queda guardada.
- La «×» quita la etiqueta de la ficha; la etiqueta sigue en mi lista.
- Ana le pone «Ventas» a una ficha y me la envía: yo la veo sin etiqueta; la mía no la ve Ana.
- Nadie puede leer, usar ni cambiar etiquetas de otra persona (base).

---

## 18. Paquete 1, bloque 2: Repetir

Viene del punto 6 de `REQUERIMIENTOS-paquete-1.md`. Las reglas puras están en `src/lib/tablero/repetir.ts`.

> **Revisión del 4 dic (decisión 146).** El selector ya no trae opciones rápidas ni «Personalizado»: dice No se repite · Diario · Semanal · Mensual, y los controles de cada una se abren debajo (arrancan en el día ancla). Mensual: «El día [1 a 31]», «El [primer, segundo, tercer, cuarto, último] [día de la semana]» o «El último día hábil». Con un día fijo, el interruptor «Si cae en sábado o domingo, pasarlo al lunes»: ese mes toca el lunes siguiente y no el fin de semana (texto: «Cada mes, el día 1 (o el lunes, si cae en fin de semana)»). El día 31 en un mes más corto es su último día. Casos: el 1 de agosto de 2027 es domingo → toca el lunes 2; el 1 de mayo de 2027 es sábado → toca el lunes 3; día 31 → 28 de febrero y 30 de abril. **Y después (decisión 150):** Mensual es una vez al mes (sin «cada N meses») y solo ofrece el día fijo, en una cuadrícula del 1 al 31; «Cada» en Diario y Semanal se cambia con − y +. Lo que sigue describe lo anterior donde lo contradiga.

**Lo que ve la persona.** Un selector «Repetir» dentro de «Más detalles» (después de Entrega deseada y Mi etiqueta), también al crear y en una ficha recibida. Las opciones se nombran con el día ancla (**la Entrega deseada si tiene; si no, hoy**): No se repite · Cada día · De lunes a viernes · Cada semana, el *sábado* · Cada mes, el día *5* · Cada mes, el *primer sábado* (en la quinta semana: «el último sábado») · Personalizado…. Al cambiar la Entrega deseada se vuelven a nombrar.

**Personalizado** se abre ahí mismo, con un deslizamiento corto (280 ms; sin él con «reducir movimiento»): «Cada [1 a 30] [día | semana | mes]», en plural con más de 1. Semana: siete botones L M M J V S D, varios a la vez, siempre queda al menos uno; al entrar desde «No se repite», el del día ancla. Mes: «El día 5», «El primer sábado», «El último día hábil». Día: interruptor «Solo de lunes a viernes».

Con regla, debajo va la frase completa: «Se crea sola en Hoy: cada 2 semanas, lunes y sábado. Próxima: mañana.»

**Cómo funciona.**
- La regla es de la persona (`recurrences`); la ficha solo dice de cuál es (`task_recurrences`, una por persona y ficha). Al enviar la ficha la regla no viaja: sigue siendo de quien la puso.
- Un día «toca» si: `day`, no es sábado ni domingo cuando es solo días hábiles, y con n > 1 los días desde la fecha ancla son múltiplo de n; `week`, el día de la semana está entre los marcados, y con n > 1 las semanas (de lunes a lunes) desde la del ancla son múltiplo de n; `month`, con n > 1 los meses desde el ancla son múltiplo de n, y el día cumple (día del mes, n-ésimo o último día de la semana, o último día hábil).
- **Al abrir la app o al cambiar de día**, por cada regla que toca hoy y no se ha revisado hoy se crea una ficha arriba de **Hoy** con el título, las notas y la etiqueta de la regla, y en su historial «Creada sola: cada sábado». **Si la ficha anterior de esa regla sigue abierta en mi tablero (fuera de Hecho), no se crea otra.** Un día que no se abrió la app no se repone después.
- Guardar una ficha con Repetir crea o actualiza su regla (título, notas y etiqueta se copian de la ficha) y ese día ya cuenta como revisado. «No se repite» borra la regla; las fichas se quedan.
- Si la regla no cambió, conserva su fecha ancla aunque se guarde otro día (decisión 129).
- La tarjeta de una ficha que se repite (fuera de Hecho) lleva un icono chico de repetir.
- La lista «Ver las tareas que se repiten» llega con Configuración (bloque 5). Mientras, una regla se quita desde cualquiera de sus fichas.

**Textos de la regla.** «Cada día» · «De lunes a viernes» · «Cada 3 días» · «Cada 3 días hábiles» · «Cada sábado» · «Cada lunes y jueves» · «Cada 2 semanas, lunes y sábado» (lunes a viernes cada semana: «De lunes a viernes») · «Cada mes, el día 5» · «Cada mes, el primer sábado» · «Cada 2 meses, el último día hábil».

Casos de prueba (`repetir.test.ts`, `supabase/pruebas/repetir.test.ts`, `e2e/configuracion.escritorio.spec.ts`):
- Ficha con Entrega deseada el sábado 5 de diciembre de 2026: «Cada semana, el sábado», «Cada mes, el día 5», «Cada mes, el primer sábado».
- Personalizado, cada 2 semanas, L y S: «Se crea sola en Hoy: cada 2 semanas, lunes y sábado.»
- Personalizado, cada 2 meses, «El último día hábil»: «…cada 2 meses, el último día hábil. Próxima: 31 dic.»
- Guardar, cerrar y reabrir la ficha: Repetir muestra lo mismo que se guardó.
- Regla «Cada día» con la ficha de ayer todavía abierta: hoy no se crea otra; ya en Hecho, sí.
- Dos pestañas abiertas el mismo día: se crea una sola.
- Recién guardada: no crea otra ficha ese mismo día.
- Nadie ve, cambia ni corre la regla de otra persona.

Fuera de este paquete: hora y duración en la repetición, y «repetir después de completarla».

## 19. Paquete 1, bloque 3: Enviados y tarjetas

Viene de los puntos 7 a 10 de `REQUERIMIENTOS-paquete-1.md`. Reglas puras en `src/lib/tablero/delegar.ts` (visto bueno) y `reglas.ts` (avance); en la base, `*_enviados_y_tarjetas.sql`.

### Visto bueno, solo al enviar (punto 7)

- El interruptor **«Pedir mi visto bueno»** («Cuando lo cierren, tú confirmas que quedó.») solo aparece cuando hay otra persona elegida en «Para» o «Enviar a», justo debajo de ese campo. Al regresar a «Mí» o «Nadie» desaparece y se apaga. Una ficha recibida no lo tiene.
- Cuando la otra persona la pasa a Hecho, a quien la envió le llega el aviso verde «Ana cerró un pendiente tuyo: falta tu visto bueno». **Se queda hasta que responda**: ni «Marcar todo como visto» ni abrir Enviados lo quitan.
- Al tocarlo se abre Enviados en «Hechos», en esa tarea, con «Ana ya lo cerró. ¿Quedó bien?»:
  - **Sí, quedó**: se marca, el aviso se va y en el historial de la ficha queda «Eyder dio el visto bueno». Aviso «Visto bueno dado» con «Deshacer».
  - **Regresarlo**: vuelve arriba de la columna Hoy de la otra persona con el comentario «Te lo regreso: todavía le falta.». Aviso «Regresó a Hoy de Ana» con «Deshacer». El visto bueno sigue pedido: al cerrarla otra vez se pregunta de nuevo.
- Solo responde quien la envió, solo si lo pidió, solo con la ficha en Hecho y una sola vez. Si la otra persona la reabre antes de la respuesta, el aviso se va. Retirar apaga el visto bueno.

Casos de prueba: los de arriba, en `delegar.test.ts`, `avisos.test.ts`, `supabase/pruebas/enviados-y-tarjetas.test.ts` y `e2e/enviadas.escritorio.spec.ts`.

### Eliminar una enviada (punto 8)

- En Enviados, con la tarea abierta: un basurero rojo, sin texto. Al tocarlo pregunta ahí mismo «¿Eliminarlo del tablero de Ana?» con «Cancelar» y «Eliminar».
- «Eliminar» la quita del tablero de la otra persona, esté en la columna que esté, con su conversación y sus avisos. Aviso «Eliminado del tablero de Ana» con «Deshacer».
- «Retirar y regresarlo a mi tablero» existe solo mientras siga en Recibidos de la otra persona.
- Solo la elimina quien la envió.

**Cómo se deshace** (las tres: visto bueno, regresar, eliminar): se pinta al instante y se manda a la base cuando el aviso ya no se puede deshacer (5 s, otro aviso, o al cerrar la página), igual que el borrado de una ficha propia (decisión 131).

### Avance desde la tarjeta (punto 9)

- Al pasar el cursor por la barra verde de una tarjeta sale una perilla; se arrastra sin abrir la ficha ni arrastrar la tarjeta. En teléfono, con el dedo sobre la barra. Saltos de 5, de 0 a 100. En Hecho no hay barra.
- Al soltar: aviso «Avance 80%» con «Deshacer» (regresa al porcentaje anterior).
- **Al soltar en 100** la ficha pasa arriba de Hecho con confeti desde donde está el cursor o el dedo. «Deshacer» la regresa a su columna con el porcentaje que tenía.
- **El punto de partida del día**: la primera vez que el avance cambia en el día se guarda dónde estaba (`progress_from`, `progress_from_on`). La barra pinta una marca fina ahí si ese punto es de hoy, es mayor que 0 y quedó por debajo del avance actual. Texto al pasar el cursor: «Hoy: de 40% a 80%»; para lectores de pantalla, «Avance 80%, hoy empezaste en 40%». También se ve en Enviados.

Casos de prueba: 40 → 80 deja la marca en 40; un segundo cambio el mismo día no la mueve; partida en 0, de otro día o por encima del avance: sin marca; soltar en 37 → 35; 100 → Hecho y deshacer → 40%.

### Títulos largos (punto 10)

- En las tarjetas el título se corta a tres líneas con puntos suspensivos. Completo, al abrir la ficha. Aplica igual a las fichas creadas desde el conector de Claude.

## 20. Paquete 1, bloque 5: Configuración, archivo, buscador y atajos

Puntos 12 y 13 de `REQUERIMIENTOS-paquete-1.md`. Reglas puras en `src/lib/tablero/configuracion.ts`; lo de la base, en `supabase/migrations/*_configuracion_y_archivo.sql`.

**Perfil.** Puesto (40 letras) y estado corto (60) son texto libre; la foto se recorta a un cuadro de 192 px en el navegador y se guarda como JPEG. Debajo del nombre va el estado, si no el puesto, si no «Mi perfil». El anillo de la foto es el avance del plan de hoy; con racha de 5 días o más es rojo y respira (sin animación con `prefers-reduced-motion`). El texto: «Hoy llevas 1 de 6 · racha de 3 días.»; sin plan, «Hoy todavía no empiezas tu día»; sin racha, «sin racha».

**Etiquetas.** Son de cada persona. Se renombran en línea (un nombre vacío o repetido no se acepta: regresa el anterior), cambian de color (la paleta de siempre) y de icono (ninguno, moneda, persona, megáfono, engrane, estrella, rayo, corazón, bandera). «Nueva etiqueta» crea «Etiqueta N» con el siguiente número libre. Eliminar deja sin etiqueta las fichas que la traían, con «Deshacer» (5 s); se manda a la base cuando ya no se puede deshacer.

**Archivo.**
- Automático: al abrir la app, lo que lleva N días o más en Hecho pasa al archivo. N es 3, 7, 14, 30 o nunca; por defecto 7. Al cambiar N en Configuración se archiva en ese momento lo que ya cumple.
- A mano: la caja del encabezado de Hecho archiva todo lo hecho menos lo cerrado hoy (es la cuenta del día), con «Deshacer». Si no hay nada: «Nada que archivar: lo que cerraste hoy se queda hasta mañana.»
- Una ficha archivada no sale en el tablero ni cuenta en los anillos. Solo se archiva lo que está en Hecho y es mío; si una ficha archivada sale de Hecho, deja de estar archivada.
- El buscador encuentra lo archivado; tocar un resultado lo regresa a Hecho, con «Deshacer».

**Buscador (F o ⌘K).** Sin texto enseña lo que está en Hoy. Con texto busca, sin distinguir mayúsculas ni acentos, en mi tablero (título, notas, estatus, mi etiqueta, quién la envió), en lo enviado (título, estatus, persona, mi etiqueta) y en el archivo; 30 resultados a lo mucho, en ese orden. Esc limpia el texto y después cierra. Enviados tiene su propio buscador (título, estatus, persona, mi etiqueta); los totales de cada persona no cambian al buscar.

**Atajos.** N nuevo pendiente · F buscar · E cambia de vista (Expandida y Compacta) · Mayús + flechas mueve la ficha · Esc cierra. No hay tecla Q. La línea de ayuda: «Teclado: N nuevo · F buscar · E cambia de vista · Mayús + flechas mueve.»

**Casos de prueba** (`configuracion.test.ts`, `supabase/pruebas/configuracion-y-archivo.test.ts`, `e2e/configuracion.escritorio.spec.ts`):
- Con 7 días, una ficha hecha hace 7 días se archiva al abrir y una de hace 6 no; con «Nunca», ninguna.
- La caja de Hecho con una ficha de hoy, una de ayer y una del viernes: se archivan 2 y queda la de hoy; «Deshacer» regresa las 2; otra vez con solo la de hoy: «Nada que archivar…».
- No puedo archivar una ficha ajena ni una que no está en Hecho; mover una archivada fuera de Hecho la saca del archivo.
- «salon» encuentra «salón» en mi tablero, en lo enviado y en el archivo, en ese orden.
- En el buscador, Esc con texto lo limpia y deja la ventana abierta; Esc otra vez la cierra.
- Un icono que no está en la lista o unos días que no son 3, 7, 14, 30 o 0 se rechazan en la base.
- E pasa de Expandida a Compacta y de regreso; Q no hace nada.

## 21. Paquete 1, bloque 6: cierre del día y cuenta

Punto 14 de `REQUERIMIENTOS-paquete-1.md`. Sustituye lo que decían las secciones 9 y 10 sobre qué cuenta y sobre la frase del cierre; lo demás de empezar, cerrar y concentración sigue igual. Reglas en `src/lib/tablero/dia.ts`; en la base, `cerrar_dia` y `adelantar_dia` (`*_cierre_y_cuenta.sql`).

**Qué cuenta para el día.** Una ficha del plan cuenta si está en Hecho, si su avance subió hoy o si hoy pasó a En revisión. Una que ya estaba En revisión desde antes no cuenta por eso. El anillo dice «Plan de hoy: 3 de 4 hechos, con avance o ya en manos de alguien más».

**Mensaje al cerrar.** Un veredicto y, si aplica, la racha, en un solo párrafo:
- Todo: «Día redondo: cerraste todo lo que te propusiste.»
- 60 % o más: «Buen día: N de M. Decide abajo qué haces con lo que faltó.»
- Algo: «Día a medias: N de M. Mañana planea menos o arranca por lo rápido.»
- Nada: «Hoy no salió nada del plan. Un día pasa; que no se vuelva costumbre.»
- Racha de 3 o 4: «Te faltan X días para la racha de 5.» (con 4: «Te falta 1 día…»). De 5 o 6: «Racha de X días: ya estás en rojo, no la sueltes.» De 7 o más: «Llevas X días seguidos: estás en llamas.» Con menos de 3, nada.

**Ritmo.** La jornada va de 9:00 a 17:00. Con el día empezado, sin cerrar y con el plan sin cumplir, a cada minuto toca llevar la parte entera de `planeadas × (minutos desde las 9:00) / 480`. Si llevas menos, la etiqueta bajo el anillo de Hoy dice «Vas atrás» (en naranja); si no, «Hoy». Antes de las 9:00, desde las 17:00, sin plan o con el plan cumplido no se dice nada.

**Cortes.** A las 12:00 y a las 15:00, durante la hora que sigue y una vez cada uno, un aviso: «Corte de mediodía: llevas 1 de 4. Vas atrás.» o «… Vas bien.» («Corte de las 3» en el segundo). Sin botón. Con el plan cumplido no hay aviso. Si hay un diálogo abierto, espera a que cierre. Lo ya dicho se recuerda en el equipo (no en la base).

**Plan cumplido antes de las 17:00.** El botón del pie dice «Plan cumplido · adelantar algo» (con el sol) y abre el diálogo de empezar el día para agregar más: título «Plan cumplido», «Terminaste antes de las 5. Si quieres adelantar, elige qué más entra hoy; si no, déjalo así.», nada nuevo premarcado, botón «Agregar a mi día» y «Ahora no». Al agregar: lo elegido de Recibidos o Por hacer entra a Hoy, lo de Hoy que se desmarque regresa a Por hacer y sale del plan, y lo que ya se cerró se queda en la cuenta. Con el plan otra vez abierto, el reloj vuelve a quedar solo. A las 17:00 el botón vuelve a «Cerrar mi día».

**Casos de prueba** (`dia.test.ts`, `supabase/pruebas/el-dia.test.ts`):
- Plan de 4 con una hecha, una con avance de hoy y una que hoy pasó a En revisión → 3 de 4. Una En revisión desde ayer no cuenta.
- 4 de 4 → «Día redondo…»; 3 de 5 → «Buen día: 3 de 5…»; 2 de 5 → «Día a medias: 2 de 5…»; 0 de 3 → «Hoy no salió nada…».
- Racha 2 → sin línea; 3 → «Te faltan 2 días…»; 4 → «Te falta 1 día…»; 5 → «…ya estás en rojo…»; 7 → «…estás en llamas.»
- Plan de 4 a las 13:00: con 1 vas atrás, con 2 no. A las 10:59 con 0 todavía no; a las 11:00, sí.
- A las 12:10 con 0 de 5: «Corte de mediodía: llevas 0 de 5. Vas atrás.»; al recargar no se repite; a las 15:05 sale el de las 3.
- Plan cumplido a las 11:00 → «Plan cumplido · adelantar algo»; agregar una → 5/6 y el reloj queda solo; a las 17:00 → «Cerrar mi día».
- `adelantar_dia` sin día empezado, con el día cerrado, vacío o con una ficha ajena: no se puede.

---

## 22. Paquete 2: bienvenida, foto de fondo, teléfono, Enviados y ficha

Viene de `CAMBIOS-paquete-2.md` (fuera del repo, en `../mi-dia-paquete-2/`), que manda sobre lo anterior en lo que toca (decisión 154). Reglas en `src/lib/tablero/bienvenida.ts` y `delegar.ts`; no hay cambios en la base.

**La foto.** El fondo es una fotografía; ya no hay cielo dibujado (el reloj del pie sigue en escritorio). Tres lugares que se turnan en orden: silla, nube, ramas. Una por día: la de hoy es la que sigue a la del último día que se abrió en ese equipo. «Cambiar el fondo» pasa a la siguiente y esa se queda por hoy. Cada lugar tiene tres horas: mañana de 6:00 a 11:59, tarde de 12:00 a 18:59 y noche de 19:00 a 5:59; la foto y los colores de la interfaz van con esa hora, nunca con el tema claro u oscuro del sistema (ver §24). En teléfono la silla usa su corte vertical. Se recuerda por equipo (`localStorage`), no en la cuenta.

**La bienvenida.** Sale cada vez que se abre Mi día. Arriba la fecha («Sábado 5 de diciembre»), luego el saludo por la hora con el primer nombre; si hoy ya se había entrado (el plan de hoy ya está abierto o empezado en la base), «Qué bueno que regresas, Eyder». Debajo, hasta tres líneas y solo las que no están en cero, en este orden: «N esperan tu visto bueno» (la única que se toca: entra y abre Enviados en «Abiertos» con «Te toca» desplegada), «N recibidos nuevos», «N para hoy». Sin nada: «Nada pendiente.»

**El botón.** «Empezar mi día» entra al tablero y abre el ritual de siempre (el ritual ya no se abre solo: decisión 156). Desde las 17:00, o si el día ya se empezó o no hay nada que planear, dice «Ver mi tablero» y solo entra. En escritorio hay además «Solo ver el tablero»; Esc hace lo mismo y Enter oprime el botón. Con el dedo no hay enlace: se desliza hacia arriba (o se toca la flecha).

**Deslizar.** Mientras el dedo sube, el saludo sube el 60 % y se apaga, la foto se desenfoca en proporción (completa a los 240 px) y la flecha se va en el primer tercio. Al soltar entra si subió más de 96 px, o más de 36 px en menos de 260 ms; si no, todo regresa.

**Fondo de columna.** En Configuración › Mi día › Tablero, un control de 0 a 100 en pasos de 5 dice cuánto se nota la columna detrás de las fichas; de fábrica, 35 %. Se guarda por equipo.

**Teléfono.** En pantalla quedan el título, la campana, el menú, las fichas y un «+». El título grande es la columna a la vista con su cuenta; al tocarlo sale la lista de columnas y «Enviados» (con «1/6»); cinco puntitos dicen dónde vas. Se quitan: las pestañas de columnas, el botón de filtros y el «+» del encabezado, la tira de anillos, la ayuda de arrastrar, el reloj y el botón del pie, y el encabezado dentro de cada columna (en Hecho queda solo archivar). El «+» flotante crea en la columna a la vista. El menú «···» gana, bajo el nombre: «N hoy · racha de N días», el botón del día y «Buscar y filtrar». La concentración no tiene entrada en teléfono.

**Enviados.** Arriba, «N de M resueltos» con su barra. «Te toca» junta lo que espera mi visto bueno y lo que trae respuestas sin leer, con cualquier filtro de avance, y no se repite abajo en su persona; va plegada (decisión 155) con su punto verde que late y el número, y se abre sola cuando se llega desde la bienvenida, un aviso o una persona. Una fila que se abre estando en «Te toca» se queda ahí mientras siga abierta. Abajo, una sección por persona, plegable: nombre, lo que importa de sus filas («2 sin acomodar» si llevan 2 días o más en Recibidos, sin color desde la sección 23; si no, «1 recién enviado», «3 en marcha» o «2 hechos») y «X de Y». Cada fila dice en su segunda línea: «Sin acomodar · enviado hace 3 días», «Enviado hoy», «Hoy · enviado ayer», «Hecho ayer» o «Ya lo cerró: falta tu visto bueno». La fila abierta sigue como en la decisión 153, y el toque, retirar, eliminar y «Regresarlo» siguen preguntando (decisión 155).

**La ficha.** En escritorio entra como panel lateral derecho; en teléfono sigue siendo hoja inferior. Bajo el título, tres datos que se tocan para cambiarlos: «Entrega» (en rojo si venció), «Etiqueta» (con su icono si tiene, punto si no) y «Para» («Mí» o la persona; en una recibida, «De» y quién la mandó). Abajo, «Marcar como hecho» (no en una ficha nueva ni en una ya hecha): la pasa a Hecho con las reglas de siempre y cierra.

**Casos de prueba** (`bienvenida.test.ts`, `delegar.test.ts`):
- 5:59 → noche; 6:00 → mañana; 12:00 → tarde; 19:00 → noche.
- Lunes sin nada guardado → silla; martes → nube; miércoles → ramas; jueves → silla. El mismo día, la misma. «Cambiar el fondo» el lunes → nube por hoy, y el martes sigue ramas.
- Lo guardado ilegible cuenta como nunca abierto. Solo la silla tiene corte vertical.
- «sábado, 5 de diciembre» → «Sábado 5 de diciembre». Primera vez → «Buenos días, Eyder»; si ya entró hoy → «Qué bueno que regresas, Eyder».
- 2 de visto bueno, 1 recibido, 5 para hoy → tres líneas en ese orden; todo en cero → ninguna («Nada pendiente.»).
- 9:00 sin empezar → «Empezar mi día»; 17:00 o día ya empezado → «Ver mi tablero».
- Subir 97 px → entra; 96 px lento → no; 40 px en 200 ms → entra; 40 px en 260 ms → no. A 120 px la foto va al 50 % de desenfoque y la flecha ya no se ve.
- Fondo 37 → 35; 38 → 40; vacío o ilegible → 35.
- 1 hecho de 6 → «1 de 6 resueltos». Con una respuesta sin leer y una por aprobar → «Te toca 2», y ninguna de las dos aparece en su persona.
- Recibida hace 3 días → «Sin acomodar · enviado hace 3 días»; de hoy → «Enviado hoy».

## 23. Pulido después del paquete 2 (5 dic 2026)

Salió de la revisión de Eyder ya con el paquete 2 publicado (decisiones 163 a 170). Sin cambios en la base.

**Tablero.** Las columnas y las fichas ya no desenfocan lo que tienen detrás: la foto ya viene suave, y tres desenfoques encimados dejaban una franja clara. La lista de cada columna se corta con la misma curva de la columna y se desvanece en sus últimos 22 px.

**Crear y la ficha.** La ficha que ya existe sigue entrando como panel lateral; el tablero de atrás casi no se oscurece, y tocar otra tarjeta guarda la que estaba abierta y abre la otra. Crear una tarea nueva va al centro, y también su pregunta al salir («¿Agregar este pendiente?»), como un cuadro chico.

**Enviados.** Nada va en rojo por estar sin acomodar: el rojo es solo para lo vencido y lo que urge. La segunda línea de cada fila dice en qué va y cuándo se envió: «Sin acomodar · enviado hace 3 días», «Enviado hoy», «Hoy · enviado ayer», «Hecho ayer». La fila abierta tiene dos niveles, la fila y la caja del chat (antes eran tres bordes). Sus acciones van arriba a la derecha, como iconos: escribirle (solo si todavía no hay conversación), toque, retirar (solo en Recibidos) y eliminar; mientras una acción pregunta, los iconos no se ven.

**Configuración.** «Archivo» es una sección propia: la lista de lo archivado con su buscador, «Regresar al tablero» en cada una (vuelve a Hecho, con «Deshacer») y, al final, cada cuánto se archiva lo hecho. «Mi día» se queda con el tablero, lo que se repite y la jornada.

**Teléfono.** La columna ya no tiene marco: las fichas van sobre la foto, alineadas con el título, y la primera ficha de la columna siguiente asoma a la derecha. Al cambiar de columna, la nueva queda bajo el título. El icono de Enviados vuelve al encabezado, con un punto azul cuando algo me toca (visto bueno pendiente o respuestas sin leer); el título lo sigue abriendo. Mi foto (o inicial) reemplaza a los tres puntos y lleva un anillo fino verde con el avance de hoy; el menú abre con «Cómo vas»: «3 de 5 hoy» con plan o «2 hechos hoy» sin plan, y «Racha de N días». El reloj no regresa: el teléfono ya trae la hora.

**Crear en teléfono.** El «+» abre una hoja corta pegada al teclado: el título («¿Qué hay que hacer?»), dónde va (Hoy o Por hacer; nace en Hoy si se está viendo Hoy) y la flecha que la agrega. «Más opciones» abre el formulario de siempre con lo ya escrito.

**Buscar en teléfono** (decisión 171). Una lupa flota abajo a la izquierda, frente al «+», y abre el mismo buscador de escritorio a pantalla completa: busca en mi tablero, en lo enviado y en el archivo, y «Cancelar» lo cierra. En el menú, «Buscar y filtrar» pasa a llamarse «Filtrar». En concentración la lupa no se ve, igual que el «+».

**Casos de prueba** (`dia.test.ts`, `delegar.test.ts`):
- Plan de 5 con 3 cerradas y racha de 4 → anillo al 60 %, «3 de 5 hoy», «Racha de 4 días». Sin plan y 1 hecha → «1 hecho hoy»; 9 hechas → anillo lleno, no más.
- Enviada hace 3 días y ya en Hoy → «Hoy · enviado hace 3 días». «Sin acomodar» se pinta del mismo gris que las demás.
- Crear en escritorio → al centro; Esc con texto → pregunta de menos de media pantalla, centrada. Abrir una ficha → pegada a la derecha.
- Con una ficha abierta y editada, tocar otra tarjeta → se guarda el cambio y se abre la otra.
- Fila abierta en Recibidos sin mensajes → cuatro iconos arriba a la derecha, sin encimarse con el título; el chat sin caja de más.
- Archivar con 3 días → la ficha aparece en Configuración › Archivo; buscar «zzzz» → «Nada con «zzzz».»; «Regresar al tablero» → vuelve a Hecho.
- Teléfono: la lupa queda a la izquierda, a la altura del «+»; al tocarla el buscador ocupa toda la pantalla con el campo enfocado; «Cancelar» lo cierra; buscar «whatsapp» y tocar el resultado abre esa ficha.
- Teléfono: la primera ficha empieza donde empieza el título y la columna siguiente asoma; el «+» abre la hoja corta de menos de 170 px pegada abajo; «Más opciones» conserva lo escrito.

## 24. Ajustes del 6 de diciembre de 2026

Salieron de que Eyder usó la app en su teléfono con el paquete 2 y el pulido ya publicados (decisiones 172 a 177). Sin cambios en la base. Corrigen lo que tocan de §22 y §23.

**La foto y los colores van con la hora, no con el sistema.** Mañana de 6:00 a 11:59, tarde de 12:00 a 18:59 y noche de 19:00 a 5:59, en la zona horaria de la persona. El tema claro u oscuro del equipo ya no cuenta dentro del tablero: de día la interfaz usa la paleta clara y de noche la nocturna, para que el texto siempre se lea sobre la foto que toca.

Casos de prueba:
- 7:50, sistema en oscuro → foto de la mañana, paleta clara.
- 15:00, sistema en oscuro → foto de la tarde, paleta clara.
- 21:00, sistema en claro → foto de la noche, paleta nocturna.

**La bienvenida tiene una sola entrada: «Ver tablero».** En texto, sin píldora, a cualquier hora. Ya no ofrece «Empezar mi día» ni «Solo ver el tablero»; Enter y Esc entran. «Empezar mi día» sigue en el pie (escritorio) y en el menú (teléfono).

**Crear en teléfono.** El «+» abre una tarjeta arriba de la pantalla, no abajo: dice «Nuevo en Hoy» (o la columna que toque), con «Cancelar» y «Agregar» a los lados, el título, y abajo dónde va (Hoy o Por hacer) y «Más opciones». Arriba el teclado no la tapa ni empuja la página. Al cerrar cualquier campo, la página regresa a su lugar: nunca se queda desplazada.

Casos de prueba:
- Abrir «+» en teléfono → la tarjeta queda en la mitad de arriba, con «Cancelar», «Nuevo en Por hacer» y «Agregar».
- La página quedó desplazada mientras se escribía y se cancela → vuelve a 0.

**«Listo» es una palomita.** En la ficha, Enviados y Configuración el botón que cierra es una palomita azul; su nombre para lectores de pantalla sigue siendo «Listo». «Agregar», «Enviar» y «Cancelar» siguen en texto.

**Teléfono: la raya de la columna a la vista lleva el color de esa columna** (gris en Por hacer, azul en Hoy, naranja en En revisión, verde en Hecho). Los demás puntos siguen grises.

**El toque es ámbar.** La campana de «dar un toque» en Enviados ya no es roja: el rojo queda para eliminar y para lo vencido.

## 25. Notas de voz en la conversación (6 dic 2026)

Pedido de Eyder (decisión 178). En la conversación de una ficha enviada, además de escribir, se puede mandar una nota de voz.

- **Quién.** Las mismas dos personas de la conversación: quien envió la ficha y quien la tiene. Nadie más la manda ni la oye.
- **Cuánto.** Hasta 2 minutos. Al llegar a 2:00 la grabación se detiene y se manda sola. Menos de un segundo no se manda.
- **Cómo cuenta.** Es un mensaje más: su texto es «Nota de voz», suma al contador de la conversación, cuenta como no leído y avisa en la campana igual que un comentario. El conector de Claude la ve como «Nota de voz»; no la oye.
- **En pantalla.** Con el campo vacío, el botón de la derecha es un micrófono; al escribir, vuelve la flecha de enviar. Grabando, la fila dice el tiempo («0:07 de 2:00») con un punto rojo, cancelar a la izquierda y mandar a la derecha. La nota se ve como una burbuja con reproducir o pausar, una barra y su duración.
- **Dónde vive.** El audio se guarda en la base, junto al mensaje, y se va con la ficha cuando se elimina o se retira. Solo se descarga cuando alguien le da reproducir.
- **Sin micrófono o sin permiso.** Si el navegador no puede grabar, el micrófono no sale. Si no hay permiso: «No hay permiso para usar el micrófono. Actívalo en tu navegador.»

Casos de prueba:
- El remitente manda una nota de 12 s → queda como mensaje «Nota de voz» con duración 12 y el destinatario la oye.
- El destinatario manda una → al remitente le llega el aviso de respuesta.
- Una tercera persona → no manda, no ve duraciones, no oye nada.
- Una ficha que no se ha enviado → no acepta notas.
- 121 s, 0 s, tipo que no es audio, audio vacío → se rechaza.
- Se elimina la ficha enviada → sus notas desaparecen.
- Campo vacío → micrófono; con texto → flecha.
- Grabar y cancelar → no se manda nada y el contador no cambia.

## 26. Arreglos del 6 de diciembre de 2026

De la revisión de Eyder en su teléfono (decisiones 179 a 181). Sin cambios en la base.

**Crear en teléfono: «Más detalles» abre ahí mismo.** La tarjeta de arriba ya no brinca abajo: crece hacia abajo con el formulario completo (Para, notas, entrega, etiqueta, repetir), con los detalles ya abiertos, y se desplaza por dentro si el teclado no deja verla entera. El botón dice «Más detalles», como en la ficha.

**«Archivar lo hecho» en teléfono va junto al título.** Con Hecho a la vista, la caja sale en el renglón del título, después del contador. En las demás columnas no sale.

**La fecha cabe en su mitad.** En la ficha, «Entrega deseada» ya no se encima con «Mi etiqueta».

**«Enviar a» dice «Nadie».** Sin «se queda conmigo».

**Cambiar de columna en teléfono sigue igual:** deslizar, el título y los puntos. No se agregan flechas.

Casos de prueba:
- «+» → «Más detalles» → la tarjeta sigue arriba, más alta, y cabe en la pantalla.
- Viendo Recibidos no hay caja de archivar; viendo Hecho sale a la derecha del título, en su renglón.
- A 390 px, el campo de fecha termina antes de donde empieza «Mi etiqueta».
- La primera opción de «Enviar a» es «Nadie».

## 29. Ajustes del 9 de diciembre de 2026

(Las secciones 27 y 28 son los ajustes de la tarde del 6 dic y Clientes.)

**El aviso siempre dice quién.** El nombre de quien provocó un aviso lo trae la base (`mis_avisos().actor_nombre`). Si la lista del equipo de la página no lo tiene (esa persona entró por primera vez después de abrirla), vale ese; si tampoco, «Alguien». Nunca queda en blanco.

**Las notas crecen.** En «Más detalles», las notas crecen con lo escrito hasta 55 % del alto de la pantalla; de ahí en adelante se recorren por dentro.

**«En espera» (del lado de quien recibe).** Si quien me envió algo pidió su visto bueno, al pasarlo a Hecho la tarjeta dice «En espera» en ámbar, con la palomita en ámbar y el título sin tachar, hasta que responda. Mientras tanto no se archiva (ni sola, ni con la caja de Hecho, ni por id). Con «Sí, quedó» queda hecha como cualquier otra; con «Regresarlo» vuelve a Hoy.

**Visto bueno desde Claude.** El conector tiene `dar_visto_bueno` y `regresar_ficha` (con motivo), y `enviar_ficha` acepta `pedir_visto_bueno`. `ver_enviados` dice qué espera mi visto bueno y `ver_tablero` qué está en espera del de otro.

Casos de prueba:
- Aviso `done` de alguien que no está en mi lista, con `actorNombre` «Lourdes Pérez» → «Lourdes terminó un pendiente tuyo»; sin nombre → «Alguien terminó un pendiente tuyo».
- 12 líneas en las notas → el campo crece y nada queda cortado; 120 líneas → no pasa de 55 % de la pantalla.
- Recibida con visto bueno pedido → Hecho → «En espera», sin tachar. Sin visto bueno pedido → hecha como siempre.
- En espera y cerrada hace 10 días, con archivo a 3 días → no se archiva; después del visto bueno, sí.
- `dar_visto_bueno` sobre algo que no espera mi visto bueno → no hace nada y lo dice. `regresar_ficha` sin motivo → error.

## 30. Conversaciones y pedir visto bueno (9 dic 2026)

**De quién es el turno.** Una conversación (la de una ficha enviada, con al menos un mensaje) **me toca** cuando su último mensaje es de la otra persona y no la he despachado. Si el último es mío, **espero** a la otra persona. Los toques no cuentan como mensaje. Leerla no cambia nada: solo sale de «Te toca» al responder o al despacharla.

**Despachar.** La palomita de una fila dice «no necesita respuesta» (un «gracias», un «va»): sale de «Te toca» sin escribir, y a la otra persona le sale de «Esperando respuesta». Si vuelven a escribir, regresa.

**El panel.** Una burbuja en el encabezado, junto a la campana, con el número de las que me tocan (azul; solo baja al responder o despachar). Adentro: «Te toca» (la que lleva más esperando, arriba) y «Esperando respuesta» (lo más nuevo arriba; lo que lleva más de 30 días ya no sale). Cada fila: quién, cuándo, el pendiente y el último mensaje («Tú: …» si es mío). Tocar una fila abre la conversación ahí mismo para contestar. Sin nada: «Estás al día. Nadie espera respuesta tuya.». En teléfono abre a lo ancho, bajo el encabezado.

**En la tarjeta.** Lo recibido cuya conversación me toca lleva «Te toca» en azul.

**La campana ya no trae mensajes** (§31). Enviados conserva su «Te toca» (falta mi visto bueno o hay mensajes sin leer).

**Pedir visto bueno (quien recibe).** Cerré algo que me enviaron y que no pedía visto bueno: en la ficha, «Pedir visto bueno». Desde ahí es igual que si lo hubiera pedido quien la envió: la tarjeta queda «En espera» (§29) y a esa persona le sale «falta tu visto bueno». No se ofrece en fichas propias, ni abiertas, ni en las que ya lo tienen.

Casos de prueba:
- Último mensaje de Ana → me toca. Último mío → espero a Ana. Solo un toque → no hay conversación.
- La leo → sigue en «Te toca». La despacho → sale; Ana escribe otra vez → regresa.
- Ana despacha mi último mensaje → ya no la espero.
- Espero desde hace 31 días → no sale; me toca desde hace 31 días → sí.
- Respondo desde el panel → el número baja y la fila pasa a «Esperando respuesta»; la tarjeta pierde «Te toca».
- Recibida, en Hecho, sin visto bueno pedido → «Pedir visto bueno» → «En espera del visto bueno de Diego». Abierta → no se puede pedir.

## 31. Ajustes de la noche del 9 dic (decisiones 197 a 201)

**El panel, solo chats** (§32): «Te toca» y «Esperando respuesta». Las filas llevan una línea entre ellas y la palomita va al centro de su fila.

**Al responder, la fila se recoge.** Si abrí una conversación de «Te toca» y contesté, baja a «Esperando respuesta» ya cerrada; se puede volver a abrir.

**«Visto».** Bajo mi último mensaje, cuando la otra persona ya abrió la conversación o la despachó con la palomita: «Tú · hora · Visto». Solo en el último mensaje, y solo si es mío.

**Los mensajes ya no van en la campana.** Viven en Conversaciones; la campana queda para toques, pendientes nuevos, terminados y cambios de columna. El motivo de «Regresarlo» llega como conversación que le toca a quien recibe.

**«Pedir visto bueno» en un clic.** La tarjeta de algo recibido, ya en Hecho y sin visto bueno pedido ni dado, trae el botón «Pedir visto bueno»; no hay que abrirla. La ficha conserva el suyo.

**En Enviados, «Te toca» dice por qué.** «Ya lo cerró: falta tu visto bueno» o «Te escribió».

**Notas.** Crecen hasta unas ocho líneas (196 px) y de ahí se recorren. Cuando son largas (más de 7 líneas o 320 caracteres) sale un botón para verlas completas, a casi toda la pantalla, donde también se escribe.

Casos de prueba:
- Mi mensaje de las 10:00 y la otra persona leyó a las 10:30 → «Visto». Leyó a las 9:00 → sin «Visto». Me contestó después → sin «Visto».
- Llega un comentario → la campana no cambia; la burbuja sube.
- Recibida en Hecho sin pedirlo → la tarjeta dice «Pedir visto bueno»; un clic → «En espera».
- Notas de 30 líneas → la caja mide 196 px y aparece «Ver las notas completas».

## 32. Cada cosa en su lugar (9 dic, decisión 202)

- **Chats (la burbuja): solo conversaciones.** Ni vistos buenos ni «En espera».
- **Del chat al pendiente.** La conversación abierta en el panel trae «Ver pendiente»: lo recibido abre su ficha; lo enviado, su fila en Enviados.
- **Campana:** el visto bueno que debo llega ahí («cerró un pendiente tuyo: falta tu visto bueno»).
- **Enviados, en tres partes:** «Te toca» (lo que espera mi visto bueno o trae mensajes sin leer), «En espera» (ámbar: lo que yo cerré y falta que quien me lo envió lo apruebe; tocarla abre la ficha) y «Por persona» (el título de la lista de siempre; sale cuando hay alguna de las otras dos).

Casos de prueba:
- Debo un visto bueno y espero otro → la burbuja no los cuenta ni los lista.
- Cerré algo recibido que pide visto bueno → sale en «En espera» de Enviados con «Ana · Ya lo cerraste: falta su visto bueno».
- Hay «Te toca» o «En espera» → la lista de personas lleva el título «Por persona».

## 33. Pedir visto bueno en lo propio (10 dic, decisión 203)

- **Qué.** Una ficha mía (nadie me la envió), ya en Hecho, se puede mandar a aprobar: en la ficha, «Pedir visto bueno a…» y elijo a alguien de mi equipo. Nunca es automático.
- **Dónde.** Solo dentro de la ficha. La tarjeta lleva botón únicamente en lo que me enviaron, donde ya se sabe quién aprueba.
- **En mi tablero.** Queda «En espera» (ámbar), como cualquier otra; no se archiva mientras espere.
- **A la otra persona.** Aviso en la campana, «Lu pide tu visto bueno», y una fila en su «Te toca» de Enviados con «Visto bueno» y «Regresar». No es tarea suya: no aparece en su tablero, y en esa fila no puede escribir, dar toque ni eliminar. Al responder, sale de su lista.
- **Si la regresa.** Vuelve arriba de mi Hoy; el porqué queda como estatus de la ficha («Eyder lo regresó: falta el precio») y en su historial, me llega un aviso que abre la ficha, y la petición se cierra: al cerrarla otra vez decido si la vuelvo a pedir.

Casos de prueba:
- Ficha mía en Hecho → «Pedir visto bueno a…» → elijo a Ana → «En espera del visto bueno de Ana».
- Ficha mía abierta → no se ofrece.
- A quien se lo pedí la ve en `enviados()` con `pedida`; no en `tasks`. Un tercero no la ve ni puede responder.
- Da el visto bueno → `ok_at` y sale de su lista. La regresa → `doing`, estatus con el porqué, aviso `status` para mí, `ok_by` nulo.
- Pedírmelo a mí, a nadie o a alguien de otro equipo → error.

## 34. El diseño nuevo (27 dic 2026, decisiones 204 a 208)

Manda la muestra «Mi día, desde cero» sobre lo anterior. Es el de la app real desde el 27 dic (decisión 209). El anterior sigue en `/?antes` mientras se asienta.

- **Inicio.** La foto limpia, el saludo y hasta tres cuentas: «para hoy», «por revisar» y «mensajes»; solo las que tienen algo. Cada una lleva a su lugar. Se entra con el botón, Enter, Esc o deslizando hacia arriba; Esc en el tablero regresa.
- **Menú.** A la izquierda (abajo en teléfono): Mi día, Equipo, Chats, Buscar, claro u oscuro, y yo. Arriba a la derecha, el filtro por etiqueta y los avisos.
- **Tarjeta.** Título, quién la mandó, «Urge», fecha, etiqueta y punto si hay mensaje; último estatus en dos renglones y una línea de avance si tiene. Vencida dice «Era para ayer».
- **Ficha.** Panel a la derecha, sin tapar el tablero (en teléfono, la pantalla). **No hay «Guardar»:** cada cambio se guarda al elegirlo o al salir del campo, también si se abre otra ficha o se cierra a medio escribir. Etiqueta, avance y repetir están en «Más detalles» mientras no tengan valor.
- **«+».** Qué, para quién y para cuándo; etiqueta y repetir a un toque. Con otra persona, el botón dice «Pedírselo a Ana».
- **Urge.** No se habla de «toque»: «Avisar que urge», «Diego avisó que urge». La regla es la misma (una vez al día).
- **Visto bueno.** Solo lo decide quien manda la tarea, con «Lo reviso yo al terminar». En lo que ya está en Hecho no se ofrece pedirlo.
- **Archivo.** Icono en Hecho para archivar, y «Archivo N» al final de la columna.
- **Fondo.** Seis fotos, claro u oscuro y cuánto se ve la foto; se recuerdan en ese equipo. Nieve: cae nieve. Planeta: estrellas que titilan y dos navecitas de vez en cuando. Atardecer: luz y polvo muy lentos. Montaña y las dos ciudades: nada. «Animaciones de fondo» viene prendido; con «reducir movimiento» no hay.
- **Fuera:** empezar y cerrar el día, anillos, concentración, vista compacta.

Casos de prueba (`nuevo.test.ts`, `e2e/nuevo.*.spec.ts`):
- Esc en el tablero abre el inicio y se queda ahí; Esc en el inicio entra.
- Escribo notas y abro otra ficha → las notas quedan en la primera.
- Esc con la ficha abierta cierra la ficha, no el tablero, y guarda lo escrito.
- Marco algo mío como hecho → la ficha no ofrece pedir visto bueno.
- Aviso que urge → la fila dice «Urge» y en ningún lado aparece «toque».
- Apago las animaciones y recargo → siguen apagadas.

## 35. Chats por persona, Equipo y Buscar (27 dic 2026, decisiones 210 a 214)

- **La flecha de Chats.** En la computadora recoge la columna: va en su orilla derecha, la que se mueve. En teléfono es «regresar» y va a la izquierda.
- **Un chat por persona.** Junta todo lo que se han escrito: lo suelto y lo de cada ficha, con lo que fue pasando (se pidió, urge, lo terminó, quedó). Los mensajes de antes aparecen ahí, cada uno con el nombre de su ficha. Lo que se escribe en una ficha se queda en esa ficha; responder a un mensaje de una ficha, también.
- **La ficha** trae «Plática»: solo lo de esa ficha.
- **Responder y destacar.** Con el cursor, los botones salen junto al mensaje; en teléfono, deslizarlo responde y dejarlo presionado da las dos opciones. Lo destacado es solo mío.
- **Leído.** Abrir el chat o la ficha marca leído lo que enseña, si la pestaña está a la vista. El número de Chats cuenta mensajes sin leer.
- **La columna de Chats** se abre junto al menú sin tapar el tablero (en teléfono, la pantalla). Busca personas y mensajes. Punto azul: sin leer. Punto ámbar: algo por revisar.
- **Equipo.** Una columna por persona con lo que le pedí. Primero quien tiene algo por revisar, luego lo atrasado y los mensajes; el orden no cambia mientras se mira. Si no caben, las demás esperan en «Más personas»; tocar a una la trae al frente. Filtros «Por revisar» y «Atrasados», solo si hay.
- **¿Quedó bien?** «Sí, quedó» aprueba y enseña «Quedó» un momento, con «Deshacer». «Le falta» pregunta qué y se la regresa a Hoy.
- **Lo que pedí se edita ahí mismo:** título, notas, fecha, «Lo reviso yo» y mi etiqueta. Una petición de visto bueno sobre lo de otra persona solo se aprueba o se regresa.
- **Buscar.** Una caja: personas (a su chat) y pendientes míos, pedidos o archivados (a su lugar). Enter abre el primero.
- **Panel.** Una página lleva a otra con «Regresar». Esc: lo que esté encima, luego regresa, luego cierra; después la columna de Chats y al final el inicio.

Casos de prueba (`chats.test.ts`, `chat-por-persona.test.ts`, `e2e/nuevo.*.spec.ts`):
- Le escribo a alguien sin ficha → solo esa persona y yo lo leemos.
- Respondo desde el chat a algo de una ficha → sale también en la «Plática» de la ficha.
- Apruebo y deshago antes de que se guarde → vuelve a «Por revisar».
- «Le falta» con motivo → regresa a «Lo trabaja hoy» y el motivo queda en la plática.
- Nora está en «Más personas» y la toco → su columna queda a la vista.

## 36. Teléfono y filtro (27 dic 2026, decisiones 215 a 218)

- **Recibidos** solo sale si tiene algo que enseñar.
- **Puntitos** (teléfono): uno por columna o persona, debajo del título. Tocar uno lleva ahí; el encendido es donde estás.
- **Menú de abajo** (teléfono): recogido en un botón redondo a la izquierda, con un punto si hay novedades. Se abre al tocarlo o al subir 24 px; se recoge al bajar, al cambiar de columna o al tocar fuera. El rebote en las orillas no cuenta.
- **Filtro.** Un ícono junto al título, en Mi día y en Equipo. Mi día: «Atrasados» y etiquetas. Equipo: «Por revisar», «Atrasados» y etiquetas. Un estado sin nada no se ofrece. Estado y etiqueta se combinan; cada uno sale en su pastilla y se quita con el tache. La etiqueta se conserva entre Mi día y Equipo; el estado es de cada vista.
- **Notas** en «Más detalles», en lo mío y en lo que pedí. Al crear siguen a la vista.

Casos de prueba (`nuevo.test.ts`, `e2e/nuevo.*.spec.ts`):
- Subo 24 px → se abre el menú; bajo 24 px → se recoge; menos no hace nada.
- Filtro atrasados y una etiqueta, y quito atrasados → queda la etiqueta.
- Sin nada en Recibidos → cuatro columnas y cuatro puntitos.
- La ficha tiene notas y «Más detalles» está cerrado → el botón lo dice.

## 37. Temas en el chat y salidas (27 dic 2026, decisiones 219 a 221)

- **Temas.** En el chat de una persona, los mensajes seguidos sobre la misma ficha, de los dos, van juntos bajo el nombre de la ficha: chico, gris y del lado de quien escribe primero. Los separa el espacio, sin recuadro. Lo suelto no lleva nombre. Un cambio de día o algo que pasó con una ficha empieza otro grupo.
- **Tema largo.** Si pasa de 5 mensajes seguidos se ven los últimos 4 y arriba dice «N anteriores»; tocarlo abre la ficha, donde está todo. Lo que no se había leído al abrir el chat nunca se esconde, ni lo que le sigue.
- **Respuesta a algo escondido:** tocar la cita abre la ficha en ese mensaje.
- **Teclado (teléfono).** Con el teclado abierto, la página del panel mide lo que queda a la vista: el encabezado y el campo siguen ahí, y el último mensaje junto al campo.
- **Salidas.** Cada página del panel y la lista de Chats tienen una sola salida, a la izquierda.

Casos de prueba (`chats.test.ts`, `e2e/nuevo.*.spec.ts`):
- 5 mensajes del mismo tema → se ven los 5; 6 → 4 y «2 anteriores».
- 9 del mismo tema y el tercero sin leer → se ven del tercero en adelante.
- Abro una ficha desde Avisos → la flecha regresa a Avisos.

## 38. Adjuntos y ligas (27 dic 2026, decisiones 226 a 231)

- **Dónde.** El clip está en el campo del chat y de la «Plática» de una ficha. También se puede pegar una captura o soltar el archivo encima. En una ficha solo mía, «Adjuntar archivo» está en «Más detalles»; lo adjunto se ve siempre y viaja con ella al enviarla.
- **Tope: 10 MB por archivo**, hasta 10 a la vez. Si pesa más, dice cuánto pesa y que lo suban a WeTransfer o Drive y peguen la liga.
- **Fotos.** Se achican en el equipo de quien la manda: 2000 px de lado mayor, sin la ubicación que guarda el teléfono. Un GIF va tal cual. Tocar la foto la abre en grande.
- **PDF:** enseña su primera página. Fotos y PDF se abren; lo demás se descarga.
- **Mientras sube:** el mensaje ya se ve. La foto llega borrosa y se aclara con un anillo que se llena. Con «reducir movimiento», solo el anillo.
- **Si falla,** lo escrito y lo adjunto regresan al campo.
- **Al enviar,** lo mandado queda a la vista. En teléfono, si el teclado estaba cerrado, no se abre.
- **Varios archivos:** un mensaje por archivo, en orden; lo escrito va con el primero.
- **Ligas.** La primera liga del texto enseña imagen, título y sitio antes de enviar, y se puede quitar. Las ligas del texto se tocan. Si la página no dice nada, va solo la liga. Lo de Google con candado dice qué es («Documento de Google»).
- **Quién los ve:** quien puede leer el mensaje o la ficha. Copiar la dirección no le sirve a nadie más.
- **Borrar.** Al borrar la ficha, sus archivos se borran la siguiente vez que quien los subió abre la app. Quita un archivo de una ficha quien lo subió o quien la tiene.
- **Lleno.** A los 950 MB ya no deja subir (el plan gratis trae 1 GB).

Casos de prueba (`adjuntos.test.ts` en `src/` y `supabase/pruebas/`, `e2e/nuevo-adjuntos.*.spec.ts`):
- Mando una foto a Lu → la abrimos los dos; David no.
- Un archivo de 11 MB → no se adjunta y el aviso dice por dónde mandarlo.
- Pego una liga y doy Enter sin esperar → llega con su tarjeta.
- Borro la ficha → su archivo queda suelto y solo lo limpia quien lo subió.
- Una liga a una dirección interna (`127.0.0.1`, `169.254.169.254`) → el servidor no la visita.

## 39. Detalles del chat (28 dic 2026, decisiones 232 a 235)

- **De vuelta a lo general.** Si después de los mensajes de una ficha sigue uno suelto, una línea delgada con «Chat general» los separa. Entre una ficha y otra no va: ya lo dice su nombre. Tampoco si en medio cambió el día o pasó algo con una ficha.
- **«Visto».** Junto a la hora del último mensaje mío que la otra persona ya leyó. Solo uno, y ninguno si después me contestó. Leer el chat ve todo; leer una ficha ve lo de esa ficha. Se actualiza solo mientras lo estoy viendo (cada 12 segundos).
- **Fotos.** La foto de cada quien sale en todo el diseño nuevo. Quien no puso lleva sus iniciales sobre un pastel apagado. El color sale de la persona, es el mismo en todos lados y no se repite hasta que hay más de diez.
- **«Mensaje de Claude».** Lo que alguien manda por medio de Claude lo dice bajo la burbuja, con su icono, para los dos. Vale en el chat y en la plática de una ficha, también en el motivo de «Le falta». Varios seguidos lo dicen una vez. Lo anterior al 28 de diciembre no lleva marca.

Casos de prueba (`chats.test.ts`, `nuevo.test.ts`, `supabase/pruebas/chat-por-persona.test.ts`, `e2e/nuevo-detalles.*.spec.ts`):
- Mando tres y leyó hasta el segundo → «Visto» solo en el segundo.
- Leyó y contestó → sin «Visto».
- Le pregunto a otra persona por los vistos → no le dice nada de mi chat.
- Le pido a Claude que le escriba a Lu → los dos vemos «Mensaje de Claude»; lo que escribo yo en la página no lo lleva.

## 40. Ya lo estoy haciendo (28 dic 2026, decisión 236)

- En Hoy, una ficha se puede marcar como «la estoy haciendo». Su círculo se pone azul y gira despacio; con menos movimiento activado, no gira.
- Se prende con el icono de empezar, que aparece al pasar por la tarjeta, y se apaga con el de pausa. En teléfono está arriba, dentro de la ficha.
- Al pasar el cursor por el círculo azul sale la palomita: un clic la termina, como siempre.
- Puede haber varias. Se apaga sola al terminarla o al cambiarla de columna; reacomodarla en Hoy no la apaga. No cuenta como avance y quien la pidió no la ve.

Casos de prueba (`reglas.test.ts`, `e2e/nuevo-haciendo.*.spec.ts`):
- Está en Por hacer → no se puede prender.
- La paso a Por hacer y la regreso a Hoy → apagada.
- La termino y deshago → vuelve prendida.

## 41. Quién está en Mi día (28 dic 2026, decisión 237)

(Desde la sección 47 sí se dice hace cuánto estuvo.)

- Un punto verde sobre la foto de quien tiene Mi día abierto y se movió en los últimos 5 minutos. Sale en Chats, en su chat, en Equipo y en mi propia foto. Sin punto, no está.
- Es automático: no hay estados que poner a mano, ni amarillo, ni rojo, ni gris.
- Al cerrar, el punto se quita solo en unos 3 minutos. En los demás se actualiza cada minuto.
- Nadie ve la hora en que alguien entró o se fue.

Casos de prueba (`presencia.test.ts`, `supabase/pruebas/quien-esta.test.ts`, `e2e/nuevo-quien-esta.*.spec.ts`):
- 5 minutos sin moverme → se apaga; me muevo → vuelve.
- Deja de avisar 151 segundos → ya no sale a los demás.
- Alguien de otro equipo → no le sale.

## 42. Notificaciones (29 dic 2026, decisiones 238 a 240)

- Mi día avisa en la computadora y en el teléfono, aunque la ventana esté cerrada. Se prende en el menú de mi foto, equipo por equipo; nunca pregunta solo.
- **Suena solo lo que me toca:** me escribieron, me enviaron un pendiente, algo urge, esperan mi visto bueno o me regresaron algo. Que alguien mueva o termine una ficha se queda en Avisos.
- Un aviso por chat y uno por ficha: el nuevo reemplaza al anterior. Tocarlo abre ese chat o esa ficha. Al abrirlos en la app, su aviso se quita.
- Si ya tengo ese chat o esa ficha enfrente, no sale. En Safari sí sale: Apple exige enseñar cada aviso.
- En iPhone y iPad solo funciona con Mi día en la pantalla de inicio; mientras no, el menú lo dice. Si el navegador las bloqueó, también.
- Al salir de la cuenta, ese equipo deja de recibir. Al volver a entrar se prenden solas si estaban prendidas.
- Lo que no se pudo mandar en 10 minutos ya no se manda: sigue en la app.

Casos de prueba (`notificacion.test.ts`, `llave.test.ts`, `supabase/pruebas/notificaciones.test.ts`, `e2e/nuevo-notificaciones.*.spec.ts`):
- Le escribo a Lu, que tiene Mac y iPhone → le llega a los dos, una vez.
- Lu termina algo que le envié sin pedir visto bueno → no suena; me lo pide → suena.
- Tengo abierto el chat de Ana y me escribe → no sale; me escribe Diego → sale.
- Alguien más entra en ese navegador → a mí ya no me llega ahí.

## 43. Número en el icono y horario (29 dic 2026, decisiones 241 y 242)

- **Número en el icono.** La app instalada lleva en su icono, en el Dock y en la pantalla de inicio, los mensajes sin leer más los avisos nuevos: los mismos números de Chats y Avisos. Al verlos, baja solo; en cero no hay número.
- Con la app cerrada, cada notificación suma uno. Al abrirla vuelve al número exacto. Si lo leí en otro equipo, el icono se corrige hasta abrirla aquí.
- **Solo en mi horario.** Sale en Configuración > Notificaciones cuando están prendidas (sección 49). Empieza en lunes a viernes de 9:00 a 18:00; se cambian los días y las dos horas. Apagado, suenan a cualquier hora.
- Es de la persona: vale igual en todos sus equipos, con la hora de su zona. Nadie más lo ve.
- Si termina antes de lo que empieza (22:00 a 6:00), pasa la medianoche; la madrugada es del día en que empezó.
- Fuera de horario no suena nada, tampoco lo que urge, y no se manda después: queda en la app.

Casos de prueba (`horario.test.ts`, `supabase/pruebas/horario-de-notificaciones.test.ts`, `e2e/nuevo-notificaciones.*.spec.ts`):
- Lunes 8:59 → no suena; 9:00 → suena; 18:00 → no.
- Viernes de 22:00 a 6:00: sábado 5:00 → suena; sábado 23:00 → no.
- Quito todos los días → el último no se deja quitar.
- Llega una con la app cerrada → el número sube uno.

## 44. Mensajes al momento (29 dic 2026, decisión 243)

- Cuando me escriben o me avisan que urge, el chat se lee de inmediato y antes que lo demás. Fichas, avisos y enviados siguen agrupados por ráfaga.
- Si llegan varios mientras se lee, se lee una vez más al terminar; no una por mensaje.
- **Ponerse al corriente.** El tiempo real no repite lo que pasó sin conexión, así que se vuelve a leer todo:
  - al reconectarse, siempre;
  - al volver a la ventana o al internet, salvo que se haya leído hace menos de 15 segundos con la conexión viva;
  - con el tiempo real caído y la app a la vista, cada 20 segundos.

Casos de prueba (`al-corriente.test.ts`, `e2e/nuevo-al-momento.*.spec.ts`):
- Me escriben y cada lectura tarda 400 ms → se ve en menos de 1 segundo.
- Me escriben tres seguidos → salen los tres, una vez cada uno.
- Me escriben sin internet → sale al volver, sin recargar.
- Vuelvo a la ventana 10 segundos después de leer, con conexión → no se lee otra vez.

## 45. Adjuntar al crear y desde Claude (29 dic 2026, decisiones 244 y 245)

- **Al crear.** El clip está en la ventana de «+», junto a la etiqueta. También se pega o se suelta encima. Vale igual para mí o para pedírselo a alguien: el archivo viaja con la tarea.
- Mismo tope que siempre: 10 MB por archivo, hasta 10. Si no cabe, lo dice en la misma ventana y lo escrito se queda.
- La tarea se guarda o se envía de inmediato; los archivos se le pegan en cuanto terminan de subir. Si uno falla, la tarea ya está y se dice cuál faltó.
- **Desde Claude.** Puede poner un archivo en una ficha mía o que envié, o mandarlo al chat de alguien. Un texto que escribió va directo; un archivo que ya existe se sube con una dirección de un solo uso que dura 2 horas.
- Lo que sube Claude va tal cual: la foto no se achica ni pierde su ubicación, y el PDF no enseña su primera página.
- `ver_ficha` dice qué archivos trae la ficha.

Casos de prueba (`e2e/nuevo-adjuntos.escritorio.spec.ts`, `herramientas.test.ts`):
- Creo una tarea con un PDF → al abrirla, ahí está.
- Se la pido a Ana con un PDF → la enviada lo trae.
- Elijo uno de 11 MB al crear → lo dice en la ventana y el título sigue.
- Claude adjunta sin decir a dónde, a mí mismo o a una ficha ajena → no se sube nada.

## 46. La plática abierta, y cambiar lo que escribí (29 dic 2026, decisiones 246 y 247)

- Una ficha con plática lleva «Detalles» y «Movimientos» primero, recogidos, y la plática al final, abierta y con su campo abajo (así quedó con la decisión 251; unas horas estuvo arriba). Una ficha mía, sin nadie más, abre con sus detalles.
- «Detalles» recogido dice estado, fecha, cuántos archivos trae, si hay notas y la etiqueta.
- **Editar y eliminar** un mensaje mío, hasta 15 minutos después de mandarlo (lo que me mando a mí, cuando sea). En la computadora, en los tres puntos al pasar encima; en el teléfono, dejándolo presionado. Vale en el chat y en la ficha.
- **Se edita ahí mismo**, en su burbuja, con «Cancelar» y «Guardar» (decisión 299). Lo que se estaba escribiendo abajo no se toca.
- **Renglones.** Un mensaje conserva sus renglones, su sangría y hasta un renglón vacío entre párrafos, lo escriba una persona o Claude.
- Editado, dice «Editado» abajo. No vuelve a notificar ni cuenta como nuevo.
- Eliminado, se va para los dos con su archivo o su nota de voz, sin dejar rastro en la plática. Se puede deshacer mientras se ve el aviso. Lo que ya salió como notificación en el otro equipo no se puede recoger.
- Una nota de voz, o un archivo sin nada escrito, se elimina pero no se edita. El porqué de «Le falta» se edita pero no se elimina.
- La base da un minuto de gracia: eliminar espera a que se quite «Deshacer».

Casos de prueba (`chats.test.ts`, `cambiar-mensajes.test.ts`, `e2e/nuevo-cambiar-mensajes.escritorio.spec.ts`):
- Edito a medio escribir otra cosa → al guardar, lo otro sigue en el campo.
- Elimino y toco «Deshacer» → el mensaje sigue.
- Pasan 16 minutos → solo queda «Responder».
- Intento cambiar lo de otra persona → no existe para mí.

**Avisos: quién y qué pasó.** Cada aviso lleva la foto (o el tono) de quien lo provocó y una señal encima: verde, lo terminó; ámbar, me toca responder (falta mi visto bueno o me lo regresaron); rojo, urge; gris, me lo pidió o solo lo movió. Regla en `senalDe` (`avisos.ts`).

## 47. Fotos y archivos en grande, y el perfil de cada quien (29 dic 2026, decisiones 248 y 249)

- **Visor.** Tocar una foto o un archivo lo abre en grande sobre negro, con todo lo de ese chat o esa ficha en una tira abajo. Se recorre con flechas, tira, teclado o el dedo. Arrastrar hacia abajo, tocar afuera o Esc lo cierra. Se acerca con un clic, dos toques o pellizcando.
- Un PDF se lee ahí mismo. Lo que el navegador no puede enseñar (Word, Excel) dice qué es y se descarga. Descargar siempre está arriba a la derecha.
- **Fotos juntas.** Dos o más fotos seguidas de la misma persona, sin texto, van en una cuadrícula. Cada una sigue siendo su propio mensaje.
- **Perfil.** Se abre tocando el nombre en el chat: foto, puesto, estado, si está o hace cuánto estuvo, Mensaje, Correo, Pedirle algo, sus fotos y archivos conmigo, pendientes entre los dos y destacados (si hay).
- «Hace 12 min», «Hace 3 h», «Ayer» o «El 26 dic». Sale de la última señal de `presence` y solo la ve su mismo equipo (`ultima_vez`).
- Tocar su foto saluda: «Hola, …» si está, «Regreso al rato» si no.

Casos de prueba (`chats.test.ts`, `presencia.test.ts`, `quien-esta.test.ts`, `e2e/nuevo-visor.*.spec.ts`):
- Cinco fotos seguidas → una cuadrícula de dos y tres.
- Una foto con texto → va sola.
- Alguien de otro equipo pregunta cuándo estuve → no recibe nada.
- «Mensaje» desde el perfil → regresa al mismo chat, no abre otro encima.

## 48. Reacciones (29 dic 2026, decisión 250)

- A cualquier mensaje, mío, de la otra persona o de Claude: ❤️ 👍 🎉 👀 🚀 🙏 y el pixelito de Claude. No hay más.
- Una por persona. Otra la cambia; la misma la quita. Tocar la que ya está debajo del mensaje pone la misma, o quita la mía.
- En la computadora, con la carita al pasar encima; en el teléfono, dejando presionado el mensaje. La barra es chica, del tamaño del texto, como la de Claude.
- Lo que se puso va debajo del mensaje, en una pastilla con cuántas personas reaccionaron. El «Mensaje de Claude» va después, sin fondo; si la reacción es el pixelito, el pie se queda solo con el texto.
- No notifica, no cuenta como sin leer y no marca «Editado». Le llega a la otra persona al momento.

Casos de prueba (`chats.test.ts`, `reacciones.test.ts`, `e2e/nuevo-visor.*.spec.ts`):
- Reacciono y luego elijo otra → queda solo la segunda.
- Reaccionar a un mensaje entre otras dos personas → no existe para mí.
- Una reacción que no está en la lista → la base la rechaza.

## 49. Configuración, globos de color y dos detalles (29 dic 2026, decisiones 253 a 256)

- El horario vive en **Configuración > Notificaciones**, junto al interruptor (desde el 1 ene, el único; §63).
- **Configuración > Apariencia, Colores del chat.** El color de lo que mando y de lo que me mandan, cada uno por su lado: gris (el de siempre), azul, turquesa, salvia, arena, durazno, rosa, lila y grafito, con su intensidad de 0 a 100. Arriba, una muestra que cambia al momento.
- Solo cambia lo que veo yo. Se guarda en mi cuenta y sale igual en todos mis equipos. Con el gris a la mitad no se toca nada.
- La letra del globo se pone clara u oscura sola: siempre con contraste de 4.5 o más, en los dos temas.
- **Estado.** La pregunta cambia cada día («¿En qué andas hoy?», «¿Qué traes en la cabeza?»…). Al escribir aparece «¿Cuánto lo dejas?»: Hoy (así empieza), 3 días, 1 semana o Siempre. Cumplido el tiempo ya no se enseña, ni a mí ni a mi equipo. Cambiar el texto o la duración vuelve a contar desde hoy. Lo escrito antes de esto se queda como Siempre.
- **Hoy en ceros.** Si Hoy se queda sin fichas y hoy cerré al menos una, el pixelito duerme en la columna: «Hoy ya quedó».
- **Gracias.** Un mensaje con la palabra «gracias» suelta brillitos de pixeles alrededor: a quien lo manda al mandarlo, a quien lo recibe al verlo por primera vez. Una sola vez.
- Con movimiento reducido no hay brillitos y el pixelito no se mueve.

Casos de prueba (`globos.test.ts`, `configuracion.test.ts`, `estado-y-globos.test.ts`, `e2e/nuevo-configuracion.escritorio.spec.ts`):
- Estado por 3 días puesto el 29 → se ve hasta el 31; el 1 ya no.
- Cualquier color, con cualquier intensidad y en los dos temas → la letra se lee.
- Cambio lo que mando → lo que me mandan queda igual.
- Hoy vacío sin haber cerrado nada hoy → no sale el pixelito.
- «Muchas gracias» brilla; «Va, quedamos así» no.

## 50. Descargar desde el chat (29 dic 2026, decisión 257)

- Al pasar encima de un archivo sale descargar sobre él, sin abrirlo, y a un lado lo mismo que en un mensaje de texto: destacar, reaccionar y responder (o los tres puntos, mientras se puede cambiar). En la cuadrícula de fotos no caben: ahí van descargar y los tres puntos con todo (decisión 276). Tocar el archivo abre la vista previa.
- Abierto en grande ya hay espacio: arriba, junto a descargar, van reaccionar, responder y destacar. Responder cierra y deja listo el campo. Desde el perfil o los archivos de una ficha solo sale descargar.
- Lo que no se puede ver aquí (Word, Excel) se descarga al tocarlo.
- En el teléfono no hay «pasar encima»: se toca, se abre y ahí está descargar.

Casos de prueba (`e2e/nuevo-visor.escritorio.spec.ts`):
- Descargar un PDF desde el chat → baja con su nombre y no se abre el visor.
- Tocar un Word → se descarga y no se abre el visor.
- Destaco una foto en grande y paso a la siguiente → la siguiente no está destacada.

## 51. Preguntas sin contestar, menú que se recoge y «Año nuevo» (30 dic 2026, decisiones 258 a 260)

- **Pregunta sin contestar.** Si alguien me escribe algo que termina en signo de interrogación, al leerlo el punto azul se queda solo en contorno. Sigue así aunque después me escriba algo más, hasta que le conteste con un mensaje o con una reacción a su pregunta. Cuenta aunque la pregunta termine con un emoji.
- Se apaga en **Configuración > Notificaciones**, «Recordarme lo que me preguntan». Es de este equipo, no de la cuenta. De fábrica, prendido.
- **Menú.** Tablero, Equipo y Chats van arriba. Debajo de una raya con flecha va Buscar; la flecha lo recoge y así se queda en este equipo. El modo claro u oscuro sigue abajo, arriba de mi foto. En teléfono no cambia nada.
- **Fondo «Año nuevo».** Una ciudad de noche con fuegos artificiales de ocho tonos que suben, se abren y caen despacio. Salen en el inicio cada 1 o 2 segundos, a veces varios juntos, y nunca dos seguidos del mismo tono; dentro del tablero, más tenues y espaciados, y en claro no (decisión 306). Se apagan con «Animaciones de fondo» y con movimiento reducido.
- «Año nuevo» es el fondo de fábrica. Al publicarse les sale a todos una vez, aunque tuvieran otro; lo que elijan después se queda (decisión 268).

Casos de prueba (`chats.test.ts`, `e2e/nuevo-menu-y-preguntas.escritorio.spec.ts`):
- «¿Te sirve?» leída y sin contestar → contorno. Contesto «Sí» o reacciono → se quita.
- «¿Va? Yo digo que sí» no cuenta: no termina en pregunta.
- Lo que pregunto yo no me queda pendiente a mí.
- Recojo el menú y recargo → sigue recogido, y la luna sigue a la vista.
- Con movimiento reducido no hay fuegos.

## 52. El ancho en monitores grandes (30 dic 2026, decisiones 261 y 286)

- La ventana no tiene tope de ancho. A cada lado quedan 28 px hasta 1500 px de pantalla; de ahí el aire crece, y desde 1800 más despacio: 112 px a 1800, 122 a 1920 y 209 a 3008. Arriba y abajo siempre son 28. En teléfono sigue ocupando toda la pantalla.
- Las cinco columnas se reparten todo el ancho de la ventana. Desde 1915 px, al abrir Chats o una ficha se angostan y siguen las cinco a la vista. Con los dos abiertos caben desde 2255 px; entre 1915 y 2255, el tablero se recorre hasta la ficha abierta.
- Con menos de 1915 px, al abrir Chats o una ficha las columnas conservan su ancho y el tablero se recorre, como antes.
- En Equipo, cada persona puede medir hasta un quinto de la mesa, igual que una columna de Mi día.

Casos de prueba (`e2e/nuevo-ancho.escritorio.spec.ts`, `chats.test.ts`):
- A 1440, 1800 y 3008 px → quedan 28, 112 y 209 px a cada lado, y la foto se ve pareja a través de la ventana.
- A 1920 y a 3008 px → no queda hueco después de Hecho.
- Abro Chats o una ficha → las cinco columnas siguen completas.
- Con dos personas en Equipo → sus columnas no se estiran a media pantalla.

## 53. Tu chat (30 dic 2026, decisiones 262 a 267)

- **Dónde está.** En Chats, el primer renglón soy yo: mi foto, «Tú» y lo último que me mandé. Mis temas y su buscador siempre entran recogidos; se abren con la flecha (arriba si están recogidos, abajo si se ven), o solos al llegar con un mensaje arrastrado. Solo yo veo mi chat y mis temas, y no me mando avisos ni números sin leer.
- **Escribir.** Texto, fotos, archivos, ligas y notas de voz, como en cualquier chat. Lo que mando en menos de dos minutos queda junto. Debajo del último va la hora; dentro de un tema no, porque ahí va lo más nuevo arriba. Varios renglones son una lista que se palomea. Con teclado, Enter manda y Mayús+Enter baja de renglón; con el dedo, Enter baja y se manda con la flecha.
- **Temas.** Nombre de hasta 24 letras. El campo dice «Buscar tema»: busca sin acentos y, si ninguno se llama igual, ofrece crearlo. Los que usé al último van arriba. Un mensaje tiene un tema o ninguno. Abrir un tema enseña lo suyo en dos columnas, lo último arriba, y lo que escriba ahí ya lleva ese tema.
- **Lo mismo que en los demás chats** (decisión 295): al pasar el cursor, responder, reaccionar y tres puntos: destacar, poner tema, hacer pendiente, editar, elegir y eliminar. En el teléfono, dejando presionado. Se edita cuando sea, y una lista conserva sus renglones y lo palomeado que no cambió.
- **Elegir.** Tocar un mensaje lo elige. Con algo elegido, en el lugar de escribir salen: dejar de elegir, cuántos son y los tres puntos, que hacen lo mismo con todos juntos. El tema de cada mensaje va junto a su hora.
- **Hacer pendiente.** Todo lo elegido es un solo pendiente en Por hacer. El primer texto es el nombre; los demás van en las notas y las fotos, archivos y notas de voz se le adjuntan. Si solo hay una foto, se llama «Foto»; una liga sola se llama como su página; un texto de más de 120 letras se corta y va completo en las notas. El aviso dice «Quedó en Por hacer» con Abrir y Deshacer. Bajo el mensaje queda en qué columna va y lleva a la ficha. El mensaje no se borra.
- **Eliminar.** Un mensaje mío se elimina cuando sea, con Deshacer. Eliminar un tema no elimina sus mensajes: se quedan sin tema.
- Un archivo lleva descargar sobre él, y a un lado lo mismo que un texto. En un tema no hay lugar a un lado: todo va en los tres puntos de la esquina.

Casos de prueba (`tu-chat.test.ts`, `supabase/pruebas/tu-chat.test.ts`, `e2e/nuevo-tu-chat.*.spec.ts`):
- Me escribo → solo lo leo yo y no aparece en el chat con nadie.
- Pongo tema a un mensaje ajeno, o uno mío con un tema ajeno → no se puede.
- Tres elegidos con una foto → un pendiente con esa foto; elimino el pendiente → el mensaje conserva la suya.
- «jardin» encuentra «Jardín»; «ca» encuentra «Casa» y ofrece crear «ca».
- Elimino un tema y deshago → vuelve con sus mensajes.
- Dejo mis temas abiertos y recargo → entran recogidos y sin el buscador.



## 54. Calendario y apartar tiempo (30 dic 2026, decisiones 272 a 274, 277 a 281 y 283)

**Calendario**
- Se entra desde el menú, debajo de Mi día. Se ve por día, semana (así abre) o mes. La semana empieza en lunes.
- Cada cosa es una tarjeta con el color de su calendario. La que sigue va llena; lo que ya pasó, apagado; una raya marca la hora. Los ratos libres de una hora o más se dicen con palabras.
- Al abrir Chats se hace angosto, como el tablero, y nada se sale de la ventana.
- Picar un día lo abre. Al ver el día, en grande dice qué sigue y en cuánto.
- Lo de todo el día va arriba y no cuenta como ocupado.
- El color es de los nuestros, no el de Google (decisión 315): de entrada, el más parecido que no tenga otro calendario; se cambia en Configuración → Calendario. Azul, turquesa, salvia, arena, durazno, rosa, lila o grafito. Se recuerda en cada equipo.
- Cada calendario se oculta con un toque en el pie; se recuerda en cada equipo.

**Conectar mi calendario**
- Cada quien conecta el suyo, con la cuenta de Google que quiera (la de intra, un Gmail personal o varias), desde el pie del calendario o en Configuración → Calendario. Outlook e iCloud vienen después (`10`, B18).
- Salen las juntas de los calendarios que tiene a la vista en Google. No salen las canceladas, las que rechazó ni «desde dónde trabajo». La misma junta en dos calendarios sale una vez.
- Las juntas se leen de Google: al abrir, al volver a la pestaña, cada 5 minutos y al apartar. No se guardan en Mi día. Nadie más las ve.
- Cuentan para «lo que viene», para los choques y para proponer la hora al apartar. Las que en Google dicen «Disponible» no ocupan.
- **Picar una junta abre su detalle en Mi día**, en el panel de la derecha (en teléfono, a pantalla completa): cuándo es, cuánto dura y si se repite, «Entrar» a la videollamada si no ha pasado, lugar, teléfono con su PIN, clave, archivos, avisos, la descripción y los invitados con lo que respondieron. Arriba, el nombre de su calendario, y una raya de su color junto al título (decisión 316). Solo sale lo que la junta trae.
- La descripción se muestra como texto: conserva renglones, listas y ligas, nada más. Los invitados que son del equipo salen con su nombre y su foto, y llevan a su perfil. Caben 60; de ahí en adelante dice cuántos más.
- Lo de todo el día o de varios días se llama «Evento»; lo demás, «Junta».
- Desde Mi día no se edita ni se borra. Hasta abajo, «Cambiarla en Google» la abre allá; no sale en los calendarios que solo puedo ver, como el de días festivos.
- De un calendario que solo deja ver si está ocupado, no hay más que la hora.
- **Lo que aparto se guarda como evento en mi calendario de Google**, privado. Con varias cuentas, elijo en cuál.
- Si lo muevo o lo quito en un lado, cambia en el otro. Si lo moví en los dos, gana Mi día. Al terminar el pendiente se quita de Google; lo que ya pasó no se toca.
- Si Google deja de dar permiso a una cuenta, se dice y se ofrece volver a conectarla; las demás siguen.
- Al quitar una cuenta se devuelve el permiso. Lo apartado se queda en Mi día y pasa a la cuenta que quede.
- Qué se ve, qué se cambia y qué se guarda está en `/privacidad`, que se lee sin entrar. Si cambia una de las tres, cambia la página.

**Apartar tiempo**
- En los detalles de un pendiente sin terminar, «Apartar tiempo» propone una hora: el primer rato libre entre 9:00 y 20:00 de hoy; si no hay, de mañana.
- Se arrastra para moverlo y de la orilla para alargarlo, de 15 en 15 minutos, entre 8:00 y 21:00, con 30 minutos de mínimo. Con teclado, flechas; con Mayúsculas, alargan. Se puede hoy, mañana o pasado mañana.
- Si choca con otra cosa lo dice y ofrece la siguiente hora libre; se puede apartar igual.
- Uno por pendiente. Sale en el calendario con orilla, y picarlo abre el pendiente. Solo lo ve su dueño.
- Al terminar el pendiente, el rato que faltaba deja de salir.

**Lo que viene**
- Desde una hora antes, junto al título del tablero: cuánto falta, qué es y una raya que se llena. En los últimos 5 minutos, cuánto falta va en azul. Picarlo abre el calendario. Al abrir Chats se queda en su lugar, y la campana también.
- Si la junta tiene videollamada (Meet, Zoom, Teams o Webex), «Entrar» sale 5 minutos antes y hasta 10 después de empezar.

Casos de prueba (`calendario.test.ts`, `colores-calendario.test.ts`, `src/lib/calendario/*.test.ts`, `apartar-tiempo.test.ts`, `calendario-completo.test.ts`, `e2e/nuevo-calendario.*.spec.ts`):
- Son las 11:20 y no tengo nada → propone de 11:30 a 12:30.
- Aparté de 11:30 a 12:30 y muevo otro encima → «Choca con…» y ofrece las 12:30.
- Faltan 61 minutos → no sale lo que viene; faltan 60 → sale.
- Aparto para un pendiente ajeno → la base no lo deja.
- Tengo junta de 12 a 13 y aparto a las 11:54 → propone de 13:00 a 14:00.
- Dos calendarios del mismo color en Google → aquí salen distintos. Elijo uno → ese manda.
- Pico una junta en la semana o en el día → se abre su detalle y no se abre otra pestaña.
- La descripción trae una liga que no es de internet → queda solo el texto.
- Muevo en Google lo que aparté → se mueve en Mi día; lo borro allá → se quita aquí.
- Mi día abierto en dos equipos a la vez → un solo evento en Google.

## 55. Cumpleaños y aniversario (30 dic 2026, decisiones 269 y 270)

- El día de tu cumpleaños, o el día que entraste a intra, un personaje de pixeles y el pixelito de Claude llegan al encabezado del tablero con un regalo. Solo lo ve quien cumple.
- El personaje es el avatar de cada quien, si ya lo eligió (decisión 326): con casco en la obra y gorrito en el pastel. Si no, el de siempre, niña o niño. En fin de año (§56) también.
- Al abrirlo sale a pantalla completa. **Cumpleaños:** se apaga la vela del pastel. **Aniversario:** se pone un piso; el edificio tiene uno por año. La música suena solo al picar.
- Al cerrar, se quedan parados en la orilla de la ventana hasta que acabe el día. Al picarlos: «Verlo otra vez» o «Quitar». Se recuerda en cada equipo.
- Si ese día no abriste Mi día, te espera hasta tres días. El cumpleaños lo dice: «Fue el sábado, pero te guardamos pastel».
- El día que entras no es aniversario; el primero es al año.
- Con movimiento reducido no hay confeti ni cohetes.
- Las fechas no están en el código, porque el repositorio es público: van en el secreto `FECHAS_DEL_EQUIPO` (`docs/despliegue.md`). A cada pantalla solo llegan las de su dueño.

Casos de prueba (`sorpresas.test.ts`, `e2e/nuevo-sorpresas.*.spec.ts`):
- Entró un 10 de junio → al año, el 10 de junio dice «1 año en intra»; el 13 todavía, el 14 ya no.
- La abro y recargo → queda el recuerdo. La quito y recargo → nada.
- El secreto falta o viene mal → no hay sorpresas y el tablero abre igual.

## 56. Fin de año (31 dic 2026, decisión 285)

- El 31 de diciembre, un personaje de pixeles y el pixelito de Claude esperan en el inicio con un cohete: «Prende el último cohete». Le sale a todo el equipo.
- Si te saltas el inicio, te esperan adentro: en el encabezado en la computadora, y junto al «+» en el teléfono. No se van hasta que los piques; quien entra el 1 de enero los encuentra igual. El 2 ya no salen, para no juntarse con otra sorpresa (decisión 325).
- Al picarlos, el año que termina se vuelve cohetes y se junta como el que llega: «Mira hasta dónde llegaste. Y todo lo que lograste este año. Gracias por todo.» La música suena solo al picar.
- Al cerrar entras al tablero, y se quedan parados sobre el año nuevo en el encabezado, también en el calendario, hasta que acabe el 1 de enero. Al picarlos se ve otra vez. Se recuerda en cada equipo.
- El 31, ya visto, al lado del año nuevo sale lo que falta para las doce de cada quien. En el teléfono va sin segundos, y en el calendario angosto no sale. A las doce se va y queda el año.
- Si ese día también es tu cumpleaños o aniversario, primero va ese regalo.
- Con movimiento reducido no hay animación: sale el año nuevo con su mensaje.

Casos de prueba (`fin-de-ano.test.ts`, `e2e/nuevo-fin-de-ano.*.spec.ts`):
- El 30 de diciembre no hay nada; el 31 y el 1 de enero, sí; el 2 ya no.
- Lo prendo en el inicio y cierro → estoy en el tablero, con el número arriba. Recargo → sigue.
- Entro el 1 de enero sin haberlo visto → me espera, y dice «en 2026» en vez de «este año».

## 57. Grupos, chats fijos y no molestar (31 dic 2026, decisiones 287 a 292, 294 a 298 y 307 a 309)

La base está en `*_grupos.sql` y el servidor en `nucleo-grupos.ts`.

- **Grupos.** Se crean con «Nuevo grupo», al pie de Chats: eliges a dos personas o más y le pones nombre; sin nombre, se llama como su gente. Cada mensaje dice de quién es. No hay encuestas ni listas, ni administradores: cualquiera agrega o cambia el nombre y la foto, nadie saca a nadie y cada quien se sale. Quien entra ve los últimos 30 días.
- **Foto del grupo:** opcional. Sin ella salen dos caras encimadas.
- La página del grupo se abre al tocar su nombre: los monitos de cada quien, la foto, el nombre que se cambia ahí mismo, su gente (con la hora, si alguien está ocupado), agregar y salir, que se puede deshacer.
- **Los monitos:** de pie, está en Mi día; en su computadora, en junta (con un globo), ocupado o en no molestar (con audífonos); dormido, no está. Con el cursor o al tocarlo dice «Disponible», «En junta», «Ocupado», «No molestar» o «No está», con la bolita verde o roja de su foto (decisión 303).
- **Etiquetar.** Con «@» sale la gente del grupo. A quien etiquetan le aparece «@» en la lista y le cuenta aunque tenga el grupo en silencio. Si lo etiquetaron con una pregunta, al leerla queda el círculo de «te preguntó algo» hasta que escriba o reaccione.
- **«Visto» en un grupo** es cuando ya lo leyeron todos.
- **Al salir** ya no se ve nada del grupo. Si sale la última persona, el grupo se borra con sus mensajes.
- **Notificaciones:** «Ana · Diseño», o «Ana te etiquetó en Diseño». Lo silenciado no suena, salvo que me etiqueten; silenciar a una persona calla sus mensajes, no sus pendientes. No molestar calla todo, y lo que llegó mientras tanto no suena después: queda en la app.
- **Fijar y silenciar** se hacen desde la lista, en los tres puntos o dejando presionado. Lo fijo va arriba. Lo silenciado no suma al número.
- **Lo mío.** La flecha de «Tú» trae Destacados y mis temas. No molestar está en el menú de mi foto (decisión 305); es por 1 hora, 3 horas o hasta mañana a las 8, y se quita con un clic.
- **El punto de cada quien:** verde, está en Mi día; rojo, está en junta o en un rato que apartó; sin punto, no está. Dice hasta qué hora, nunca de qué es la junta. Solo cuenta mi calendario principal y lo de hoy; se actualiza cuando abro Mi día. La junta gana al no molestar, y ese al rato apartado.
- **Hacer pendiente:** cualquier mensaje se vuelve pendiente desde sus tres puntos, para mí o para otra persona. Uno solo es responsable, y lo que pasa con él sale en el chat con esa persona, nunca en el grupo.
- **Seleccionar varios** (decisiones 300, 301 y 304): «Seleccionar» en los tres puntos y se tocan los demás. «Hacer pendiente» saca una ficha por cada persona que escribió, ya asignada a ella (lo mío, para mí). Se ven una por una, «1 de 3», con las demás detrás. El título sale de su primer mensaje y la plática completa va en las notas de todas. Las fotos y archivos no se copian: solo se menciona su nombre. En los tres puntos de la barra: reaccionar y destacar todo; si todo ya está destacado, se quita.
- **Salir con algo escrito** (decisión 302): Esc o un clic fuera pregunta «¿Descartar?» en la misma ventana. Si faltan fichas, se quita «Solo esta» o «Todas». Sin cambios, cierra sin preguntar.
- **Tu avatar** se arma en Configuración, en Perfil: cuerpo, piel, peinado, pelo, ropa y un extra (lentes, gorra, audífonos, aretes, barba o moño).
- **El estado** se queda hoy, una semana o hasta que lo quite, y dice qué día se quita. Quien trae uno lleva tres puntitos en la foto, en todos lados: se lee con el cursor sobre los puntitos o al tocarlos.
- En el teléfono se empieza por la columna Hoy, y en el calendario el «+» se esconde con el menú abierto.

Casos de prueba (`grupos.test.ts`, `e2e/nuevo-grupos.escritorio.spec.ts`):
- Me preguntan algo con «@» en un grupo, lo leo y me salgo → queda el círculo. La misma pregunta sin etiquetarme → nada.
- Estado de una semana puesto el 31 de diciembre → «Se quita el jueves 7 de enero», también si lo veo el día 2.
- Dos personas de nombre Ana en el grupo → se etiquetan con nombre completo. «correo@Ana.mx» no etiqueta.
- Silencio un grupo donde me etiquetaron → sigue contando. Silencio un chat sin etiqueta → deja de contar.
- «Hasta mañana» a las 12:10 del 31 → termina el 1 a las 8 de mi zona.
- Una junta de todo el día o que marqué como disponible → no me pone en rojo.

En la base (`supabase/pruebas/grupos.test.ts` y `nucleo-grupos.test.ts`):
- Alguien de fuera del grupo → no ve ni sus mensajes, ni sus archivos, ni que existe.
- Entro hoy → veo lo de hace 29 días y no lo de hace 31.
- Silencio el grupo y me etiquetan → suena. Con no molestar → no.

## 58. Fuegos artificiales en el chat (31 dic 2026, decisión 310)

- Un mensaje con 🎆, solo o con texto, lanza una ráfaga de fuegos sobre el chat: unos 6 segundos en los que se hace de noche. Vale en cualquier chat, de persona o de grupo.
- Salen al mandarlo, al llegar si tengo el chat abierto, y si no, la primera vez que lo abro. Lo ya leído no los repite.
- Si había varios sin leer, sale una sola ráfaga. Mientras se ven se puede seguir escribiendo.
- Con movimiento reducido no salen.
- Es por fin de año: se quita a mano cuando Eyder lo pida.

Casos de prueba (`globos.test.ts`, `e2e/nuevo-grupos.escritorio.spec.ts`):
- «Feliz año 🎆» → fuegos. «🎉» → nada.
- Llega con el chat cerrado y lo abro → salen. Me salgo y vuelvo → ya no.

## 59. Quitar a alguien del equipo (31 dic 2026, decisión 311)

- Se borra todo lo suyo y no se puede deshacer: su tablero, las fichas que envió y las que le enviaron, sus mensajes, archivos, plan, calendario y avisos. Sale de los grupos; el que se queda sin gente se borra.
- Lo de los demás sigue igual. Si alguien esperaba su visto bueno, deja de esperarlo.
- No hay botón: es una migración que llama a `privado.quitar_del_equipo(correo)`. Corre completa o no corre.
- Antes se suspende su cuenta de Google: si no, al volver a entrar se le crea un tablero vacío.
- Sus archivos ya no los puede abrir nadie, pero siguen ocupando espacio hasta que se borra su carpeta en Storage.

Casos de prueba (`supabase/pruebas/quitar-del-equipo.test.ts`):
- Se quita a alguien con fichas, chats y grupos → su id no queda en ninguna tabla.
- Una ficha entre otras dos personas → sigue igual.
- Un correo que no existe → no borra nada. Desde la app → no se puede.

## 60. Más para el avatar (31 dic 2026, decisión 312)

- El avatar se arma con quince partes, en cuatro pestañas: Cara, Pelo, Ropa y Accesorios. Se combinan todas a la vez: gorra, lentes y barba ya no comparten lugar.
- El dado arma uno al azar. Los accesorios salen pocas veces, para que se entienda.
- El monito se queda a la vista mientras se recorren las opciones. Sin mascotas.
- Quien ya tenía el suyo lo conserva igual. Lo nuevo se agrega al final de cada lista, porque se guarda el número de cada opción.
- En la mesa (en junta o concentrado) no se ve lo de la mano ni lo de la espalda. En no molestar, los audífonos toman el lugar de lo que traiga en la cabeza.

Casos de prueba (`grupos.test.ts`, `supabase/pruebas/grupos.test.ts`, `e2e/nuevo-grupos.escritorio.spec.ts`):
- Uno de seis números, con lentes de sol → los conserva.
- 3,000 mezclas en sus tres poses → ninguna se sale de su lugar ni se queda sin color.
- Elijo lentes y luego gorra → trae las dos.

## 61. Robots en los grupos (31 dic 2026, decisiones 313, 314 y 317)

Cómo se conecta uno: `docs/robots.md`.

- Los crean solo Mixel, Larry y Eyder, en Configuración → Robots: nombre, avatar y un enlace para conectarlo. Sin topes ni reglas de formato: quien lo crea decide cómo se comporta.
- Se mete a un grupo igual que a una persona: en «Agregar», debajo de la gente, salen «Tus robots». A los demás no les salen.
- Ya adentro, todo el grupo lo ve con los demás y dice de quién es. Quien lo creó lo configura o lo quita desde ahí.
- Lo que escribe es un mensaje como cualquiera, con su avatar y la palabra «Robot». Se silencia el grupo como siempre.
- No es una persona: no sale en Equipo, no se le envían pendientes y no se etiqueta. Solo escribe; no lee el grupo.
- Su avatar es de otra familia, la del bichito de Claude: forma, color, ojos, algo en la cabeza y un detalle. Nadie más lo puede usar.
- Al eliminarlo se va de sus grupos; se puede deshacer. Lo que dijo se queda con su nombre.
- Su enlace es la llave: solo lo ve quien lo creó. Recibe lo mismo que un webhook de Slack y lo deja en texto simple. Lo que no cabe en un mensaje sigue en otro.
- El grupo ve cuando alguien mete o quita un robot. Si su dueño sale del grupo, el robot también.
- Avisa al teléfono como cualquier mensaje del grupo: respeta el silencio, el horario y no molestar.

En la foto del grupo, cada quien dice su nombre y cómo está al pasar el cursor o al tocarlo; al irse o al tocar fuera, se quita.

Casos de prueba (`robots.test.ts`, `src/lib/robots/*.test.ts`, `supabase/pruebas/robots.test.ts`, `e2e/nuevo-robots.escritorio.spec.ts`, `e2e/nuevo-grupos.escritorio.spec.ts`):
- Creo uno, lo armo y lo meto a un grupo → aparece con los demás; lo quito → ya no.
- Escribo @ en su grupo → salen las personas, el robot no.
- Alguien sin permiso intenta crear uno → la base no lo deja. El enlace, solo lo ve su dueño.
- Manda a un enlace que no existe → 404. Está en dos grupos → escribe en los dos. Eliminado → ya no escribe.
- Le doy clic a alguien y muevo el cursor → su letrero se quita.

## 62. Claude en los grupos y los chats (1 ene 2027, decisión 318)

- Desde Claude veo mis grupos y mis chats, con lo último y lo que falta por leer, y leo lo que se dijo en uno. Solo los míos: la base decide, igual que en la página.
- Leer desde Claude no marca nada como leído: no le sale «Visto» a nadie.
- Escribe y manda archivos a un grupo mío. Aparece como «Mensaje de Claude», avisa como cualquier mensaje y «@Ana» etiqueta.
- El grupo se pide por su nombre completo o su id. Con dos iguales, pregunta.
- «Tu chat» no se lee desde ahí.

Casos de prueba (`src/lib/mcp/herramientas.test.ts`):
- Escribo en «diseno» → va a «Diseño». En «Vent» → no va a ningún lado y dice cuáles hay.
- Digo persona y grupo a la vez, o ninguno → no manda nada.
- Leo un grupo con un robot → sale con su nombre. Lo que no he leído sigue sin leer.

## 63. El orden de Configuración (1 ene 2027, decisión 319)

- **En Configuración está todo; el menú de mi foto solo trae lo de diario:** el fondo y cuánto se ve, mi estado, no molestar y Configuración (en teléfono, también el tema e Inicio). Las animaciones y las notificaciones se ajustan una vez, así que van adentro.
- Mi foto, arriba, es el **Perfil**. Lo demás va en grupos: **Apariencia** y **Notificaciones**; **Pendientes** (Etiquetas, Se repiten, Archivo); **Conexiones** (Calendario, Robots); y al final Atajos, que en teléfono no sale.
- **Apariencia** junta tema, fondo, cuánto se ve, animaciones y los colores del chat. **Notificaciones** junta recibirlas, mi horario, no molestar y recordarme lo que me preguntan. Ya no hay sección Chat.
- **Se repiten** enseña la lista ahí mismo, sin abrir otra ventana.
- La barra del fondo se llama **Transparencia del fondo**. Cada opción del menú de mi foto lleva su icono.
- Todas las secciones usan los mismos renglones y botones. El rojo del bote solo sale al pasar encima.

Casos de prueba (`e2e/nuevo-configuracion.escritorio.spec.ts`, `e2e/configuracion.escritorio.spec.ts`):
- El menú de mi foto no lleva interruptores; «Poner mi estado» abre Perfil.
- Cambio el tema y el fondo desde Apariencia → el tablero cambia al momento.
- Prendo no molestar en Notificaciones → empieza en una hora; lo paso a «Hasta mañana»; lo apago.

## 64. Quién leyó en un grupo (1 ene 2027, decisión 320)

- Bajo mi último mensaje de un grupo dice quién ya lo leyó: «Visto por Ana y Diego». Al tocarlo sale la lista, con quien aún no lo lee.
- Cuando lo leyeron todos, dice «Visto por todos».
- Solo cuentan las personas que están en el grupo. Un robot no lee, así que no aparece ni hace falta.
- Quien entró después de que lo escribí tampoco cuenta.

Casos de prueba (`src/lib/tablero/chats.test.ts`, `supabase/pruebas/nucleo-grupos.test.ts`):
- Lo leyeron dos de tres → sus nombres, y el tercero en «Aún no lo lee».
- Lo leyeron todos y hay un robot en el grupo → «Visto por todos».

## 65. Dictar y nota de voz (1 ene 2027, decisión 321)

- En el campo del chat hay dos iconos: el **micrófono dicta** (lo que digo se escribe, y lo corrijo antes de mandarlo) y las **rayitas graban** una nota de voz.
- Al pasar el cursor, las rayitas se mueven poquito. El micrófono, no. Mientras dicta, late. Con movimiento reducido, nada se mueve.
- Lo dictado se agrega a lo que ya estaba escrito. Esc deja de dictar sin cerrar el chat.
- Lo transcribe el navegador. Si el navegador no sabe dictar, el micrófono no sale.

Casos de prueba (`src/lib/tablero/dictado.test.ts`, `e2e/voz.escritorio.spec.ts`).

## 66. Una cita entre nosotros llega al chat (1 ene 2027, decisión 322)

- Cuando alguien del equipo hace una cita en Google Calendar e invita a otros del equipo, a cada uno le llega **en su chat personal con quien la hizo**, nunca en un grupo. Con cliente o sin cliente: a la gente de fuera no le llega nada.
- Es un aviso más del chat (sección 68), con su día en una hojita de calendario. Al tocarla se abre el calendario en ese día.
- Una sola vez por cita y persona; algo que se repite cuenta como una. Si cambia de hora, el mismo aviso lo dice; si se cancela, también.
- Mi día se entera al leer un calendario conectado: al abrirlo, al volver a la pestaña y cada cinco minutos, de quien invita o de quien recibe. Si ninguno de los dos conectó el suyo, no llega.
- No se avisan las que ya existían antes de tener esto, las que ya pasaron ni las que rechacé.
- Si elimino el mensaje, no vuelve a llegar.

Casos de prueba (`src/lib/calendario/citas.test.ts`, `supabase/pruebas/citas-en-el-chat.test.ts`, `calendario-completo.test.ts`, `e2e/nuevo-citas.escritorio.spec.ts`).

## 68. Los avisos del chat (1 ene 2027, decisión 324)

- Cada aviso va en una **placa** baja y plana, de dos renglones: el pendiente y qué pasó, con para cuándo es si se pidió o urge (si no, la hora). Los que llegan seguidos comparten placa.
- **Su seña va a la derecha, chica:** bandeja (te lo piden), avión (lo pediste), palomita verde en un aro (terminado o aprobado), aro ámbar punteado (falta tu respuesta), flecha de regreso (le falta). Llena solo una: urge, en rojo.
- **La cita lleva una hojita de calendario con el día adentro.** Cancelada: el título va tachado.
- No hay más colores: el color solo avisa.
- Tocar la placa abre el pendiente; la cita abre el calendario en su día. Los avisos de un grupo («Ana agregó a Diego») siguen en un renglón.

Casos de prueba (`src/lib/tablero/nuevo.test.ts`, `e2e/nuevo-citas.escritorio.spec.ts`):
- Una cita y un pendiente seguidos → una sola placa; la cita con su día y el pendiente con su seña.
