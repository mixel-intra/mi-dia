# Cómo trabajar en Mi día con tu Claude

Para Eyder (y para cualquiera que se sume). Una página.

## Una sola vez

1. **Acepta la invitación** a `mixel-intra/mi-dia` que te llega de GitHub. Si te llega la de Supabase, acéptala también.
2. **Abre Claude Code** y pégale esto:

   ```text
   Clona https://github.com/mixel-intra/mi-dia en mi carpeta de proyectos.
   Instala lo que me falte para correrlo (git, Node 22 o más nuevo, pnpm y la
   herramienta gh de GitHub con mi sesión iniciada), corre pnpm install y
   pnpm dev, y ábreme http://localhost:3000.
   ```

   Te va a pedir entrar con Google: usa tu cuenta de intralabs.ai (otra no entra). Después ves tu tablero (vacío al inicio), y en http://localhost:3000/estado debe decir «Base de datos conectada». No hace falta ninguna contraseña ni archivo secreto: la conexión a la base ya viene en el repo.

   A mano, por si acaso: `gh repo clone mixel-intra/mi-dia`, luego `cd mi-dia`, `pnpm install` y `pnpm dev`.

## Cada vez que quieras cambiar algo

Abre Claude Code **dentro de la carpeta `mi-dia`** y pide el cambio con tus palabras. Claude lee `CLAUDE.md` y sigue solo estos pasos:

1. Baja lo último de `main`, para no pisar lo que hizo Mixel.
2. Hace el cambio en una rama aparte y corre las pruebas (`pnpm revisar`).
3. Abre un PR y te da el link. Ahí se ve qué cambió, y GitHub vuelve a correr las pruebas.
4. Cuando le digas **«publícalo»**, lo fusiona a `main`. En unos minutos está publicado en **https://mi-dia-phi-silk.vercel.app** y, si el cambio trae algo de base de datos, Supabase lo aplica solo.

Ejemplos de pedidos:

- «Arranca la Fase 1 del backlog.» Para las fases, usa los prompts de `prompts/arranque.md`; la Sesión 1 ya se hizo.
- «En la ficha, cambia el texto "Más detalles" por "Ver todo".»
- «¿Qué hizo Mixel ayer?» Claude revisa los PR y `docs/BITACORA.md`.

## Reglas que conviene saber

- **Lo que no esté en `main` no existe para el otro.** Si dejas algo a medias, pídele a Claude que lo suba como PR en borrador.
- **La base de datos solo cambia con migraciones** (archivos en `supabase/migrations/`). Nadie corre SQL a mano contra la base real.
- **La base real no lleva datos de ejemplo.** `pnpm dev` usa la misma base que producción: lo que crees ahí lo ve el equipo como real. Los datos de ejemplo del prototipo solo viven en las pruebas en memoria (`supabase/pruebas/`) y en http://localhost:3000/prueba, que es el tablero con esos datos sin tocar la base (solo existe con `pnpm dev`).
- **Ningún secreto va en el repo.** Si Claude pide una contraseña o una llave secreta, pregúntale a Mixel antes.
- **Las decisiones de producto son tuyas** (`docs/10-pendientes-abiertos.md`, sección B). Cuando decidas una, pídele a Claude que la pase a `docs/09-decisiones.md`.

## Si algo no funciona

- **La página dice «Base de datos sin conexión»:** pídele a Claude que lo revise. Lo primero que va a ver es `/api/salud` y el archivo `.env`.
- **GitHub marca el PR en rojo:** dile a Claude «arregla lo que falló en el PR».
- **Choque con un cambio de Mixel:** dile «trae lo último de main y resuelve el conflicto».
