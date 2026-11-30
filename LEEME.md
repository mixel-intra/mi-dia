# Mi día — paquete de traspaso para construir el producto

> **Estado al 30 nov 2026:** el stack ya está decidido (`docs/09-decisiones.md`, 52 a 62) y la Fase 0 está hecha. Para trabajar con tu Claude: `docs/como-trabajar.md`. Para saber cómo se publica: `docs/despliegue.md`. Lo de abajo es el traspaso original de Eyder.

Para: Mixel · De: Eyder · 29 nov 2026

Este paquete contiene todo lo que se definió del tablero "Mi día" (nombre de trabajo; el nombre comercial sigue abierto) para pasarlo de prototipo a producto real con Claude Code.

## Qué es

Un tablero personal de pendientes tipo kanban, con tres cosas que lo distinguen:

1. **El día como ritual.** Empiezas tu día eligiendo qué vas a trabajar, y lo cierras viendo cómo te fue. Racha por días hábiles.
2. **Delegar como correo.** Mandas un pendiente a alguien, le cae en su "Recibidos", y tú lo sigues desde "Enviados": estatus, avance, conversación y un "toque" cuando urge.
3. **Sobrio y vivo.** Vidrio esmerilado, color solo como señal, y un cielo que cambia con la hora.

## Qué hay aquí

| Carpeta / archivo | Para qué sirve |
| --- | --- |
| `prototype/index.html` | **El prototipo funcionando.** Ábrelo en el navegador. Es la referencia de comportamiento y de apariencia. |
| `prototype/src/` | Las fuentes del prototipo (HTML+JS y CSS por capas) y `build.py` para rearmarlo. |
| `CLAUDE.md` | Instrucciones cortas que Claude Code lee en cada sesión. Va en la raíz del repo. |
| `docs/01-producto.md` | Visión, principios y lo que NO es. |
| `docs/02-reglas-de-negocio.md` | Todas las reglas, con casos de prueba. |
| `docs/03-flujos-y-pantallas.md` | Pantallas, flujos y textos. |
| `docs/04-notificaciones.md` | Qué avisa, a quién, con qué color y a dónde lleva. |
| `docs/05-modelo-de-datos.md` | Tablas, campos, valores derivados y operaciones. |
| `db/schema.sql` | El esquema en SQL (PostgreSQL) listo para adaptar. |
| `docs/06-diseno.md` | Tokens, vidrio, cielo por hora, reloj, tipografía. |
| `docs/07-animaciones.md` | Cada animación: dónde, cuánto dura, cuándo se apaga. |
| `docs/08-backlog.md` | Trabajo por fases, con criterio de terminado en cada una. |
| `docs/09-decisiones.md` | Bitácora de decisiones: qué se decidió y por qué. |
| `docs/10-pendientes-abiertos.md` | Lo que falta decidir y los supuestos sin confirmar. |
| `docs/BITACORA.md` | Bitácora de construcción: Claude Code la va llenando sesión por sesión. |
| `design/tokens.css`, `tokens.json` | Colores, sombras, radios y tipografía extraídos del prototipo. |
| `design/sky.json` | La tabla del cielo por hora. |
| `design/icons/` | Los iconos en SVG. |
| `design/referencia-visual.html` | Una página para ver de un vistazo colores, cielo por hora, iconos y notificaciones. |
| `prompts/arranque.md` | Los prompts para arrancar en Claude Code, fase por fase. |

## Cómo arrancar (5 pasos)

1. Abre `prototype/index.html` y úsalo 10 minutos. En el menú `···` están las simulaciones (hora, racha, plan cumplido, detalle del cielo) y "Solo para probar: entrar como", para ver el tablero de otra persona.
2. Lee `docs/10-pendientes-abiertos.md`. Ahí está lo que tienes que decidir tú antes de construir: stack, autenticación, tiempo real.
3. Crea el repo, copia este paquete adentro y deja `CLAUDE.md` en la raíz.
4. Abre Claude Code y pega el primer prompt de `prompts/arranque.md`. Empieza en modo plan: que lea, te entreviste sobre el stack y proponga el plan antes de escribir código.
5. Avanza una fase del backlog por sesión. Al terminar cada fase, que Claude actualice `docs/BITACORA.md` y haga commit.

## Qué es verdad y qué no

- **El prototipo es la fuente de verdad del comportamiento.** Si un documento y el prototipo no coinciden, gana el prototipo, y se corrige el documento.
- **El prototipo es de un solo navegador.** Guarda todo en `localStorage` y simula a las demás personas con un selector. No hay cuentas, ni base de datos, ni tiempo real. Eso es justo lo que hay que construir.
- **El esquema SQL es una propuesta**, no algo probado. Está escrito a partir de lo que el prototipo necesita guardar.
- **Nunca se probó el arrastre con el dedo en un teléfono real**, solo en emulación. Hay que probarlo.
- **Las simulaciones del menú son herramientas de prueba.** No van en el producto.
