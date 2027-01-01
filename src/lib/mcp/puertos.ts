// Lo que las herramientas del conector de Claude necesitan del tablero. En producción lo da
// puertosDeSupabase (puertos-supabase.ts) con el núcleo y el token de quien conectó; en las
// pruebas, un tablero en memoria. Así las herramientas no saben nada de Supabase ni de HTTP.

import type { Archivo, ArchivoSubido } from "@/lib/tablero/adjuntos";
import type { Aviso } from "@/lib/tablero/avisos";
import type { Movimiento } from "@/lib/tablero/chats";
import type { Enviado, Mensaje } from "@/lib/tablero/delegar";
import type { Grupo } from "@/lib/tablero/grupos";
import type { Reacomodo } from "@/lib/tablero/repositorio";
import type { CambiosFicha, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Reloj } from "@/lib/tablero/tipos";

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
  enviar(id: string, para: string, vistoBueno?: boolean): Promise<void>;
  /** «Sí, quedó» y «Regresarlo» sobre algo que envié y ya cerraron. */
  vistoBueno(id: string): Promise<void>;
  regresar(id: string, motivo: string): Promise<void>;
  retirar(id: string): Promise<Ficha[]>;
  enviados(): Promise<Enviado[]>;
  conversacion(id: string): Promise<Mensaje[]>;
  comentar(id: string, texto: string): Promise<Mensaje>;
  /** Al chat general con alguien, sin ficha. */
  escribirle(persona: string, texto: string): Promise<unknown>;
  /** Mis grupos y cuáles tengo en silencio. */
  grupos(): Promise<{ grupos: Grupo[]; callados: string[] }>;
  /** Todos mis chats. Leerlos no los marca como leídos. */
  chat(): Promise<Movimiento[]>;
  /** Los robots que escriben en mis grupos, para decir su nombre. */
  robots(): Promise<{ id: string; nombre: string }[]>;
  /** La zona horaria de quien conectó. */
  zona(): Promise<string>;
  escribirEnGrupo(grupo: string, texto: string): Promise<unknown>;
  /** Un lugar para subir un archivo, con permiso de un solo uso. */
  prepararSubida(): Promise<{ ruta: string; url: string }>;
  subirTexto(contenido: string): Promise<string>;
  adjuntar(id: string, archivo: ArchivoSubido): Promise<unknown>;
  /** Un archivo al chat general con alguien. */
  mandarArchivo(persona: string, archivo: ArchivoSubido): Promise<unknown>;
  mandarArchivoAGrupo(grupo: string, archivo: ArchivoSubido): Promise<unknown>;
  archivos(id: string): Promise<Archivo[]>;
  toque(id: string): Promise<void>;
  avisos(): Promise<Aviso[]>;
}
