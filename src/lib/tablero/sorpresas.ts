// Cumpleaños y aniversario en intra (docs/02, sección 55). Funciones puras. Las fechas de cada quien
// no están en el código: el repositorio es público (docs/despliegue.md, FECHAS_DEL_EQUIPO).

import { diasEntre, sumarDias } from "@/lib/tiempo/tiempo";

/** Lo mío, y solo lo mío, es lo que llega a mi pantalla. */
export interface MisFechas {
  /** 'MM-DD': el año no se guarda ni hace falta. */
  cumple?: string;
  /** 'AAAA-MM-DD' */
  entro?: string;
  nina?: boolean;
}

export interface Sorpresa {
  tipo: "cumple" | "aniversario";
  /** El día que tocaba. */
  dia: string;
  /** Años en intra; en un cumpleaños, 0. */
  anos: number;
  /** Cuántos días después se abre: 0 es el mero día. */
  tarde: number;
}

/** Si cae en fin de semana o puente, se guarda hasta que abras. */
export const DIAS_QUE_ESPERA = 3;

/** La que toca hoy o la que quedó pendiente estos días. Si se juntan, la más reciente; empatadas, el cumpleaños. */
export function sorpresaDe(f: MisFechas | null | undefined, hoy: string): Sorpresa | null {
  if (!f) return null;
  for (let tarde = 0; tarde <= DIAS_QUE_ESPERA; tarde++) {
    const dia = sumarDias(hoy, -tarde);
    if (f.cumple === dia.slice(5)) return { tipo: "cumple", dia, anos: 0, tarde };
    if (f.entro?.slice(5) === dia.slice(5)) {
      const anos = Number(dia.slice(0, 4)) - Number(f.entro.slice(0, 4));
      if (anos > 0) return { tipo: "aniversario", dia, anos, tarde };
    }
  }
  return null;
}

/** Llega; ya abierta se queda el recuerdo ese día; quitada o de otro día, nada. */
export type Paso = "llega" | "queda" | "nada";
export const marcaDe = (s: Sorpresa, paso: "queda" | "nada", hoy: string) => `${s.tipo}|${s.dia}|${paso}|${hoy}`;
export function pasoDe(s: Sorpresa, guardado: string | null, hoy: string): Paso {
  const [tipo, dia, paso, cuando] = (guardado ?? "").split("|");
  if (tipo !== s.tipo || dia !== s.dia) return "llega";
  return paso === "queda" && cuando === hoy ? "queda" : "nada";
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const anosEnIntra = (n: number) => `${n} ${n === 1 ? "año" : "años"} en intra`;
export function tituloDeSorpresa(s: Sorpresa, nombre: string): string {
  if (s.tipo === "aniversario") return anosEnIntra(s.anos);
  return `Feliz cumpleaños${s.tarde ? " atrasado" : ""}, ${nombre}`;
}
export function debajoDeSorpresa(s: Sorpresa, hoy: string): string {
  if (s.tipo === "aniversario") return s.anos === 1 ? "Este es el primer piso" : "Cada año que pasa le ponemos otro piso";
  if (!s.tarde) return "Hoy el día es tuyo";
  return `Fue ${diasEntre(s.dia, hoy) === 1 ? "ayer" : `el ${DIAS[new Date(`${s.dia}T00:00:00Z`).getUTCDay()]}`}, pero te guardamos pastel`;
}

/** Lo que trae el secreto: un JSON en base64, por correo. Si viene mal, no hay sorpresas y nada falla. */
export function leerFechas(secreto: string | undefined, correo: string | null | undefined): MisFechas | null {
  if (!secreto || !correo) return null;
  try {
    const x = (JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(secreto.trim()), (c) => c.charCodeAt(0)))) as Record<string, MisFechas>)[correo.toLowerCase()];
    if (!x) return null;
    return {
      ...(/^\d{2}-\d{2}$/.test(x.cumple ?? "") ? { cumple: x.cumple } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(x.entro ?? "") ? { entro: x.entro } : {}),
      nina: Boolean(x.nina),
    };
  } catch {
    return null;
  }
}
