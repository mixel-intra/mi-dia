// Casos de prueba de docs/02-reglas-de-negocio.md, secciones 1 (fichas y columnas) y 2 (crear).

import { describe, expect, it } from "vitest";
import {
  alternarHecho,
  colocar,
  combinar,
  crear,
  creadasPor,
  deColumna,
  deshacer,
  destinoConTeclado,
  editar,
  eliminar,
  limpiarTitulo,
  mover,
  valoresPorFiltro,
} from "./reglas";
import { relojDe } from "./fechas";
import type { ColumnaId, Ficha, Reloj } from "./tipos";

const LUNES: Reloj = { hoy: "2026-11-30", ahora: "2026-11-30T15:00:00.000Z" };
const MARTES: Reloj = { hoy: "2026-12-01", ahora: "2026-12-01T15:00:00.000Z" };

function ficha(id: string, col: ColumnaId, position: number, extra: Partial<Ficha> = {}): Ficha {
  return {
    id,
    col,
    position,
    title: `Ficha ${id}`,
    notes: "",
    tagId: null,
    priority: "media",
    dueOn: null,
    prevCol: null,
    doneAt: col === "done" ? "2026-11-20T15:00:00.000Z" : null,
    doneOn: col === "done" ? "2026-11-20" : null,
    sinceOn: "2026-11-20",
    sentBy: null,
    sentAt: null,
    isNew: false,
    ...extra,
  };
}

function tablero(): Ficha[] {
  return [
    ficha("r1", "inbox", 0, { sentBy: "ana", sentAt: "2026-11-29T15:00:00.000Z", isNew: true }),
    ficha("t1", "todo", 0),
    ficha("t2", "todo", 1),
    ficha("t3", "todo", 2),
    ficha("h1", "doing", 0),
    ficha("h2", "doing", 1),
    ficha("v1", "review", 0),
    ficha("d1", "done", 0, { prevCol: "review" }),
  ];
}

const ids = (fichas: Ficha[], col: ColumnaId) => deColumna(fichas, col).map((f) => f.id);
const porId = (fichas: Ficha[]) => [...fichas].sort((a, b) => a.id.localeCompare(b.id));

describe("02 · 1. Fichas y columnas", () => {
  it("ficha en Hoy → palomita → queda en Hecho con fecha de hoy; palomita otra vez → regresa a Hoy", () => {
    const hecha = alternarHecho(tablero(), "h2", MARTES)!;
    expect(hecha.destino).toBe("done");
    const f = hecha.resultado.fichas.find((x) => x.id === "h2")!;
    expect(f.col).toBe("done");
    expect(f.doneOn).toBe("2026-12-01");
    expect(f.doneAt).toBe(MARTES.ahora);
    expect(f.prevCol).toBe("doing");
    expect(ids(hecha.resultado.fichas, "done")[0]).toBe("h2"); // arriba de Hecho

    const regreso = alternarHecho(hecha.resultado.fichas, "h2", MARTES)!;
    expect(regreso.destino).toBe("doing");
    const g = regreso.resultado.fichas.find((x) => x.id === "h2")!;
    expect(g.col).toBe("doing");
    expect(g.doneAt).toBeNull(); // sacar de Hecho borra la fecha de terminado
    expect(g.doneOn).toBeNull();
    expect(ids(regreso.resultado.fichas, "doing")[0]).toBe("h2");
  });

  it("ficha que llegó a Recibidos y se marcó hecha → al desmarcar regresa a Por hacer, no a Recibidos", () => {
    const hecha = alternarHecho(tablero(), "r1", MARTES)!;
    expect(hecha.resultado.fichas.find((x) => x.id === "r1")!.prevCol).toBe("inbox");
    const regreso = alternarHecho(hecha.resultado.fichas, "r1", MARTES)!;
    expect(regreso.destino).toBe("todo");
    expect(ids(regreso.resultado.fichas, "todo")[0]).toBe("r1");
    expect(ids(regreso.resultado.fichas, "inbox")).toEqual([]);
  });

  it("si no se sabe de dónde venía, al desmarcar va a Por hacer", () => {
    const fichas = [ficha("x", "done", 0, { prevCol: null })];
    expect(alternarHecho(fichas, "x", MARTES)!.destino).toBe("todo");
  });

  it("Mayús + flecha izquierda sobre una ficha en Por hacer no hace nada", () => {
    const fichas = tablero();
    const visibles = (col: ColumnaId) => deColumna(fichas, col);
    const t1 = fichas.find((f) => f.id === "t1")!;
    expect(destinoConTeclado(visibles, t1, "ArrowLeft")).toBeNull();
  });

  it("Mayús + flechas: derecha a la misma altura en la siguiente columna; arriba y abajo dentro de la columna", () => {
    const fichas = tablero();
    const visibles = (col: ColumnaId) => deColumna(fichas, col);
    const t2 = fichas.find((f) => f.id === "t2")!;
    expect(destinoConTeclado(visibles, t2, "ArrowRight")).toEqual({ col: "doing", antesDeId: "h2" });
    expect(destinoConTeclado(visibles, t2, "ArrowUp")).toEqual({ col: "todo", antesDeId: "t1" });
    expect(destinoConTeclado(visibles, t2, "ArrowDown")).toEqual({ col: "todo", antesDeId: null });
    const t3 = fichas.find((f) => f.id === "t3")!;
    expect(destinoConTeclado(visibles, t3, "ArrowDown")).toBeNull();
    const d1 = fichas.find((f) => f.id === "d1")!;
    expect(destinoConTeclado(visibles, d1, "ArrowRight")).toBeNull();
  });

  it("mover y luego Deshacer deja el tablero idéntico a antes", () => {
    const antes = tablero();
    const r = mover(antes, "t2", "review", "v1", MARTES)!;
    expect(ids(r.fichas, "review")).toEqual(["t2", "v1"]);
    expect(porId(deshacer(r.fichas, r))).toEqual(porId(antes));

    const hecha = alternarHecho(antes, "h1", MARTES)!.resultado;
    expect(porId(deshacer(hecha.fichas, hecha))).toEqual(porId(antes));
  });

  it("mover a otra columna registra la fecha local en que entró y apaga «nuevo»", () => {
    const r = mover(tablero(), "r1", "doing", null, MARTES)!;
    const f = r.fichas.find((x) => x.id === "r1")!;
    expect(f.sinceOn).toBe("2026-12-01");
    expect(f.isNew).toBe(false);
    expect(ids(r.fichas, "doing")).toEqual(["h1", "h2", "r1"]);
  });

  it("reacomodar dentro de la misma columna no cambia la fecha en que entró", () => {
    const r = mover(tablero(), "t3", "todo", "t1", MARTES)!;
    expect(ids(r.fichas, "todo")).toEqual(["t3", "t1", "t2"]);
    expect(r.fichas.find((x) => x.id === "t3")!.sinceOn).toBe("2026-11-20");
    expect(r.despues).toHaveLength(1); // solo se guarda la ficha movida
  });

  it("soltarla en el mismo lugar no es un cambio", () => {
    expect(mover(tablero(), "t2", "todo", "t3", MARTES)).toBeNull();
    expect(mover(tablero(), "t3", "todo", null, MARTES)).toBeNull();
  });

  it("Recibidos solo recibe por envío: no se puede mover una ficha hacia Recibidos", () => {
    expect(mover(tablero(), "t1", "inbox", null, MARTES)).toBeNull();
    // la que ya está ahí sí se puede reacomodar dentro (o regresar en el mismo arrastre)
    const fichas = [...tablero(), ficha("r2", "inbox", 1, { sentBy: "ana" })];
    expect(ids(mover(fichas, "r2", "inbox", "r1", MARTES)!.fichas, "inbox")).toEqual(["r2", "r1"]);
  });

  it("cuando ya no cabe una posición entre dos fichas, se numera la columna otra vez", () => {
    const fichas = [ficha("a", "todo", 0), ficha("b", "todo", 1e-7), ficha("c", "doing", 0)];
    const r = mover(fichas, "c", "todo", "b", MARTES)!;
    expect(ids(r.fichas, "todo")).toEqual(["a", "c", "b"]);
    expect(r.despues.map((f) => f.id).sort()).toEqual(["b", "c"]);
    expect(porId(deshacer(r.fichas, r))).toEqual(porId(fichas));
  });

  it("el día que se guarda es el del usuario: 23:30 del lunes en Mérida sigue siendo lunes", () => {
    // 23:30 en Mérida (UTC−6) = 05:30 del martes en UTC
    const reloj = relojDe("America/Merida", new Date("2026-12-01T05:30:00Z"));
    expect(reloj.hoy).toBe("2026-11-30");
    const f = colocar(ficha("x", "doing", 0), "done", 0, reloj);
    expect(f.doneOn).toBe("2026-11-30");
    expect(f.sinceOn).toBe("2026-11-30");
  });
});

describe("02 · 2. Crear", () => {
  it("«+» en Hoy, escribir «Llamar al banco», Enter → ficha arriba de Hoy", () => {
    const r = crear(tablero(), { id: "n1", col: "doing", title: "Llamar al banco" }, MARTES)!;
    expect(ids(r.fichas, "doing")[0]).toBe("n1");
    const f = r.fichas.find((x) => x.id === "n1")!;
    expect(f.title).toBe("Llamar al banco");
    expect(f.priority).toBe("media"); // prioridad por defecto
    expect(f.sinceOn).toBe("2026-12-01");
    expect(f.doneAt).toBeNull();
  });

  it("título vacío → no se crea nada", () => {
    expect(crear(tablero(), { id: "n1", col: "todo", title: "" }, MARTES)).toBeNull();
    expect(crear(tablero(), { id: "n1", col: "todo", title: "   \n  " }, MARTES)).toBeNull();
  });

  it("se limpian los espacios repetidos del título", () => {
    expect(limpiarTitulo("  Llamar   al\nbanco  ")).toBe("Llamar al banco");
    const r = crear(tablero(), { id: "n1", col: "todo", title: "  Llamar   al\nbanco " }, MARTES)!;
    expect(r.fichas.find((x) => x.id === "n1")!.title).toBe("Llamar al banco");
  });

  it("con filtro «Etiqueta: Ventas» activo, lo creado nace con etiqueta Ventas", () => {
    const valores = valoresPorFiltro({ etiquetas: ["ventas"], prioridades: [], fechas: [] }, MARTES.hoy);
    expect(valores).toEqual({ tagId: "ventas", priority: "media", dueOn: null });
    const r = crear(tablero(), { id: "n1", col: "todo", title: "Cotizar", ...valores }, MARTES)!;
    expect(r.fichas.find((x) => x.id === "n1")!.tagId).toBe("ventas");
  });

  it("hereda los filtros solo cuando son únicos: una prioridad, fecha de hoy", () => {
    expect(valoresPorFiltro({ etiquetas: ["a", "b"], prioridades: ["alta"], fechas: ["today"] }, MARTES.hoy)).toEqual({
      tagId: null,
      priority: "alta",
      dueOn: "2026-12-01",
    });
    expect(valoresPorFiltro({ etiquetas: [], prioridades: ["alta", "baja"], fechas: ["today", "none"] }, MARTES.hoy)).toEqual({
      tagId: null,
      priority: "media",
      dueOn: null,
    });
  });

  it("crear directamente en Hecho le pone fecha de terminado de hoy", () => {
    const r = crear(tablero(), { id: "n1", col: "done", title: "Ya quedó" }, MARTES)!;
    const f = r.fichas.find((x) => x.id === "n1")!;
    expect(f.doneOn).toBe("2026-12-01");
    expect(f.doneAt).toBe(MARTES.ahora);
    expect(ids(r.fichas, "done")[0]).toBe("n1");
  });

  it("no se crea en Recibidos", () => {
    expect(crear(tablero(), { id: "n1", col: "inbox", title: "Algo" }, MARTES)).toBeNull();
  });

  it("deshacer una creación la quita", () => {
    const antes = tablero();
    const r = crear(antes, { id: "n1", col: "todo", title: "Algo" }, MARTES)!;
    expect(creadasPor(r)).toEqual(["n1"]);
    expect(porId(deshacer(r.fichas, r))).toEqual(porId(antes));
  });
});

describe("Editar y eliminar", () => {
  it("editar cambia los datos; un título vacío no borra el que había", () => {
    const r = editar(tablero(), "t1", { title: "  ", notes: " Nota ", priority: "alta", dueOn: "2026-12-03", tagId: "ventas" })!;
    const f = r.fichas.find((x) => x.id === "t1")!;
    expect(f.title).toBe("Ficha t1");
    expect(f.notes).toBe("Nota");
    expect(f.priority).toBe("alta");
    expect(f.dueOn).toBe("2026-12-03");
    expect(f.tagId).toBe("ventas");
    expect(editar(r.fichas, "t1", { notes: "Nota" })).toBeNull(); // sin cambios
  });

  it("editar y cambiar de columna se deshacen juntos", () => {
    const antes = tablero();
    const e = editar(antes, "t1", { title: "Otro título" })!;
    const m = mover(e.fichas, "t1", "doing", "h1", LUNES)!;
    const ambos = combinar(e, m);
    expect(ambos.antes).toHaveLength(1);
    expect(ambos.despues[0].title).toBe("Otro título");
    expect(ambos.despues[0].col).toBe("doing");
    expect(porId(deshacer(ambos.fichas, ambos))).toEqual(porId(antes));
  });

  it("eliminar y deshacer regresa la ficha tal cual", () => {
    const antes = tablero();
    const r = eliminar(antes, "h1")!;
    expect(r.fichas.some((f) => f.id === "h1")).toBe(false);
    expect(r.borradas).toEqual(["h1"]);
    expect(porId(deshacer(r.fichas, r))).toEqual(porId(antes));
  });
});
