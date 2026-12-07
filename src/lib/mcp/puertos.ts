// Lo que las herramientas del conector de Claude necesitan del tablero. En producción lo da
// puertosDeSupabase (puertos-supabase.ts) con el núcleo y el token de quien conectó; en las
// pruebas, un tablero en memoria. Así las herramientas no saben nada de Supabase ni de HTTP.

import type { Aviso } from "@/lib/tablero/avisos";
import type { Enviado, Mensaje } from "@/lib/tablero/delegar";
import type { Reacomodo } from "@/lib/tablero/repositorio";
import type { CambiosFicha, Cliente, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Reloj } from "@/lib/tablero/tipos";

/** Alguien del equipo, con su correo para encontrarlo por nombre o por correo. */
export interface Integrante {
  id: string;
  nombre: string;
  correo: string | null;
}

export interface Puertos {
  /** Quién conectó a Claude. */
  yo: { id: string; correo: string };
  equipo(): Promise<Integrante[]>;
  etiquetas(): Promise<Etiqueta[]>;
  /** El catálogo de clientes del equipo (decisión 188). */
  clientes(): Promise<Cliente[]>;
  /** El reloj de quien conectó (su zona y la hora del servidor). */
  reloj(): Promise<Reloj>;
  tablero(): Promise<Ficha[]>;
  crear(ficha: Ficha): Promise<Ficha[]>;
  mover(id: string, col: ColumnaId, position: number, reacomodo: Reacomodo[]): Promise<Ficha[]>;
  editar(id: string, cambios: CambiosFicha): Promise<Ficha[]>;
  eliminar(id: string): Promise<void>;
  estatus(id: string, texto: string): Promise<Ficha[]>;
  avance(id: string, valor: number | null): Promise<Ficha[]>;
  historial(id: string): Promise<EntradaHistorial[]>;
  enviar(id: string, para: string): Promise<void>;
  retirar(id: string): Promise<Ficha[]>;
  enviados(): Promise<Enviado[]>;
  conversacion(id: string): Promise<Mensaje[]>;
  comentar(id: string, texto: string): Promise<Mensaje>;
  toque(id: string): Promise<void>;
  avisos(): Promise<Aviso[]>;
}
