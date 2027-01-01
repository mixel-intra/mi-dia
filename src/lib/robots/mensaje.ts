// Lo que manda el sistema de quien conectó un robot, hecho texto para el chat (docs/02, sección 61).
// Entiende lo mismo que un webhook de Slack, para que baste con cambiar la dirección. Funciones puras.

export const LARGO_DE_PARTE = 2000;
const MAXIMO_DE_PARTES = 20;
type Cosa = Record<string, unknown>;
const esCosa = (x: unknown): x is Cosa => typeof x === "object" && x !== null && !Array.isArray(x);
const lista = (x: unknown): Cosa[] => (Array.isArray(x) ? x.filter(esCosa) : []);
const texto = (x: unknown): string => (typeof x === "string" ? x : esCosa(x) && typeof x.text === "string" ? x.text : "");

/** El formato de Slack, en texto simple: la liga queda a la vista y las negritas, sin asteriscos. */
export function sinFormato(s: string): string {
  return s
    .replace(/<(https?:\/\/[^|>\s]+)\|([^>]*)>/g, (_, url: string, dice: string) => (!dice.trim() || url.includes(dice.trim()) ? url : `${dice.trim()}: ${url}`))
    .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
    .replace(/<(?:mailto|tel):([^|>]+)(?:\|([^>]*))?>/g, (_, a: string, dice?: string) => dice || a)
    .replace(/<!(channel|here|everyone)(?:\|[^>]*)?>/g, "")
    .replace(/<[#@!][^|>]*\|([^>]*)>/g, "$1")
    .replace(/<[#@!][^>]*>/g, "")
    .replace(/(^|[\s(])\*(\S(?:[^*\n]*\S)?)\*(?=$|[\s).,:;!?])/gm, "$1$2")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function deBloque(b: Cosa): string {
  const campos = lista(b.fields).map(texto);
  const elementos = b.type === "context" ? lista(b.elements).map(texto) : [];
  return [texto(b.text), ...campos, ...elementos].filter(Boolean).join("\n");
}
function deAdjunto(a: Cosa): string {
  const bloques = lista(a.blocks).map(deBloque).filter(Boolean);
  if (bloques.length) return bloques.join("\n");
  const campos = lista(a.fields).map((f) => [f.title, f.value].filter((x) => typeof x === "string" && x).join(": "));
  const l = [a.pretext, a.title, a.text].filter((x): x is string => typeof x === "string" && x !== "").concat(campos.filter(Boolean));
  return l.length ? l.join("\n") : texto(a.fallback);
}

/** Con bloques, Slack enseña los bloques y deja `text` para el aviso: aquí igual. */
export function leerMensaje(cuerpo: unknown): string {
  if (!esCosa(cuerpo)) return "";
  const bloques = lista(cuerpo.blocks).map(deBloque).filter(Boolean).join("\n");
  const todo = [bloques || texto(cuerpo.text), ...lista(cuerpo.attachments).map(deAdjunto)].filter(Boolean).join("\n");
  return sinFormato(todo)
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Lo que no cabe en un mensaje sigue en otro, sin cortar un renglón ni una palabra si se puede. */
export function enPartes(s: string): string[] {
  const partes: string[] = [];
  let resto = s.trim();
  while (resto && partes.length < MAXIMO_DE_PARTES) {
    if (resto.length <= LARGO_DE_PARTE) {
      partes.push(resto);
      break;
    }
    const cabe = resto.slice(0, LARGO_DE_PARTE);
    const corte = [cabe.lastIndexOf("\n"), cabe.lastIndexOf(" ")].find((i) => i > LARGO_DE_PARTE / 2) ?? LARGO_DE_PARTE;
    // Un emoji son dos piezas: no se parte a la mitad.
    const fin = corte === LARGO_DE_PARTE && /[\ud800-\udbff]$/.test(cabe) ? corte - 1 : corte;
    partes.push(resto.slice(0, fin).trim());
    resto = resto.slice(fin).trim();
  }
  return partes.filter(Boolean);
}
