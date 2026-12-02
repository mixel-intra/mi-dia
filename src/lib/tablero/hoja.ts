// Al crear un pendiente, cerrar la hoja sin decidir (clic fuera o Esc) ya no lo guarda ni lo
// descarta a ciegas: si escribiste algo, pregunta (decisión 112). Sin nada escrito, solo se cierra.

export interface LoEscrito {
  title: string;
  notes: string;
  estatus: string;
  para: string;
}

/** ¿Hay algo que se perdería al cerrar la hoja de crear? */
export function hayAlgoEscrito(v: LoEscrito): boolean {
  return Boolean(v.title.trim() || v.notes.trim() || v.estatus.trim() || v.para);
}

/** Sin título no se puede agregar ni enviar: la pregunta solo ofrece seguir o descartar. */
export function sePuedeGuardar(v: LoEscrito): boolean {
  return v.title.replace(/\s+/g, " ").trim() !== "";
}
