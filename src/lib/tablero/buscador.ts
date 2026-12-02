// El buscador grande (decisión 118): con F se abre al centro y busca a la vez en mi tablero y en
// lo que envié. Sin acentos ni mayúsculas; cada palabra tiene que aparecer. Primero lo que
// coincide en el título; dentro de eso, lo abierto antes que lo hecho.

import type { Enviado } from "./delegar";
import { plegar } from "./reglas";
import { columna, type Ficha } from "./tipos";

export type Hallazgo =
  | { tipo: "ficha"; id: string; titulo: string; detalle: string; hecho: boolean }
  | { tipo: "enviado"; id: string; titulo: string; detalle: string; hecho: boolean; persona: string };

export interface ContextoBuscador {
  etiqueta: (id: string) => string;
  persona: (id: string) => string;
}

export const MAXIMO_HALLAZGOS = 8;

export function buscarTodo(
  fichas: readonly Ficha[],
  enviados: readonly Enviado[],
  texto: string,
  ctx: ContextoBuscador,
  maximo = MAXIMO_HALLAZGOS,
): Hallazgo[] {
  const palabras = plegar(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  const todas = (donde: string) => palabras.every((p) => donde.includes(p));
  const con: { h: Hallazgo; enTitulo: boolean }[] = [];

  for (const f of fichas) {
    const etiqueta = f.tagId ? ctx.etiqueta(f.tagId) : "";
    const de = f.sentBy ? ctx.persona(f.sentBy) : "";
    const titulo = plegar(f.title);
    if (!todas(plegar(`${f.title} ${f.statusText ?? ""} ${f.notes} ${etiqueta} ${de}`))) continue;
    const detalle = [columna(f.col).nombre, etiqueta, de ? `De ${de}` : ""].filter(Boolean).join(" · ");
    con.push({ h: { tipo: "ficha", id: f.id, titulo: f.title, detalle, hecho: f.col === "done" }, enTitulo: todas(titulo) });
  }
  for (const e of enviados) {
    const para = ctx.persona(e.para);
    if (!todas(plegar(`${e.title} ${e.statusText ?? ""} ${para}`))) continue;
    con.push({
      h: { tipo: "enviado", id: e.id, titulo: e.title, detalle: `Enviado a ${para} · ${columna(e.col).nombre}`, hecho: e.col === "done", persona: e.para },
      enTitulo: todas(plegar(e.title)),
    });
  }
  const peso = (x: { h: Hallazgo; enTitulo: boolean }) => (x.enTitulo ? 0 : 2) + (x.h.hecho ? 1 : 0);
  return con
    .map((x, i) => ({ x, i }))
    .sort((a, b) => peso(a.x) - peso(b.x) || a.i - b.i)
    .slice(0, maximo)
    .map(({ x }) => x.h);
}
