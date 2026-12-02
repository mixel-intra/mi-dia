import "server-only";

// Los puertos del conector con la base real: el mismo núcleo que usa la página, con el cliente de
// Supabase que lleva el token de quien conectó (la RLS decide qué puede ver y cambiar).

import * as tablero from "@/lib/tablero/nucleo";
import * as delegar from "@/lib/tablero/nucleo-delegar";
import type { Etiqueta } from "@/lib/tablero/tipos";
import type { Integrante, Puertos } from "./puertos";

export function puertosDeSupabase(sesion: tablero.Sesion, correo: string): Puertos {
  const { supabase } = sesion;
  return {
    yo: { id: sesion.uid, correo },
    async equipo() {
      const { data, error } = await supabase.from("users").select("id,name,email").order("name");
      if (error) throw new Error(`No se pudo leer el equipo: ${error.message}`);
      return ((data ?? []) as { id: string; name: string; email: string | null }[]).map(
        (u): Integrante => ({ id: u.id, nombre: u.name, correo: u.email }),
      );
    },
    async etiquetas() {
      const { data, error } = await supabase.from("tags").select("id,name,color").order("name").returns<Etiqueta[]>();
      if (error) throw new Error(`No se pudieron leer las etiquetas: ${error.message}`);
      return data ?? [];
    },
    reloj: () => tablero.relojDelUsuario(supabase),
    tablero: () => tablero.cargarTablero(sesion),
    crear: (ficha) => tablero.crearFicha(sesion, ficha),
    mover: (id, col, position, reacomodo) => tablero.moverFicha(sesion, id, col, position, reacomodo),
    editar: (id, cambios) => tablero.editarFicha(sesion, id, cambios),
    eliminar: (id) => tablero.eliminarFicha(sesion, id),
    estatus: (id, texto) => tablero.cambiarEstatusFicha(sesion, id, texto),
    avance: (id, valor) => tablero.cambiarAvanceFicha(sesion, id, valor),
    historial: (id) => tablero.historialDe(sesion, id),
    enviar: (id, para) => delegar.enviarFicha(sesion, id, para),
    retirar: (id) => delegar.retirarFicha(sesion, id),
    enviados: () => delegar.cargarEnviados(sesion),
    conversacion: (id) => delegar.cargarConversacion(sesion, id),
    comentar: (id, texto) => delegar.comentar(sesion, id, texto),
    toque: (id) => delegar.darToque(sesion, id),
    avisos: () => delegar.cargarAvisos(sesion),
  };
}
