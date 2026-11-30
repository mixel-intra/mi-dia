# Mi día — tablero personal de pendientes

Producto de intra. Kanban personal con ritual de inicio y cierre del día, delegación tipo correo con seguimiento, y una interfaz sobria de vidrio con un cielo que cambia por hora.

## Fuente de verdad

- `prototype/index.html` es el comportamiento y la apariencia de referencia. Ábrelo y compáralo antes de dar algo por terminado.
- Si un documento contradice al prototipo, gana el prototipo. Corrige el documento.
- El prototipo guarda todo en localStorage y simula a otras personas. No copies esa arquitectura: copia las reglas y la interfaz.

## Qué leer según la tarea

- Reglas (plan, cierre, racha, toque, avance): `docs/02-reglas-de-negocio.md`
- Pantallas y textos: `docs/03-flujos-y-pantallas.md`
- Campana y avisos: `docs/04-notificaciones.md`
- Tablas y operaciones: `docs/05-modelo-de-datos.md` y `db/schema.sql`
- Colores, vidrio, cielo, reloj: `docs/06-diseno.md`, `design/tokens.css`, `design/sky.json`
- Animaciones: `docs/07-animaciones.md`
- Qué sigue: `docs/08-backlog.md`
- Por qué algo es como es: `docs/09-decisiones.md`
- Lo que no está decidido: `docs/10-pendientes-abiertos.md`

Lee solo el documento que la tarea necesita. No los cargues todos.

## Reglas que no se negocian

- IMPORTANTE: el color es señal, nunca decoración. Nada de arcoíris ni degradados llamativos. Rojo = urge o vencido. Verde = hecho o avance. Azul = acento y "Hoy".
- No agregues botones, pantallas ni opciones que no estén en el prototipo o en el backlog. Menos es el criterio.
- Sin emojis en la interfaz. Iconos SVG de línea, los de `design/icons/`.
- Todos los textos de interfaz en español de México, tono directo y humano, sin signos de exclamación.
- "Hoy" significa "trabájalo hoy", no "termínalo hoy".
- El día y la hora se calculan en la zona horaria del usuario, nunca en UTC ni en la del servidor.
- Respeta `prefers-reduced-motion`: sin animaciones ni confeti.
- No construyas integraciones externas (calendario, Slack, correo, push) hasta que el backlog lo pida.

## Flujo de trabajo

- Una fase del backlog por sesión. Empieza en modo plan, propón el plan, y luego implementa.
- Cada regla de `docs/02-reglas-de-negocio.md` trae casos de prueba: conviértelos en pruebas automatizadas y córrelas.
- Para interfaz: toma captura de tu resultado y compárala con el prototipo a la misma hora simulada y el mismo ancho. Lista las diferencias y corrígelas.
- Al terminar una fase: actualiza `docs/BITACORA.md` (qué se hizo, qué falta, qué decidiste) y haz commit.
- Si algo no está definido, no lo supongas: anótalo en `docs/10-pendientes-abiertos.md` y pregunta.
- Al compactar, conserva la lista de archivos modificados, los comandos de prueba y la fase en curso.

## Stack y comandos

POR DEFINIR por Mixel. Cuando se decida, escribe aquí: lenguaje, framework, base de datos, cómo levantar el proyecto, cómo correr pruebas y lint.
