// Lee la conexión a Supabase de las variables de entorno.
// Ambas son públicas por diseño (la seguridad la ponen las políticas RLS de la base),
// por eso viven en `.env` dentro del repo y se hornean en el build de Next.

export type ConfigSupabase = { url: string; llavePublica: string };

type Entorno = Record<string, string | undefined>;

// Next solo inyecta las NEXT_PUBLIC_* cuando se nombran literalmente; por eso el objeto explícito.
const entornoDelProceso = (): Entorno => ({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

export function leerConfigSupabase(entorno: Entorno = entornoDelProceso()): ConfigSupabase {
  const url = entorno.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const llavePublica = entorno.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  const faltan = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !llavePublica && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);
  if (faltan.length > 0) {
    throw new Error(`Faltan variables de Supabase: ${faltan.join(", ")}. Revisa el archivo .env.`);
  }

  let protocolo: string;
  try {
    protocolo = new URL(url).protocol;
  } catch {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL no es una dirección válida: "${url}".`);
  }
  if (protocolo !== "https:" && !url.startsWith("http://127.0.0.1") && !url.startsWith("http://localhost")) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL debe usar https.");
  }

  return { url, llavePublica };
}
