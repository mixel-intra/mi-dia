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

## Paquete 1 (dic 2026)

Viene de `REQUERIMIENTOS-paquete-1.md`. Un bloque a la vez. Los bloques 5 y 6 se construyeron seguidos porque Eyder lo pidió (4 dic).

1. [x] **Cuadrante fuera y ficha a dieta** (puntos 15, 1, 2, 3, 4, 5). Construido el 4 dic, sin publicar.
2. [x] **Repetir** (punto 6). Construido el 4 dic, sin publicar. La lista de reglas va en el bloque 5.
3. [x] **Enviados y tarjetas** (puntos 7, 8, 9, 10). Construido el 4 dic, sin publicar.
4. [x] **Avisos con historial** (punto 11). Construido el 4 dic, sin publicar.
5. [x] **Configuración, archivo, buscador y atajos** (puntos 12, 13). Construido el 4 dic, sin publicar.
6. [x] **Cierre del día y cuenta** (punto 14). Construido el 4 dic, sin publicar.

Pendiente aparte: borrar `tasks.priority`, `tasks.tag_id` y `tags` en una migración posterior, ya publicado el bloque 1.

## Paquete 2 (dic 2026)

Viene de `CAMBIOS-paquete-2.md`. Se construyó de un jalón porque Eyder lo pidió (5 dic).

1. [x] **Bienvenida y foto de fondo** (puntos 1 y 2). Construido el 5 dic, sin publicar.
2. [x] **Entrada al tablero y estilo nuevo, con fondo de columna regulable** (puntos 3 y 4). Construido el 5 dic, sin publicar.
3. [x] **Teléfono: título que cambia de columna, «+» flotante y menú** (punto 5). Construido el 5 dic, sin publicar.
4. [x] **Enviados rediseñado, con «Te toca»** (punto 6). Construido el 5 dic, sin publicar.
5. [x] **Ficha como página de detalle** (punto 7). Construido el 5 dic, sin publicar.

6. [x] **Pulido después de publicarlo** (5 dic; `02` §23, decisiones 163 a 170): la franja y la ficha que se salía, crear al centro, Enviados sin rojo y con el chat en una caja, sección Archivo, y en teléfono columnas sin marco, icono de Enviados, anillo con «Cómo vas» y hoja corta para crear.
7. [x] **Ajustes del 6 de diciembre** (`02` §24, decisiones 172 a 177): foto y paleta por la hora, bienvenida con solo «Ver tablero», crear arriba en teléfono sin desplazar la página, palomita en vez de «Listo», raya de la columna con su color y toque ámbar.
11. [x] **Pedir visto bueno en lo propio** (10 dic; `02` §33, decisión 203).
10. [x] **Conversaciones y pedir visto bueno** (9 dic; `02` §30, decisiones 193 a 196): panel con «Te toca» y «Esperando respuesta», responder ahí mismo, despachar, marca en la tarjeta, «Pedir visto bueno» para quien recibe e iconos de Enviados del mismo trazo. Ajustes de la noche (`02` §31, decisiones 197 a 201): mensajes fuera de la campana, panel en tres partes, «Visto», «Pedir visto bueno» en la tarjeta y notas con tope y vista completa.
9. [x] **Ajustes del 9 dic** (`02` §29, decisiones 190 a 192): el aviso siempre dice quién, las notas crecen, «En espera» para quien cerró algo que pide visto bueno, y visto bueno desde Claude. Queda abierto cómo se ven los chats que esperan respuesta (propuesta en un artefacto; `10`).
8. [x] **Notas de voz en el chat** (6 dic; `02` §25, decisión 178): grabar hasta 2 minutos y oír, en la conversación de lo enviado.
9. [x] **Arreglos del 6 de diciembre** (`02` §26, decisiones 179 a 181): «Más detalles» abre arriba, archivar junto al título en teléfono, la fecha ya no se encima y «Nadie».
10. [x] **Ajustes de la tarde del 6 de diciembre** (`02` §27, decisiones 183 a 187): sin «Empezar mi día», Esc regresa al inicio, la ficha se recoge al cerrar, sin palomita en escritorio y filtro por mi etiqueta en Enviados.
11. [ ] **Clientes** (pedido del 6 dic; `10`, B): catálogo que solo crea el administrador, opcional en la ficha. Falta que Eyder confirme dónde va.

No se construye (punto 8 del documento): planear sobre el tablero, vista de calendario, «Lo hago el», concentración nueva, IA, cuadrante, «N juntas hoy», video, botón «Ver bienvenida», simulador de hora y datos de ejemplo.

---

## Después (no construir ahora)

Ideas que salieron y se dejaron fuera a propósito:

- Integración con calendario (bloquear tiempo en concentración).
- Notificaciones por correo o por WhatsApp (las del sistema ya están: `docs/02` §42).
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
