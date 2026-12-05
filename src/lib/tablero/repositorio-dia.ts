// Dónde se guarda el día. El tablero aplica el plan con las reglas puras (dia.ts) para verlo al
// instante; la base hace lo mismo en una transacción (empezar_dia, cerrar_dia).

import { adelantarDia, cerrarDia, empezarDia, posponerDia } from "./acciones-dia";
import type { RepositorioTablero } from "./repositorio";
import type { Ficha } from "./tipos";
import { conVersion } from "./version";

export interface RepositorioDia {
  /** `cambiadas`: las fichas como quedaron en pantalla (la memoria las guarda tal cual). */
  empezar(elegidas: string[], cambiadas: Ficha[]): Promise<void>;
  /** «Adelantar algo» con el plan cumplido: mismas reglas que empezar, sobre el día ya empezado. */
  adelantar(elegidas: string[], cambiadas: Ficha[]): Promise<void>;
  /** Hoy ya se abrió solo «Empezar mi día»: no se vuelve a abrir solo. */
  posponer(): Promise<void>;
  cerrar(manana: string[]): Promise<void>;
}

export const repositorioDiaServidor: RepositorioDia = conVersion({
  empezar: async (elegidas) => void (await empezarDia(elegidas)),
  adelantar: async (elegidas) => void (await adelantarDia(elegidas)),
  posponer: () => posponerDia(),
  cerrar: async (manana) => void (await cerrarDia(manana)),
});

/** En memoria (/prueba y pruebas): las fichas movidas se guardan en el tablero de memoria. */
export function repositorioDiaEnMemoria(tablero: () => RepositorioTablero): RepositorioDia {
  return {
    empezar: async (_elegidas, cambiadas) => void (await tablero().restaurar(cambiadas, [])),
    adelantar: async (_elegidas, cambiadas) => void (await tablero().restaurar(cambiadas, [])),
    posponer: async () => undefined,
    cerrar: async () => undefined,
  };
}
