import { createBrowserClient } from "@supabase/ssr";
import { leerConfigSupabase } from "./config";

// Cliente de navegador (llave publishable; respeta RLS).
export function crearClienteNavegador() {
  const { url, llavePublica } = leerConfigSupabase();
  return createBrowserClient(url, llavePublica);
}
