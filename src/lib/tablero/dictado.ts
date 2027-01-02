// Dictar en el campo del chat (docs/02, sección 65): cómo se junta lo que va entendiendo el
// navegador con lo que ya estaba escrito. Funciones puras.

/** Lo dictado hasta ahora. Chrome en Android repite en cada parte todo lo anterior: esa sustituye. */
export function juntarDictado(partes: readonly string[]): string {
  let todo = "";
  for (const parte of partes) {
    const p = parte.trim().replace(/\s+/g, " ");
    if (!p) continue;
    todo = todo && !p.toLowerCase().startsWith(todo.toLowerCase()) ? `${todo} ${p}` : p;
  }
  return todo;
}

/** Lo dictado va después de lo escrito; con mayúscula si empieza una frase. */
export function conDictado(antes: string, dictado: string, tope = 2000): string {
  if (!dictado) return antes;
  const empieza = /(^|[.?!…\n])\s*$/.test(antes);
  const d = empieza ? dictado[0].toLocaleUpperCase("es-MX") + dictado.slice(1) : dictado;
  return `${antes}${antes && !/\s$/.test(antes) ? " " : ""}${d}`.slice(0, tope);
}

/** Qué decir si no se pudo; nada si solo fue silencio o lo detuve yo. */
export function errorDeDictado(codigo: string): string | null {
  if (codigo === "no-speech" || codigo === "aborted") return null;
  if (codigo === "not-allowed") return "No hay permiso para usar el micrófono.";
  if (codigo === "audio-capture") return "No se encontró un micrófono.";
  if (codigo === "network") return "No se pudo dictar. Revisa tu conexión.";
  return "Aquí no se puede dictar. Usa el micrófono de tu teclado.";
}
