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

## 2026-12-01 · Fase 1 · datos y cuentas

**Hecho:** migración `20261202002055_cuentas_y_permisos.sql`.
- **Equipo:** uno solo, intra, para todo intralabs.ai (`workspaces.email_domain`), con las cinco etiquetas del prototipo (decisión 75).
- **Personas:** mixel, eyder, david, larry, lou y joss @intralabs.ai quedan dadas de alta por la migración, para que se les puedan enviar pendientes antes de que entren (decisión 74). Mientras no entran, su id es provisional.
- **Cuentas:** al entrar por primera vez con Google, un trigger en `auth.users` liga su fila con el id de su cuenta y el nombre de Google; el cambio de id llega a todas sus fichas y avisos. Quien no estaba dado de alta (pero es de intralabs.ai) recibe su fila en ese momento. La migración también rellena las cuentas que ya habían entrado.
- **Permisos:** políticas RLS en las 14 tablas. Cada quien solo ve su tablero; el remitente lee lo que envió con `enviados()`, solo los campos de `05`. Tabla completa en `05-modelo-de-datos.md`, «Cómo quedó en la base».
- **«Hoy»:** `public.hoy()` en la base y `src/lib/tiempo` en la app (día local, días hábiles, día y noche, saludo, fechas relativas y vencimientos), con los mismos casos.
- `/estado` dice con qué nombre, en qué equipo y qué día es para quien entró: sirve para comprobar en producción que la migración quedó.

**Comprobado:** `pnpm test`: 32 pruebas de tiempo y entrada. `pnpm db:probar`: 64 pruebas en PGlite con cuentas simuladas y los datos de ejemplo del prototipo. Ahí se ve que a alguien dado de alta se le puede asignar una ficha antes de que entre y que, al entrar, la ve; que Eyder no lee, edita ni borra fichas de Ana, ni pidiéndolas por id; que el remitente ve sus 6 enviados sin notas ni historial; que un tercero no ve la conversación; y que sin sesión, o con una cuenta de gmail.com, no se ve ninguna tabla. Para comprobar que las pruebas sí detectan una fuga, se agregó una migración temporal que abría las fichas al remitente: fallaron 5 pruebas. Luego se borró.

**Cambió en el repo:** `pnpm db:probar` ahora es Vitest (proyecto `base`, `supabase/pruebas/`) y reemplaza a `scripts/probar-migraciones.mjs`. También falla si una tabla no tiene RLS, si una política deja pasar a `anon`, si las migraciones traen datos (fuera del equipo, sus seis personas y sus cinco etiquetas) o si aparece `supabase/seed.sql`.

**Falta de esta fase:** nada.

**Decisiones tomadas:** 69 a 75. Las personas y las etiquetas se gestionan con migraciones (una por cada alta o baja).

**Dudas para Mixel o Eyder:** ninguna nueva. B9 quedó resuelta (decisión 75).

**Siguiente paso:** la Fase 2 · El tablero ya corre en paralelo (sesión `mi-dia-fase-2`) y se conecta a este esquema al fusionarse. Se quitan el rewrite de `/` en `next.config.ts` y `scripts/copiar-prototipo.mjs`, y se pinta el tablero real con estas políticas. Las fichas se crean, se editan y se borran directo en `tasks` (el `since_on` lo pone `hoy()`). Las reglas de mover (sección 1 de `02`) van en la base o en una función de servidor, con sus pruebas en `supabase/pruebas/`. En la Fase 4, el tiempo real de Enviados no puede escuchar `tasks`, porque el remitente no la lee: tendrá que ir por Broadcast o por los avisos (decisión 71).

---

## 2026-12-01 · Fase 0 · prototipo publicado sin tareas de ejemplo

**Hecho:** la copia del prototipo que se publica en `/` empieza vacía para todos (decisión 68). La hace `scripts/copiar-prototipo.mjs`; `prototype/index.html` no se tocó.

**Comprobado en local:** la copia generada no trae ninguna tarea de ejemplo; el tablero abre con todas las columnas en 0, sin errores de consola, y se puede crear una tarea.

**Falta de esta fase:** nada.

**Decisiones tomadas:** 68.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** Fase 1, que ya arrancó en otra sesión.

---

## 2026-12-01 · Fase 0 · entrada con Google y prototipo en línea

**Hecho:** se entra solo con la cuenta de Google de intralabs.ai (decisión 66): pantalla de permiso Interno en Google Cloud, Google activo y correo apagado en Supabase, y revisión del dominio en el servidor (`src/lib/auth/dominio.ts`, 3 pruebas). `src/proxy.ts` protege todo menos `/login`, `/no-autorizado`, `/auth/*` y `/api/salud`. Mientras se construye, `/` muestra el prototipo de Eyder detrás del login (decisión 67) y la página de estado pasó a `/estado`, con el correo de quien entró y «Salir». Detalle de la configuración en `docs/despliegue.md`, «Entrada con Google».

**Comprobado en local:** sin sesión, `/`, `/estado` y `/prototipo/index.html` mandan a `/login`; `/api/salud` responde 200 «conectada»; `pnpm revisar` pasa (7 pruebas).

**Falta de esta fase:** nada. Lo de la Fase 1 (fila en `users` al entrar, políticas RLS, workspace) sigue pendiente.

**Decisiones tomadas:** 66 y 67. A7 (SMTP) ya no aplica.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** Fase 1 de `08-backlog.md`. Al entrar, crear la fila de `users` con el id de la cuenta de Google; políticas RLS; función de «hoy». Quitar el prototipo de `/` en la Fase 2.

---

## 2026-12-01 · Fase 0 · cambio de despliegue a Vercel

**Hecho:** ya no se publica en Dokploy: Larry no tenía tiempo y Mixel no tiene acceso (decisión 64). Ahora el job «publicar» de `.github/workflows/revision.yml` publica en Vercel con el token de Mixel cuando la revisión pasa en `main`. `vercel.json` apaga la integración de Git de Vercel. Se quitó `nixpacks.toml`.

**Supabase (decisión 65):** proyecto `mi-dia` (`yymokhlqjwbtrgvyespz`) en una cuenta nueva y gratis, conectado a GitHub con «Deploy to production» desde `main`. La URL y la llave publishable están en `.env`.

**Comprobado:** proyecto `mi-dia` en Vercel. La producción https://mi-dia-phi-silk.vercel.app responde 200. GitHub Actions publicó en producción, primero lanzado a mano y luego con un push normal a `main`. `/api/salud` responde 503 «Faltan variables de Supabase», que es lo esperado mientras no haya base.

**Decisiones tomadas:** decisión 64. La Action no falla si todavía no hay secretos: solo avisa.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** igual que la entrada de abajo, Fase 1.

---

## 2026-11-30 · Fase 0 · repo, base y despliegue

**Hecho:** decisiones de la sección A en `09-decisiones.md` (52 a 62). Proyecto Next.js 16 que levanta, con lint, tipos, pruebas (Vitest, 4 pasan) y build en `pnpm revisar`, más la misma revisión en GitHub Actions (`.github/workflows/revision.yml`). Página provisional en `/` y comprobación en `/api/salud`, que dicen si la app llega a la base. Primera migración `supabase/migrations/20261130185613_esquema_inicial.sql`: el esquema de Eyder con `users.id` ligado a Supabase Auth y RLS en las 14 tablas. Se corrió por primera vez en un PostgreSQL real (PGlite): aplica sin errores y bloquea el segundo toque del día, la ficha propia en Recibidos, Hecho sin fecha, el avance de 33% y el título vacío. `pnpm db:probar` repite eso con cada migración nueva.

**Falta de esta fase:** nada de código. La base real, el repo en GitHub y el servicio en Dokploy se dan de alta aparte (ver `docs/despliegue.md`).

**Decisiones tomadas:** sin `output: "standalone"`; `.env` en el repo con valores públicos, para que clonar no pida secretos; Supabase CLI como dependencia del proyecto (`pnpm exec supabase`), sin instalar nada aparte.

**Dudas para Mixel o Eyder:** A7 (servicio de correo para los enlaces de acceso) y A8 (base de pruebas), en `10-pendientes-abiertos.md`.

**Siguiente paso:** Fase 1 de `08-backlog.md`: autenticación, workspace, políticas RLS (las pruebas de permisos van contra la base real con dos cuentas), función única de «hoy» en la zona del usuario y datos de ejemplo.

---

## 2026-11-29 · Fase previa · prototipo y especificación

**Hecho:** prototipo de un solo archivo (`prototype/index.html`) con todo el comportamiento; especificación completa en `docs/`; esquema propuesto en `db/schema.sql`; tokens, tabla del cielo e iconos en `design/`.

**Cómo se comprobó el prototipo:** con pruebas automáticas de navegador (Chromium sin interfaz) sobre cada flujo: mover, crear, enviar, conversación, toque, campana, plan del día, cierre a las 17:00, racha, avance, concentración, vistas, y botones a la vista en cuatro tamaños de pantalla. Sin errores de consola en la última corrida.

**Falta:** todo lo que implica varias personas de verdad: cuentas, base de datos, tiempo real.

**No comprobado:** arrastre en teléfono real; suavidad de animaciones en equipos reales; rendimiento del vidrio en teléfono; el esquema SQL contra una base real (solo se validó su sintaxis).

**Siguiente paso:** Fase 0 del backlog. Mixel decide el stack (`10-pendientes-abiertos.md`, sección A).
