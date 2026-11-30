# Prompts para Claude Code

Copia y pega. Cada bloque es una sesión nueva. Entre fases, usa `/clear` o abre otra sesión: el contexto limpio rinde más que una sesión larga.

Estas recomendaciones siguen la guía oficial de buenas prácticas de Claude Code (https://code.claude.com/docs/en/best-practices): explorar y planear antes de escribir código, darle a Claude una forma de comprobar su trabajo, y mantener `CLAUDE.md` corto.

---

## Sesión 1 · Entender y decidir el stack (modo plan)

> **Ya se hizo el 30 nov 2026** (decisiones 52 a 62 en `docs/09-decisiones.md`; Fase 0 en `docs/BITACORA.md`). Empieza en la Sesión 2, solo con la Fase 1.

Empieza en modo plan (`Shift+Tab` hasta ver "plan mode on", o `claude --permission-mode plan`).

```text
Vamos a construir "Mi día" a partir de un prototipo y una especificación que ya están en este repo.

1. Lee LEEME.md y CLAUDE.md.
2. Abre prototype/index.html y lee prototype/src/body.html por encima para entender qué hace. No copies su arquitectura: guarda todo en localStorage y simula a las demás personas.
3. Lee docs/10-pendientes-abiertos.md, sección A.

Después entrevístame con la herramienta AskUserQuestion para cerrar las decisiones de la sección A: stack, autenticación, tiempo real, si es producto aparte o módulo de la plataforma intra, y web o móvil. No preguntes lo obvio; pregunta lo que cambia la arquitectura.

Cuando terminemos:
- Escribe las decisiones en docs/09-decisiones.md y quítalas de docs/10-pendientes-abiertos.md.
- Llena la sección "Stack y comandos" de CLAUDE.md.
- Propón el plan de la Fase 0 de docs/08-backlog.md. No escribas código todavía.
```

---

## Sesión 2 · Fase 0 y Fase 1

```text
Lee CLAUDE.md y la entrada más reciente de docs/BITACORA.md.

Implementa la Fase 0 y la Fase 1 de docs/08-backlog.md.
Para los datos usa docs/05-modelo-de-datos.md y db/schema.sql; ajusta el esquema al stack decidido y dime qué cambiaste y por qué.

Convierte en pruebas automatizadas los casos de la sección 0 de docs/02-reglas-de-negocio.md y los de permisos de docs/05-modelo-de-datos.md. Córrelas y enséñame la salida.

Al terminar: actualiza docs/BITACORA.md y haz commit.
```

---

## Sesiones siguientes · una fase cada una

Cambia el número de fase y las secciones.

```text
Lee CLAUDE.md y la entrada más reciente de docs/BITACORA.md.

Implementa la Fase N de docs/08-backlog.md. Las reglas están en docs/02-reglas-de-negocio.md, secciones X a Y; las pantallas y textos, en docs/03-flujos-y-pantallas.md.

Primero dime tu plan en pocas líneas. Luego implementa.

Para comprobar:
- Convierte los casos de prueba de esas secciones en pruebas automatizadas y córrelas hasta que pasen.
- Toma capturas de tu resultado a 1280 px y a 390 px de ancho, compáralas con prototype/index.html en el mismo estado, lista las diferencias y corrígelas.

No agregues nada que no esté en el backlog o en el prototipo. Si algo no está definido, no lo supongas: anótalo en docs/10-pendientes-abiertos.md y pregúntame.

Al terminar: actualiza docs/BITACORA.md y haz commit.
```

Secciones por fase:

| Fase | Reglas (`02`) | Además |
| --- | --- | --- |
| 2 · Tablero | 1, 2 | `03` completo |
| 3 · Estatus, avance, filtros, vistas | 6, 7, 14, 15 | |
| 4 · Delegar | 3, 4, 5 | Probar con dos cuentas |
| 5 · Campana | — | `04` completo |
| 6 · El día | 8, 9, 10, 11, 12, 13 | Reloj simulado en las pruebas |
| 7 · Cielo y pulido | 16 | `06`, `07`, `design/` |

---

## Para la interfaz (Fase 7 en especial)

```text
Lee docs/06-diseno.md, design/tokens.css y design/sky.json.

Implementa el cielo por hora y el reloj del día. Usa los valores de design/sky.json tal cual; no inventes colores.

Para comprobar: con la hora simulada a las 9:00, 13:00, 17:30, 18:30 y 22:00, toma captura de tu versión y del prototipo (menú ··· → Simulaciones → Hora del día). Compáralas una por una, lista las diferencias y corrígelas.

IMPORTANTE: el color es señal, no decoración. Si algo se ve llamativo o cansado a la vista, está mal.
```

---

## Revisión con contexto limpio (al cerrar cada fase)

```text
Usa un subagente para revisar el cambio de esta fase contra docs/02-reglas-de-negocio.md y docs/08-backlog.md. Que compruebe que cada regla de la fase está implementada, que cada caso de prueba tiene su prueba, y que no cambió nada fuera del alcance. Que reporte solo lo que afecta el comportamiento o los requisitos, no preferencias de estilo.
```

---

## Consejos

- Si corriges lo mismo más de dos veces en una sesión, haz `/clear` y vuelve a pedirlo con lo aprendido.
- Mantén `CLAUDE.md` corto. Si Claude ignora una regla, probablemente el archivo creció de más.
- Lo que deba pasar siempre (lint, pruebas antes de commit) conviene volverlo un hook, no una instrucción.
- Pídele evidencia, no afirmaciones: la salida de las pruebas, la captura, el comando que corrió.
