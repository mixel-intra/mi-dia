# 08 · Backlog

Una fase por sesión de Claude Code. Cada fase termina con algo que se puede **comprobar**: pruebas que pasan y capturas comparadas contra el prototipo.

Orden pensado para que cada fase deje algo usable y la siguiente se apoye en ella.

---

## Fase 0 · Decisiones y arranque

**Hacer**
- [ ] Mixel decide el stack: lenguaje, framework de interfaz, base de datos, autenticación, tiempo real, dónde se despliega. Ver `10-pendientes-abiertos.md`.
- [ ] Crear el repo con este paquete adentro.
- [ ] Proyecto base que levanta, con pruebas y lint funcionando.
- [ ] Llenar la sección "Stack y comandos" de `CLAUDE.md`.
- [ ] Decidir cómo se comparan capturas contra el prototipo (por ejemplo, Playwright).

**Terminado cuando:** un comando levanta el proyecto, otro corre las pruebas, y `CLAUDE.md` los nombra.

---

## Fase 1 · Datos y cuentas

**Hacer**
- [ ] Migraciones a partir de `db/schema.sql`, ajustadas al stack.
- [ ] Autenticación y espacio de trabajo: cada persona entra con su cuenta.
- [ ] Permisos: cada quien solo ve su tablero; el remitente solo lee lo que envió (`05`, sección Permisos).
- [ ] Función única para "hoy" en la zona horaria del usuario. Todo lo demás la usa.
- [ ] Datos de ejemplo equivalentes a los del prototipo, para desarrollo.

**Terminado cuando:** pruebas de la sección 0 de `02` pasan (zona horaria, días hábiles, día y noche) y una persona no puede leer fichas de otra.

---

## Fase 2 · El tablero

**Hacer**
- [x] Cinco columnas fijas, fichas ordenadas, conteo por columna.
- [x] Mover fichas: arrastre con ratón, con dedo (mantener presionado) y con teclado.
- [x] Palomita para marcar hecho y deshacer.
- [x] Crear rápido con "+" y crear con detalle con "Nuevo".
- [x] Hoja de la ficha: vista limpia y "Más detalles".
- [x] Eliminar.
- [x] Aviso inferior con "Deshacer".
- [x] Diseño adaptable: escritorio con desplazamiento horizontal propio; teléfono con una columna a la vez y selector.

**Terminado cuando:** pasan los casos de las secciones 1 y 2 de `02`; **el arrastre funciona en un teléfono real** (iPhone y Android); captura a 1280 px y a 390 px comparada con el prototipo.

**Pendiente:** probar el arrastre en un iPhone y en un Android reales (lo prueban Mixel o Eyder; en Chrome con toque emulado ya pasa).

---

## Fase 3 · Estatus, avance, filtros y vistas

**Hacer**
- [x] Último estatus con historial.
- [x] Avance opcional: barra deslizable, acomodo a múltiplos de 5, 100% manda a Hecho.
- [x] Búsqueda y filtros con pastillas.
- [x] Vista expandida y compacta, guardada por usuario.

**Terminado cuando:** pasan los casos de las secciones 6, 7, 14 y 15 de `02`.

---

## Fase 4 · Delegar

**Hacer**
- [x] Enviar una ficha a otra persona; llega a su Recibidos.
- [x] Panel de Enviados: por persona, filtros (Abiertos por defecto), estatus, avance.
- [x] Conversación dentro de la ficha enviada, con no leídos.
- [x] Retirar mientras siga en Recibidos.
- [x] El toque: uno por día, línea en la conversación, marca "Urge".
- [x] Que todo llegue en tiempo real al otro, sin recargar.

**Terminado cuando:** pasan los casos de las secciones 3, 4 y 5 de `02`, probados con **dos cuentas reales en dos navegadores**.

**Pendiente:** la prueba con dos cuentas reales en dos navegadores. Necesita que alguien del equipo entre con su cuenta de intralabs.ai: Mixel y Eyder, por ejemplo. Lo demás pasó con cuentas simuladas en PGlite y en `/prueba`.

---

## Fase 5 · Campana

**Hacer**
- [x] Los seis tipos de aviso de `04`, creados por la operación que los origina.
- [x] Orden: rojos, verdes, resto. Globo rojo si hay toque.
- [x] Cada aviso lleva a su lugar.
- [x] "Marcar todo como visto".
- [x] Entrega en tiempo real.

**Terminado cuando:** pasan los casos de `04`.

---

## Fase 6 · El día

**Hacer**
- [x] Empezar el día: se abre solo una vez, candidatos con puntaje, lo que ya traes en Hoy, mover a Hoy y regresar a Por hacer.
- [x] Anillo "Hoy" con la regla de hecho o avanzado.
- [x] Cerrar el día: visible desde las 17:00 hora local, marcador, Mañana o Después, consejos.
- [x] Racha por días hábiles; roja con 5 o más.
- [x] Modo concentración con la campana filtrada.
- [x] Pie de página: los cinco estados (`03`, sección Pie de página).
- [x] Botones fijos en los dos diálogos; solo la lista se desplaza.
- [x] Encender «Mi plan de hoy» en el filtro Fecha (la regla ya existe: `enPlan` en `coincide`; decisión 85).
- [x] Registrar en `activity_days` el día en que se termina algo (el avance que sube ya lo registra `cambiar_avance`, decisión 83).

**Terminado cuando:** pasan los casos de las secciones 8 a 13 de `02`, incluidos los de hora (16:59 y 17:00) con reloj simulado en las pruebas.

---

## Fase 7 · Cielo, reloj y pulido

**Hacer**
- [x] Reloj del día con sol y luna.
- [x] Cielo por hora desde `design/sky.json`, con transición.
- [x] Paleta nocturna de 19:00 a 6:00.
- [x] Cielo vivo: nubes, pájaro, estrellas, estrella fugaz.
- [x] Todas las animaciones de `07` cuyos elementos ya existen. Las demás llegan con su elemento: anillos y racha, armado de los diálogos y botón del día (Fase 6), avance, menús y filtros (Fase 3), Enviados (Fase 4), campana (Fase 5).
- [x] Confeti chico y grande.
- [x] Ilustraciones de amanecer y anochecer.
- [x] `prefers-reduced-motion`.

**Terminado cuando:** capturas a las 9:00, 13:00, 17:30, 18:30 y 22:00 (hora simulada) coinciden con el prototipo a la misma hora; con movimiento reducido no se anima nada.

**Para la Fase 6 (hecho en la Fase 6):** las escenas van arriba de los diálogos de empezar y cerrar el día, el botón del día vive dentro de `.daypill` (`RelojDelDia.tsx`, como `children`) y el confeti grande sale en plan cumplido, racha de 5 y cierre con todo cumplido.

---

## Fase 8 · Calidad

**Hacer**
- [x] Recorrido completo con teclado y con lector de pantalla (automático: axe y teclado; con VoiceOver o TalkBack real, pendiente).
- [x] Rendimiento en teléfono de gama media: el vidrio con desenfoque es caro. Medir y, si hace falta, bajar el desenfoque en teléfono (medido en emulación; en un teléfono real, pendiente; decisión 109).
- [x] Estados vacíos, errores de red, y qué pasa sin conexión (decisión 107).
- [x] Revisión de la interfaz contra `06` por alguien que no la construyó (o un subagente con contexto limpio).

**Terminado cuando:** el equipo de intra lo usa una semana sin perder datos.

---

## Lo que sigue (pedido por Eyder el 2 dic; propuesta, falta decidir)

Lo chico ya se hizo (decisión 117). Las fases 9 y 10 tienen prototipo para probar en `/prueba/ideas` (solo en desarrollo). Lo demás se agrupa en fases; cada una necesita diseño (con referencias de Mobbin) y casi todas una migración. El orden es la recomendación de Claude.

### Fase 9 · Etiquetas propias
- [ ] Cada persona crea sus etiquetas (nombre e icono de línea o punto de color tenue). Reemplazan a las cinco fijas (decisión 75). Sin hashtags.
- [ ] La etiqueta es de quien la pone, no de la ficha: lo que envío no lleva mi etiqueta; quien lo recibe le pone la suya. Cada quien filtra y busca con las suyas (tablero y Enviados).
- [ ] Etiqueta especial «Lo tiene Claude» (cowork): icono animado y un recordatorio discreto para revisar si ya terminó. Con el conector (decisión 115) Claude puede escribir el estatus él mismo.
- Por decidir: color contra «el color es señal» (propuesta: icono de línea y tono tenue, nunca rojo, verde ni azul); cuántas etiquetas por ficha (propuesta: una).

### Fase 10 · Prioridad en cuadrante
- [ ] En lugar de alta, media y baja: un punto que se coloca en un cuadrante de dos ejes. Propuesta: impacto (poco a mucho) y esfuerzo (rápido a largo). La urgencia ya la dan la fecha de entrega y el toque.
- [ ] Vista opcional «Cuadrante»: todas las fichas abiertas como puntos o fichas chicas, para ver cómo está repartido el trabajo.
- [ ] Las sugerencias de «Empezar mi día» usan el cuadrante (mucho impacto y rápido, primero).
- Por investigar antes de construir: Eisenhower (urgente e importante) contra impacto y esfuerzo; cómo se coloca el punto con el dedo.

### Fase 11 · El día, segunda vuelta
- [ ] Meta de avance del día: al planear, «hoy llego a 60%»; una marca fina en la barra y al cerrar se ve si se cumplió.
- [ ] «En espera de alguien más»: lo que ya hice y ahora depende de un tercero cuenta como cumplido en el plan de hoy.
- [ ] Al cumplir el plan con tiempo de sobra: un mensaje que ofrece avanzar algo más (toca B3).
- [ ] Mensajes de ritmo según la hora y lo avanzado (uno al día como máximo, tono humano).

### Fase 12 · Perfil, archivo y buscador grande
- [ ] Perfil: foto, puesto, un estado corto.
- [ ] Archivar lo de Hecho (resuelve B10) y un lugar para consultarlo.
- [x] Buscador grande con F o / (decisión 118). Falta: cómo se abre en teléfono.

### Fase 13 · Calendario y recurrentes
- [ ] Vista de mes, semana y día. Dos fechas distintas: «fecha de entrega» (cuándo lo esperan) y «día en que lo trabajo» (cuándo lo programo yo); horas estimadas, opcional.
- [ ] Pendientes que se repiten (cada mes el día 2, a Hoy), con su etiqueta y su lugar en el cuadrante.

### Fase 14 · Integraciones (decide Mixel: cuentas y permisos)
- [ ] El toque también llega por Slack (mensaje directo). Recomendación: Slack, no correo.
- [ ] Google Calendar: botón para pedir una junta desde la ficha y mini vista de la siguiente junta.
- [ ] Adjuntar archivos en las notas.

Sin aclarar: el requerimiento «creación de las tareas» (21) y el 26.

---

## Después (no construir ahora)

Ideas que salieron y se dejaron fuera a propósito:

- Integración con calendario (bloquear tiempo en concentración).
- Notificaciones push, por correo o por WhatsApp.
- Hora de cierre configurable por persona.
- Que cumplir el plan antes de las 17:00 permita cerrar antes.
- Días festivos en la racha.
- Columna "Esta semana".
- Aviso cuando alguien sube el avance.
- Reenviar a un tercero un pendiente recibido.
- Temporizador o pomodoro (rechazado, no solo pospuesto).
- Pendientes que nacen de una conversación de la plataforma intra.

---

## Qué quitar del prototipo al construir

- El selector "Solo para probar: entrar como".
- Todo el bloque "Simulaciones" del menú y la barra para simular la hora. Su equivalente en el producto son las pruebas con reloj simulado.
- "Restablecer ejemplo".
- Los datos de ejemplo.
