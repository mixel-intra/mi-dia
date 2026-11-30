# 01 · Producto

## Qué problema resuelve

Las herramientas de tareas te dejan apuntar cosas, pero no te ayudan a decidir qué haces hoy ni a saber qué pasó con lo que le pediste a alguien. "Mi día" resuelve dos preguntas:

- **¿Qué voy a trabajar hoy, y cómo me fue?**
- **¿En qué va lo que mandé?**

## Para quién

Equipos chicos donde cada quien lleva su propio tablero y se pasan pendientes entre sí. El primer usuario es el equipo de intra.

## Principios de producto

1. **Los tableros son personales.** Cada persona tiene el suyo. Nadie entra al tablero de otro: lo que le mandas vive en el suyo, y tú lo sigues desde "Enviados".
2. **Delegar funciona como el correo.** Lo mandas, le llega a su "Recibidos", él decide dónde lo acomoda. Tú no mueves sus fichas.
3. **El día tiene principio y fin.** Se empieza eligiendo, se cierra revisando. Una vez al día cada cosa.
4. **"Hoy" es "trabájalo hoy".** Un pendiente largo puede vivir varios días en "Hoy"; cuenta para el día si lo avanzaste.
5. **Motivar sin infantilizar.** Confeti al cerrar, racha por días hábiles, barra de avance. Sin puntos, sin tablas de posiciones, sin medallas.
6. **Sobrio.** Vidrio, tipografía del sistema, color solo como señal.
7. **Pocos botones.** Si una función no se usa a diario, vive en "Más detalles" o no existe.

## Lo que NO es

- No es un gestor de proyectos: sin diagramas de Gantt, sin dependencias, sin subtareas.
- No es un cronómetro: sin pomodoro ni registro de horas.
- No es un chat: la conversación existe solo dentro de un pendiente enviado.
- No compara personas entre sí: sin tablas de quién hizo más.

## Estructura

Cinco columnas fijas, en este orden:

| Columna | Qué contiene |
| --- | --- |
| Recibidos | Lo que alguien te mandó y aún no acomodas. Solo entra por envío. |
| Por hacer | Tu fila. Lo que harás, pero no hoy. |
| Hoy | Lo que trabajas hoy. Es tu plan del día. |
| En revisión | Lo que espera a alguien de fuera (cliente, proveedor). Lo interno se sigue en Enviados. |
| Hecho | Terminado. |

Alrededor del tablero:

- **Arriba:** fecha, título "Mi día", Enviados, cambio de vista, campana, menú, botón "Nuevo".
- **Barra de filtros:** búsqueda y filtros que se vuelven pastillas removibles.
- **Columna derecha (dock):** tres anillos: Hoy (plan del día y modo concentración), Racha, Enviados.
- **Abajo:** el reloj del día y, cuando aplica, el botón de empezar o cerrar el día.
- **Fondo:** un cielo que cambia con la hora.

## Hacia dónde puede ir (no construir todavía)

La apuesta estratégica es que esto sea un módulo de la plataforma intra: que los pendientes nazcan de la conversación (lo que el agente no cierra se lo pasa a una persona) y que el director lo siga desde Enviados. Eso queda fuera del alcance actual; ver `docs/10-pendientes-abiertos.md`.
