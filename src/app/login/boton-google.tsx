"use client";

import { useState } from "react";
import { DOMINIO_PERMITIDO } from "@/lib/auth/dominio";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

/** `siguiente`: a dónde volver después de entrar (solo rutas del conector; ver lib/auth/siguiente). */
export function BotonGoogle({ siguiente = null }: { siguiente?: string | null }) {
  const [entrando, setEntrando] = useState(false);
  const [fallo, setFallo] = useState(false);

  async function entrar() {
    setEntrando(true);
    setFallo(false);
    const regreso = siguiente ? `?siguiente=${encodeURIComponent(siguiente)}` : "";
    const { error } = await crearClienteNavegador().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback${regreso}`,
        // hd le pide a Google mostrar solo cuentas del dominio; el candado real está en el servidor.
        queryParams: { hd: DOMINIO_PERMITIDO, prompt: "select_account" },
      },
    });
    if (error) {
      setEntrando(false);
      setFallo(true);
    }
  }

  return (
    <>
      <button type="button" className="boton" onClick={entrar} disabled={entrando}>
        {entrando ? "Abriendo Google…" : "Entrar con Google"}
      </button>
      {fallo ? <p className="aviso">No se pudo abrir Google. Inténtalo de nuevo.</p> : null}
    </>
  );
}
