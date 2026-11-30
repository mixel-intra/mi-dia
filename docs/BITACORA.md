# Bitácora de construcción

Claude Code: al terminar cada sesión agrega una entrada **arriba**. La siguiente sesión empieza leyendo solo la entrada más reciente, no toda la conversación anterior.

Formato de cada entrada:

```
## AAAA-MM-DD · Fase N · título corto
**Hecho:** qué quedó funcionando, con evidencia (pruebas que pasan, comando, captura).
**Falta de esta fase:** lo que no se alcanzó.
**Decisiones tomadas:** las que no estaban en los documentos, y por qué.
**Dudas para Mixel o Eyder:** lo que hubo que suponer. Pásalas también a `10-pendientes-abiertos.md`.
**Siguiente paso:** lo primero que debe hacer la próxima sesión.
```

---

## 2026-11-29 · Fase previa · prototipo y especificación

**Hecho:** prototipo de un solo archivo (`prototype/index.html`) con todo el comportamiento; especificación completa en `docs/`; esquema propuesto en `db/schema.sql`; tokens, tabla del cielo e iconos en `design/`.

**Cómo se comprobó el prototipo:** con pruebas automáticas de navegador (Chromium sin interfaz) sobre cada flujo: mover, crear, enviar, conversación, toque, campana, plan del día, cierre a las 17:00, racha, avance, concentración, vistas, y botones a la vista en cuatro tamaños de pantalla. Sin errores de consola en la última corrida.

**Falta:** todo lo que implica varias personas de verdad: cuentas, base de datos, tiempo real.

**No comprobado:** arrastre en teléfono real; suavidad de animaciones en equipos reales; rendimiento del vidrio en teléfono; el esquema SQL contra una base real (solo se validó su sintaxis).

**Siguiente paso:** Fase 0 del backlog. Mixel decide el stack (`10-pendientes-abiertos.md`, sección A).
