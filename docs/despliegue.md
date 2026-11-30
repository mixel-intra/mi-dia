# Despliegue

| Pieza | Dónde | Cómo se actualiza |
| --- | --- | --- |
| App | Dokploy, en el VPS de intra (igual que mesa) → https://mi-dia.intralabs.ai | Sola, con cada cambio que llega a `main` |
| Base | Supabase, proyecto propio `mi-dia` | La integración de GitHub de Supabase aplica las migraciones nuevas de `supabase/migrations/` al llegar a `main` |
| Revisión | GitHub Actions (`.github/workflows/revision.yml`) | En cada PR y en cada cambio a `main` |

## Alta en Dokploy (una sola vez; la hace quien tenga acceso)

1. **Nueva aplicación** en el proyecto de intra. El repo es personal (`mixel-intra/mi-dia`), así que la app de GitHub de Dokploy, que está instalada en `intra-org`, no lo ve. Se conecta así:
   - Proveedor **Git** (SSH): `git@github.com:mixel-intra/mi-dia.git`, rama `main`, con una llave SSH generada en Dokploy. La parte **pública** de esa llave se agrega en GitHub como *deploy key* de solo lectura.
   - **Despliegue automático:** la URL del webhook de la app en Dokploy se agrega en GitHub (Settings → Webhooks, evento *push*). Esa URL lleva un token: se pasa por mensaje directo, nunca al repo.
2. **Build:** Nixpacks. La receta ya está en `nixpacks.toml`: instala con `pnpm i --frozen-lockfile`, compila con `pnpm build` y arranca con `pnpm start`. La versión de Node sale de `engines` (22 o más). Si Nixpacks elige otra, agregar `NIXPACKS_NODE_VERSION=22`.
3. **Variables de entorno:** ninguna obligatoria. La URL y la llave pública de Supabase vienen en `.env` dentro del repo y se hornean en el build.
4. **Dominio:** `mi-dia.intralabs.ai`, con HTTPS y puerto 3000. Hace falta el registro DNS apuntando al VPS, como el de mesa.
5. **Comprobar:** `https://mi-dia.intralabs.ai/api/salud` debe responder `{"app":"ok","base":{"conectada":true}}`.

Opcional: activar las vistas previas por PR de Dokploy, si están disponibles. Así cada PR tiene su link antes de publicarse.

## Alta en Supabase (una sola vez)

1. Proyecto `mi-dia` en la organización de intra.
2. En **Project Settings → Integrations → GitHub**, conectar `mixel-intra/mi-dia` con el directorio `supabase` y activar **Deploy to production** desde `main`.
3. La URL y la llave pública (`sb_publishable_…`) van en `.env`. La llave secreta no va en el repo.
