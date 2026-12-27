"use client";

import { createContext, useContext } from "react";

// Cómo se dice que algo urge. El diseño publicado habla de «toque»; el nuevo solo dice que urge
// (decisión 207). Es lo mismo por debajo: uno al día. Al publicar el nuevo se queda solo `URGE`.

export interface PalabrasUrge {
  boton: string;
  yaHoy: string;
  dialogo: string;
  pregunta: (el: string) => string;
  si: string;
  falla: string;
  /** En la conversación: lo que hice yo y lo que hizo la otra persona. */
  mio: string;
  suyo: (quien: string) => string;
  /** En la fila de Enviados, con «hoy» o «ayer». */
  fila: (cuando: string) => string;
}

export const TOQUE: PalabrasUrge = {
  boton: "Dar un toque: esto urge",
  yaHoy: "Toque enviado hoy",
  dialogo: "Confirmar toque",
  pregunta: (el) => `¿Darle un toque a ${el}? Le avisa que urge.`,
  si: "Dar toque",
  falla: "No se pudo dar el toque. Revisa tu conexión.",
  mio: "Diste un toque: esto urge",
  suyo: (quien) => `${quien} dio un toque: esto urge`,
  fila: (cuando) => `Toque ${cuando}`,
};

export const URGE: PalabrasUrge = {
  boton: "Avisar que urge",
  yaHoy: "Hoy ya avisaste que urge",
  dialogo: "Confirmar que urge",
  pregunta: (el) => `¿Avisarle a ${el} que urge?`,
  si: "Avisar",
  falla: "No se pudo avisar. Revisa tu conexión.",
  mio: "Avisaste que urge",
  suyo: (quien) => `${quien} avisó que urge`,
  fila: () => "Urge",
};

export const Palabras = createContext<PalabrasUrge>(TOQUE);
export const usePalabras = () => useContext(Palabras);
