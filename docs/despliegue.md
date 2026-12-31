# Despliegue

| Pieza | Dónde | Cómo se actualiza |
| --- | --- | --- |
| App | Vercel, proyecto `mi-dia` en la cuenta de Mixel. Producción: **https://midia.intralabs.ai** (decisión 114; `https://mi-dia-phi-silk.vercel.app` sigue funcionando) | GitHub Actions la publica cuando la revisión pasa en `main` (job «publicar» de `.github/workflows/revision.yml`) |
| Base | Supabase, proyecto `mi-dia` (ref `yymokhlqjwbtrgvyespz`, región Américas) en la organización gratis «Mi dia» de la cuenta `mixel+midia@intralabs.ai` | La integración de GitHub de Supabase aplica las migraciones nuevas de `supabase/migrations/` al llegar a `main` |
| Revisión | GitHub Actions | En cada PR y en cada cambio a `main` |

## Por qué publica GitHub Actions y no Vercel directo

El plan gratis de Vercel solo publica por su integración de Git los commits del dueño de la cuenta. Los de Eyder quedarían bloqueados. Por eso la integración de Git está apagada (`vercel.json`) y publica una Action con el token de Mixel:

```
vercel pull --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

**El repo es público (decisión 113, 2 dic 2026).** Con el repo privado, Vercel bloqueó también estos despliegues cuando el autor del commit era Eyder: «Blocked: the commit author did not have contributing access to the project». En el plan gratis, con repo privado, solo publica el dueño. En Pro, el autor del commit tiene que ser miembro del equipo, con un asiento pagado por persona. Con repo público, colaborar es gratis, igual que en `mixel-intra/dashboard-partners`.

- **Nunca subas secretos al repo:** cualquiera puede leerlo. `.env` solo lleva valores públicos y los secretos van en `.env.local` (ignorado) o en los secretos de GitHub.
- **Si vuelve a bloquear** (por ejemplo, si el repo vuelve a ser privado): el paso «Publicar en producción» falla a los 10 minutos (`timeout-minutes`). En Vercel → Deployments, el despliegue sale como *Blocked* y dice por qué. Para volver a intentarlo: `gh run rerun <id> --failed`.

No hace falta ninguna variable de entorno en el panel de Vercel: la URL y la llave pública de Supabase vienen en `.env` dentro del repo y se hornean en el build.

## Secretos del repo en GitHub (Settings → Secrets and variables → Actions)

| Secreto | Qué es | Quién lo pone |
| --- | --- | --- |
| `VERCEL_TOKEN` | Token de la cuenta de Vercel de Mixel (vercel.com/account/tokens), con alcance «mixel-8990's projects» → All Projects. Un token limitado a un solo proyecto no sirve: `vercel pull` falla con «Could not retrieve Project Settings». Vence el 1 dic 2027. | Mixel lo pega; nunca se escribe en el repo ni en el chat |
| `VERCEL_ORG_ID` | Id de la cuenta en Vercel (sale de `.vercel/project.json` al ligar el proyecto) | Claude |
| `VERCEL_PROJECT_ID` | Id del proyecto en Vercel (mismo archivo) | Claude |
| `LLAVE_NOTIFICACIONES` | Firma las notificaciones: 32 bytes al azar en base64url. La Action se la pasa al servidor. Si se cambia, cada equipo se vuelve a registrar solo al abrir Mi día. | Eyder, con el comando de abajo |
| `FECHAS_DEL_EQUIPO` | Cumpleaños y día de entrada de cada quien, por correo: un JSON en base64. Sin él no hay sorpresas. | Claude, con lo que Eyder le pasa |
| `GOOGLE_CALENDARIO_ID` y `GOOGLE_CALENDARIO_SECRETO` | Cliente de Google para conectar calendarios (abajo). Con el secreto también se cifran los permisos guardados: si se cambia, cada quien vuelve a conectar su cuenta. Sin los dos no se ofrece conectar. | Mixel los pega |

```bash
openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n' | gh secret set LLAVE_NOTIFICACIONES --repo mixel-intra/mi-dia
```

Para agregar o corregir una fecha se vuelve a poner el secreto completo, porque GitHub no deja leerlo. `nina` elige el personaje; el año del cumpleaños no se guarda. Con el JSON en un archivo fuera del repo, y luego se vuelve a publicar:

```json
{ "alguien@intralabs.ai": { "cumple": "MM-DD", "entro": "AAAA-MM-DD", "nina": true } }
```

```bash
base64 < fechas.json | tr -d '\n' | gh secret set FECHAS_DEL_EQUIPO --repo mixel-intra/mi-dia
```

Si faltan los de Vercel, la Action no falla: avisa que no publicó. Si falta `LLAVE_NOTIFICACIONES`, publica y el interruptor de notificaciones no sale.

## Supabase (hecho el 1 dic 2026)

1. Cuenta nueva `mixel+midia@intralabs.ai` (alias del correo de Mixel), organización gratis «Mi dia» y proyecto `mi-dia`. Va aparte porque las cuentas de Mixel ya tenían ocupados sus 2 proyectos gratis (plataforma-prod y mesa). La contraseña de la base la generó Supabase; está en Project Settings → Database.
2. **Project Settings → Integrations → GitHub:** conectado a `mixel-intra/mi-dia`, directorio de trabajo `.` (la carpeta `supabase/` está en la raíz) y **Deploy to production** desde `main`.
3. La URL y la llave publishable están en `.env`. La llave secreta no va en el repo.
4. Opciones del proyecto: Data API activa, acceso automático de la API a tablas nuevas y RLS automático en tablas nuevas. Igual, cada migración activa RLS de forma explícita.
5. **Plan gratis:** el proyecto se pausa si pasa una semana sin uso y tiene 500 MB. Si se pausa, se reactiva en el panel. Si crece o se usa a diario, conviene Pro (25 USD/mes).

## Entrada con Google (hecho el 1 dic 2026)

Solo entran cuentas de Google de intralabs.ai (decisión 66).

1. **Google Cloud:** proyecto «Mi dia» (`mi-dia-516422`) en la organización intralabs.ai. En Google Auth Platform la pantalla de permiso es **Interno**: app «Mi día», soporte y contacto mixel@intralabs.ai.
2. **Cliente OAuth** «Mi día (Supabase)», tipo Aplicación web, con un solo URI de redireccionamiento: `https://yymokhlqjwbtrgvyespz.supabase.co/auth/v1/callback`. El ID de cliente es público (`777809083261-p7r7ub29mb838ri6rvomlho9pren1357.apps.googleusercontent.com`). El secreto solo se pudo ver al crearlo y está guardado únicamente en Supabase. Si hace falta otro, se crea uno nuevo en el mismo cliente (Clientes → Mi día (Supabase) → Agregar secreto) y lo pega Mixel en Supabase.
3. **Supabase → Authentication → Sign In / Providers:** Google activo con ese ID y secreto; **Email apagado**. «Allow new users to sign up» sigue prendido para que alguien nuevo de intra pueda entrar la primera vez.
4. **Supabase → Authentication → URL Configuration:** Site URL `https://midia.intralabs.ai`; Redirect URLs `https://midia.intralabs.ai/**`, `https://mi-dia-phi-silk.vercel.app/**` y `http://localhost:3000/**`. Si cambia el dominio, agrégalo aquí también.
5. **En la app:** `/login` (botón de Google, con `hd=intralabs.ai`), `/auth/callback` (cambia el código por la sesión y revisa el dominio), `/auth/salir`, `/no-autorizado`. `src/proxy.ts` manda a `/login` a quien no tenga sesión; solo `/login`, `/no-autorizado`, `/auth/*`, `/api/salud`, el conector `/api/mcp` (revisa su propio token) y `/.well-known/*` quedan abiertas.

## Google Calendar (decisiones 280 y 281, 30 dic 2026)

Va en un proyecto aparte del de entrar, porque ese es interno y no deja conectar un Gmail personal (decisión 280). No toques «Mi dia» (`mi-dia-516422`).

Los pasos 1 a 6 ya están hechos en «Mi dia calendarios» (`mi-dia-calendarios`); quedan aquí por si hay que repetirlos.

1. **console.cloud.google.com → proyecto nuevo** «Mi dia calendarios».
2. **APIs y servicios → Biblioteca:** habilitar **Google Calendar API**.
3. **Google Auth Platform:** nombre «Mi día», correo de soporte y de contacto de Mixel, público **Externo**. En Información de la marca: página principal `https://midia.intralabs.ai`, política de privacidad `https://midia.intralabs.ai/privacidad` y dominio autorizado `intralabs.ai`; sin eso no deja publicar.
4. **Acceso a los datos → agregar permisos:** `https://www.googleapis.com/auth/calendar.events` y `https://www.googleapis.com/auth/calendar.calendarlist.readonly`.
5. **Público → Publicar app** («En producción»). En «Prueba», Google vence cada permiso a los 7 días.
6. **Clientes → crear**, tipo Aplicación web, con dos URI de redireccionamiento: `https://midia.intralabs.ai/api/calendario/google/regreso` y `http://localhost:3000/api/calendario/google/regreso`.
7. **Guardar los dos valores en GitHub.** Cada comando pide el valor y no lo deja en el historial:

```bash
gh secret set GOOGLE_CALENDARIO_ID --repo mixel-intra/mi-dia
```

```bash
gh secret set GOOGLE_CALENDARIO_SECRETO --repo mixel-intra/mi-dia
```

Para probar en tu máquina, los mismos dos van en `.env.local`.

Sin verificar, al conectar sale «Google no ha verificado esta app» (Configuración avanzada → Ir a Mi día) y solo pueden conectar 100 personas en total. Para quitar las dos cosas se pide la verificación en Centro de verificación: falta comprobar el dominio en Search Console, y puede tardar semanas.

## Dominio propio: midia.intralabs.ai (decisión 114, 2 dic 2026)

1. **Vercel:** proyecto `mi-dia` → Domains → `midia.intralabs.ai` conectado a Production. El certificado lo genera Vercel solo.
2. **Cloudflare** (cuenta «intra», zona `intralabs.ai`, donde también están los dominios de los clientes): un solo registro **CNAME `midia` → `cname.vercel-dns.com`**, con el proxy apagado (*DNS only*, nube gris). Con el proxy prendido, Vercel no puede emitir el certificado. Hasta el 7 dic apuntaba a `bc5e9cf4dfbaf311.vercel-dns-017.com`, el destino que sugiere Vercel; se cambió por fallas de conexión con datos móviles (decisión 188). No toques los demás registros de esa zona: son de producción.
3. **Supabase:** Site URL y Redirect URLs del paso 4 de arriba.

El código no tiene la URL escrita: el login arma la de regreso con el dominio desde el que se entra. Por eso `https://mi-dia-phi-silk.vercel.app` sigue funcionando igual.

## Conector de Claude (decisión 115, 2 dic 2026)

Cómo se usa: `docs/conector-claude.md`. Para que funcione, en **Supabase → Authentication → OAuth Server** (beta):

1. **OAuth Server** prendido.
2. **Authorization Path:** `/oauth/consent`. La pantalla de permiso queda en el Site URL más esa ruta: `https://midia.intralabs.ai/oauth/consent`. Por eso el Site URL tiene que ser el dominio de producción.
3. **Allow Dynamic OAuth Apps** (registro dinámico) prendido: Claude se registra solo al conectar. Supabase advierte que así cualquiera puede registrar una app; la app solo deja permitir a las que regresan a Claude (`src/lib/mcp/clientes.ts`). Los clientes registrados se ven en **Authentication → OAuth Apps**; revisa de vez en cuando que solo estén los de Claude.

Comprobar: `https://yymokhlqjwbtrgvyespz.supabase.co/.well-known/oauth-authorization-server/auth/v1` responde JSON (si dice «OAuth server is disabled», falta el paso 1), y `https://midia.intralabs.ai/api/mcp` sin token responde 401 con `WWW-Authenticate: Bearer resource_metadata=…`.

Los tokens que reciba Claude los firma Supabase con las llaves ES256 del proyecto (Settings → JWT Keys). Si alguna vez se cambian las llaves, Claude tendrá que volver a conectar.

## Versiones mezcladas al publicar (decisión 116)

Cada publicación cambia los ids de las acciones de servidor. Una pestaña abierta desde antes llama a acciones que ya no existen («Failed to find Server Action» en Vercel → Logs). El plan gratis no trae Skew Protection, así que lo resuelve el tablero: al volver a la pestaña (y cada 5 minutos) compara su versión con `/api/version` y se recarga, y si alguna llamada falla por eso, avisa que el último cambio no se guardó y recarga. La versión es el commit (`GITHUB_SHA`), que `next.config.ts` pone en `NEXT_PUBLIC_VERSION_MI_DIA` al construir en GitHub Actions.
