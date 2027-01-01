import "server-only";

// Los puertos del conector con la base real: el mismo núcleo que usa la página, con el cliente de
// Supabase que lleva el token de quien conectó (la RLS decide qué puede ver y cambiar).

import * as tablero from "@/lib/tablero/nucleo";
import * as adjuntos from "@/lib/tablero/nucleo-adjuntos";
import * as delegar from "@/lib/tablero/nucleo-delegar";
import * as grupos from "@/lib/tablero/nucleo-grupos";
import { misRobots } from "@/lib/tablero/nucleo-robots";
import { conNotificaciones } from "@/lib/notificaciones/mandar";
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
    etiquetas: () => tablero.misEtiquetas(sesion),
    reloj: () => tablero.relojDelUsuario(supabase),
    tablero: () => tablero.cargarTablero(sesion),
    crear: (ficha) => tablero.crearFicha(sesion, ficha),
    mover: (id, col, position, reacomodo) => conNotificaciones(sesion, (s) => tablero.moverFicha(s, id, col, position, reacomodo)),
    editar: (id, cambios) => tablero.editarFicha(sesion, id, cambios),
    eliminar: (id) => tablero.eliminarFicha(sesion, id),
    estatus: (id, texto) => tablero.cambiarEstatusFicha(sesion, id, texto),
    avance: (id, valor) => tablero.cambiarAvanceFicha(sesion, id, valor),
    historial: (id) => tablero.historialDe(sesion, id),
    enviar: (id, para, vistoBueno) => conNotificaciones(sesion, (s) => delegar.enviarFicha(s, id, para, vistoBueno === true)),
    vistoBueno: (id) => delegar.darVistoBueno(sesion, id),
    regresar: (id, motivo) => conNotificaciones(sesion, (s) => delegar.regresarFicha(s, id, motivo)),
    retirar: (id) => delegar.retirarFicha(sesion, id),
    enviados: () => delegar.cargarEnviados(sesion),
    conversacion: (id) => delegar.cargarConversacion(sesion, id),
    comentar: (id, texto) => conNotificaciones(sesion, (s) => delegar.comentar(s, id, texto)),
    escribirle: (persona, texto) => conNotificaciones(sesion, (s) => delegar.escribirle(s, persona, { texto })),
    grupos: async () => {
      const { grupos: lista, lado } = await grupos.misGrupos(sesion);
      return { grupos: lista, callados: lado.callados };
    },
    chat: () => delegar.cargarChat(sesion),
    robots: async () => (await misRobots(sesion)).robots,
    zona: () => tablero.zonaDelUsuario(supabase),
    escribirEnGrupo: (grupo, texto) => conNotificaciones(sesion, (s) => grupos.escribirEnGrupo(s, grupo, { texto })),
    prepararSubida: () => adjuntos.prepararSubida(sesion),
    subirTexto: (contenido) => adjuntos.subirTexto(sesion, contenido),
    adjuntar: (id, archivo) => adjuntos.adjuntarAFicha(sesion, id, archivo),
    mandarArchivo: (persona, archivo) => conNotificaciones(sesion, (s) => delegar.escribirle(s, persona, { archivo })),
    mandarArchivoAGrupo: (grupo, archivo) => conNotificaciones(sesion, (s) => grupos.escribirEnGrupo(s, grupo, { archivo })),
    archivos: (id) => adjuntos.archivosDeFicha(sesion, id),
    toque: (id) => conNotificaciones(sesion, (s) => delegar.darToque(s, id)),
    // Claude solo lee los avisos sin ver; el historial es de la campana.
    avisos: async () => (await delegar.cargarAvisos(sesion)).filter((a) => !a.leido),
  };
}
