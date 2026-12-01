# Despliegue

| Pieza | Dónde | Cómo se actualiza |
| --- | --- | --- |
| App | Vercel, proyecto `mi-dia` en la cuenta de Mixel. Producción: **https://mi-dia-phi-silk.vercel.app** | GitHub Actions la publica cuando la revisión pasa en `main` (job «publicar» de `.github/workflows/revision.yml`) |
| Base | Supabase, proyecto `mi-dia` (ref `yymokhlqjwbtrgvyespz`, región Américas) en la organización gratis «Mi dia» de la cuenta `mixel+midia@intralabs.ai` | La integración de GitHub de Supabase aplica las migraciones nuevas de `supabase/migrations/` al llegar a `main` |
| Revisión | GitHub Actions | En cada PR y en cada cambio a `main` |

## Por qué publica GitHub Actions y no Vercel directo

El plan gratis de Vercel solo publica por su integración de Git los commits del dueño de la cuenta. Los de Eyder quedarían bloqueados. Por eso la integración de Git está apagada (`vercel.json`) y publica una Action con el token de Mixel:

```
vercel pull --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

Si Vercel llegara a bloquear también estos despliegues cuando el último cambio es de Eyder, o si importa que el plan gratis es para uso no comercial, se pasa la cuenta de Mixel a Pro (~20 USD/mes, solo él). La Action se queda igual.

No hace falta ninguna variable de entorno en Vercel: la URL y la llave pública de Supabase vienen en `.env` dentro del repo y se hornean en el build.

## Secretos del repo en GitHub (Settings → Secrets and variables → Actions)

| Secreto | Qué es | Quién lo pone |
| --- | --- | --- |
| `VERCEL_TOKEN` | Token de la cuenta de Vercel de Mixel (vercel.com/account/tokens), con alcance «mixel-8990's projects» → All Projects. Un token limitado a un solo proyecto no sirve: `vercel pull` falla con «Could not retrieve Project Settings». Vence el 1 dic 2027. | Mixel lo pega; nunca se escribe en el repo ni en el chat |
| `VERCEL_ORG_ID` | Id de la cuenta en Vercel (sale de `.vercel/project.json` al ligar el proyecto) | Claude |
| `VERCEL_PROJECT_ID` | Id del proyecto en Vercel (mismo archivo) | Claude |

Si faltan, la Action no falla: avisa que no publicó.

## Supabase (hecho el 1 dic 2026)

1. Cuenta nueva `mixel+midia@intralabs.ai` (alias del correo de Mixel), organización gratis «Mi dia» y proyecto `mi-dia`. Va aparte porque las cuentas de Mixel ya tenían ocupados sus 2 proyectos gratis (plataforma-prod y mesa). La contraseña de la base la generó Supabase; está en Project Settings → Database.
2. **Project Settings → Integrations → GitHub:** conectado a `mixel-intra/mi-dia`, directorio de trabajo `.` (la carpeta `supabase/` está en la raíz) y **Deploy to production** desde `main`.
3. La URL y la llave publishable están en `.env`. La llave secreta no va en el repo.
4. Opciones del proyecto: Data API activa, acceso automático de la API a tablas nuevas y RLS automático en tablas nuevas. Igual, cada migración activa RLS de forma explícita.
5. **Plan gratis:** el proyecto se pausa si pasa una semana sin uso y tiene 500 MB. Si se pausa, se reactiva en el panel. Si crece o se usa a diario, conviene Pro (25 USD/mes).

## Dominio propio (después)

Para usar `mi-dia.intralabs.ai`: agregarlo en Vercel (Project → Settings → Domains) y crear el CNAME que Vercel indique en el DNS de intralabs.ai.
