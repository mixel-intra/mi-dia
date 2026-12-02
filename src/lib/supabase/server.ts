import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { leerConfigSupabase } from "./config";

// Cliente de servidor con la sesión de quien visita (respeta RLS). En Next 16 cookies() es asíncrono.
export async function crearClienteServidor() {
  const { url, llavePublica } = leerConfigSupabase();
  const almacen = await cookies();

  return createServerClient(url, llavePublica, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(porGuardar) {
        try {
          porGuardar.forEach(({ name, value, options }) => almacen.set(name, value, options));
        } catch {
          // Desde un Server Component las cookies son de solo lectura; el proxy refresca la sesión.
        }
      },
    },
  });
}
