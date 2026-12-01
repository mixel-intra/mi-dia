# Despliegue

| Pieza | Dónde | Cómo se actualiza |
| --- | --- | --- |
| App | Vercel, proyecto `mi-dia` en la cuenta de Mixel. Producción: **https://mi-dia-phi-silk.vercel.app** | GitHub Actions la publica cuando la revisión pasa en `main` (job «publicar» de `.github/workflows/revision.yml`) |
| Base | Supabase, proyecto propio `mi-dia` | La integración de GitHub de Supabase aplica las migraciones nuevas de `supabase/migrations/` al llegar a `main` |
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

## Alta en Supabase (una sola vez)

1. Proyecto `mi-dia` en la organización de intra.
2. En **Project Settings → Integrations → GitHub**, conectar `mixel-intra/mi-dia` con el directorio `supabase` y activar **Deploy to production** desde `main`.
3. La URL y la llave pública (`sb_publishable_…`) van en `.env`. La llave secreta no va en el repo.

## Dominio propio (después)

Para usar `mi-dia.intralabs.ai`: agregarlo en Vercel (Project → Settings → Domains) y crear el CNAME que Vercel indique en el DNS de intralabs.ai.
