// Casos de prueba de docs/02-reglas-de-negocio.md: secciones 1 (fichas y columnas), 2 (crear),
// 6 (último estatus), 7 (avance) y 14 (búsqueda y filtros).

import { describe, expect, it } from "vitest";
import {
  acomodarAvance,
  alternarHecho,
  avanzoHoy,
  cambiarAvance,
  cambiarEstatus,
  colocar,
  combinar,
  contarVisibles,
  crear,
  creadasPor,
  deColumna,
  deshacer,
  destinoConTeclado,
  editar,
  eliminar,
  hayFiltros,
  limpiarTitulo,
  mover,
  valoresElegidos,
  valoresPorFiltro,
  coincide,
  type ContextoFiltros,
  avanceEnBarra,
  partidaDeHoy,
  ponerHaciendo,
  seHace,
  textosDeAvance,
} from "./reglas";
import { relojDe } from "./fechas";
import { SIN_FILTROS, type ColumnaId, type Ficha, type Filtros, type Reloj } from "./tipos";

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
    recId: null,
    dueOn: null,
    prevCol: null,
    doneAt: col === "done" ? "2026-11-20T15:00:00.000Z" : null,
    doneOn: col === "done" ? "2026-11-20" : null,
    sinceOn: "2026-11-20",
    sentBy: null,
    sentAt: null,
    isNew: false,
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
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
    const valores = valoresPorFiltro({ etiquetas: ["ventas"], fechas: [] }, MARTES.hoy);
    expect(valores).toEqual({ tagId: "ventas", dueOn: null });
    const r = crear(tablero(), { id: "n1", col: "todo", title: "Cotizar", ...valores }, MARTES)!;
    expect(r.fichas.find((x) => x.id === "n1")!.tagId).toBe("ventas");
  });

  it("hereda los filtros solo cuando son únicos: una etiqueta, fecha de hoy", () => {
    expect(valoresPorFiltro({ etiquetas: ["a", "b"], fechas: ["today"] }, MARTES.hoy)).toEqual({
      tagId: null,
      dueOn: "2026-12-01",
    });
    expect(valoresPorFiltro({ etiquetas: [], fechas: ["today", "none"] }, MARTES.hoy)).toEqual({
      tagId: null,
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
    const r = editar(tablero(), "t1", { title: "  ", notes: " Nota ", dueOn: "2026-12-03", tagId: "ventas" })!;
    const f = r.fichas.find((x) => x.id === "t1")!;
    expect(f.title).toBe("Ficha t1");
    expect(f.notes).toBe("Nota");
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

describe("02 · 6. Último estatus e historial", () => {
  it("estatus «A» → actualizar a «B»: la ficha muestra «B»; historial: A, B", () => {
    const historial: string[] = [];
    let f = ficha("h1", "doing", 0);
    for (const texto of ["A", "B"]) {
      const c = cambiarEstatus(f, texto, MARTES)!;
      f = c.ficha;
      historial.push(c.linea!.text);
    }
    expect(f.statusText).toBe("B");
    expect(f.statusAt).toBe(MARTES.ahora);
    expect(historial).toEqual(["A", "B"]);
  });
  it("cada estatus va al historial con su hora y la columna", () => {
    const c = cambiarEstatus(ficha("v1", "review", 0), "En espera del abogado", MARTES)!;
    expect(c.linea).toEqual({ kind: "status", text: "En espera del abogado", progress: null, col: "review", at: MARTES.ahora });
  });
  it("guardar con el campo vacío no cambia nada", () => {
    const f = ficha("h1", "doing", 0, { statusText: "A" });
    expect(cambiarEstatus(f, "", MARTES)).toBeNull();
    expect(cambiarEstatus(f, "   ", MARTES)).toBeNull();
  });
  it("el mismo estatus no se repite en el historial; se limpian los espacios", () => {
    const f = ficha("h1", "doing", 0, { statusText: "Ya cayó el pago" });
    expect(cambiarEstatus(f, "  Ya   cayó el pago ", MARTES)).toBeNull();
    expect(cambiarEstatus(f, "Falta el  complemento", MARTES)!.ficha.statusText).toBe("Falta el complemento");
  });
  it("el título no cambia", () => {
    const f = ficha("h1", "doing", 0);
    expect(cambiarEstatus(f, "Nuevo", MARTES)!.ficha.title).toBe(f.title);
  });
});

describe("02 · 7. Avance", () => {
  it("40% → 55%: historial «Avance 55%»; cuenta como avanzado hoy", () => {
    const f = ficha("h1", "doing", 0, { progress: 40, progressOn: LUNES.hoy });
    const c = cambiarAvance(f, 55, MARTES)!;
    expect(c.linea!.text).toBe("Avance 55%");
    expect(c.linea!.progress).toBe(55);
    expect(c.subio).toBe(true);
    expect(c.ficha.progressOn).toBe(MARTES.hoy);
    expect(avanzoHoy(c.ficha, MARTES.hoy)).toBe(true);
  });
  it("55% → 40%: se guarda, pero no cuenta como avanzado hoy", () => {
    const f = ficha("h1", "doing", 0, { progress: 55, progressOn: LUNES.hoy });
    const c = cambiarAvance(f, 40, MARTES)!;
    expect(c.ficha.progress).toBe(40);
    expect(c.linea!.text).toBe("Avance 40%");
    expect(c.subio).toBe(false);
    expect(c.ficha.progressOn).toBe(LUNES.hoy);
    expect(avanzoHoy(c.ficha, MARTES.hoy)).toBe(false);
  });
  it("soltar en 37 → queda 35; soltar en 38 → 40", () => {
    expect(acomodarAvance(37)).toBe(35);
    expect(acomodarAvance(38)).toBe(40);
    expect(cambiarAvance(ficha("h1", "doing", 0, { progress: 20 }), 37, MARTES)!.ficha.progress).toBe(35);
  });
  it("de 0 a 100, siempre en múltiplos de 5", () => {
    expect(acomodarAvance(-10)).toBe(0);
    expect(acomodarAvance(2)).toBe(0);
    expect(acomodarAvance(98)).toBe(100);
    expect(acomodarAvance(140)).toBe(100);
    expect(acomodarAvance(Number.NaN)).toBe(0);
  });
  it("100% → la ficha pasa a Hecho", () => {
    const c = cambiarAvance(ficha("h1", "doing", 0, { progress: 80 }), 100, MARTES)!;
    expect(c.aHecho).toBe(true);
    // Ya en Hecho no se vuelve a mover.
    expect(cambiarAvance(ficha("d1", "done", 0, { progress: 80 }), 100, MARTES)!.aHecho).toBe(false);
  });
  it("agregar la barra en 0% no cuenta como avanzado hoy; agregarla en 5% sí (decisión 82)", () => {
    const sin = ficha("h1", "doing", 0);
    const cero = cambiarAvance(sin, 0, MARTES)!;
    expect(cero.ficha.progress).toBe(0);
    expect(cero.subio).toBe(false);
    expect(cero.linea!.text).toBe("Avance 0%");
    expect(avanzoHoy(cero.ficha, MARTES.hoy)).toBe(false);
    expect(cambiarAvance(sin, 5, MARTES)!.subio).toBe(true);
    expect(cambiarAvance(cero.ficha, 5, MARTES)!.subio).toBe(true);
  });
  it("«Quitar» borra el avance y no deja línea en el historial", () => {
    const c = cambiarAvance(ficha("h1", "doing", 0, { progress: 40, progressOn: MARTES.hoy }), null, MARTES)!;
    expect(c.ficha.progress).toBeNull();
    expect(c.ficha.progressOn).toBeNull();
    expect(c.linea).toBeNull();
  });
  it("el mismo porcentaje no cambia nada", () => {
    expect(cambiarAvance(ficha("h1", "doing", 0, { progress: 40 }), 42, MARTES)).toBeNull();
    expect(cambiarAvance(ficha("h1", "doing", 0), null, MARTES)).toBeNull();
  });
  it("deshacer un cambio de columna no deshace el estatus ni el avance", () => {
    const antes = tablero();
    const r = mover(antes, "h1", "done", null, MARTES)!;
    const conAvance = r.fichas.map((f) =>
      f.id === "h1" ? { ...f, statusText: "Listo", statusAt: MARTES.ahora, progress: 100, progressOn: MARTES.hoy } : f,
    );
    const h1 = deshacer(conAvance, r).find((f) => f.id === "h1")!;
    expect(h1.col).toBe("doing");
    expect(h1.statusText).toBe("Listo");
    expect(h1.progress).toBe(100);
    expect(h1.progressOn).toBe(MARTES.hoy);
  });
});

describe("02 · 14. Búsqueda y filtros", () => {
  const ETIQUETAS: Record<string, string> = { ventas: "Ventas", marketing: "Marketing", finanzas: "Finanzas" };
  const PERSONAS: Record<string, string> = { ana: "Ana Ríos", diego: "Diego Lara" };
  const ctx: ContextoFiltros = {
    hoy: MARTES.hoy,
    etiqueta: (id) => ETIQUETAS[id] ?? "",
    persona: (id) => PERSONAS[id] ?? "",
  };
  const fichas: Ficha[] = [
    ficha("a", "todo", 0, { tagId: "ventas", title: "Propuesta del hotel" }),
    ficha("b", "todo", 1, { tagId: "ventas", title: "Contrato de iguala" }),
    ficha("c", "doing", 0, { tagId: "marketing", title: "Creativos de diciembre" }),
    ficha("d", "doing", 1, { tagId: "finanzas", title: "Facturación de noviembre", notes: "Timbrar" }),
    ficha("e", "inbox", 0, { sentBy: "ana", title: "Revisar presupuesto", dueOn: "2026-12-01" }),
    ficha("f", "review", 0, { title: "Reporte", dueOn: "2026-11-30" }),
    ficha("g", "done", 0, { title: "Conciliar pagos", dueOn: "2026-11-28" }),
    ficha("h", "todo", 2, { title: "Cotizar licencias", dueOn: "2026-12-08" }),
    ficha("i", "todo", 3, { title: "Sesión de fotos", dueOn: "2026-12-09" }),
  ];
  const con = (parcial: Partial<Filtros>) => ({ ...SIN_FILTROS, ...parcial });
  const quedan = (f: Filtros) => fichas.filter((x) => coincide(x, f, ctx)).map((x) => x.id);

  it("Etiqueta «Ventas» + «Marketing» → fichas de cualquiera de las dos", () => {
    expect(quedan(con({ etiquetas: ["ventas", "marketing"] }))).toEqual(["a", "b", "c"]);
  });
  it("Etiqueta «Ventas» + buscar «hotel» → solo las que cumplen ambas", () => {
    expect(quedan(con({ etiquetas: ["ventas"], texto: "hotel" }))).toEqual(["a"]);
  });
  it("buscar «facturacion» encuentra «Facturación»", () => {
    expect(quedan(con({ texto: "facturacion" }))).toEqual(["d"]);
    expect(quedan(con({ texto: "  FACTURACIÓN " }))).toEqual(["d"]);
  });
  it("la búsqueda va por título, notas, etiqueta y nombre del remitente", () => {
    expect(quedan(con({ texto: "timbrar" }))).toEqual(["d"]);
    expect(quedan(con({ texto: "marketing" }))).toEqual(["c"]);
    expect(quedan(con({ texto: "rios" }))).toEqual(["e"]);
  });
  it("Enviado por: cada persona y «Propios»", () => {
    expect(quedan(con({ enviadoPor: ["ana"] }))).toEqual(["e"]);
    expect(quedan(con({ enviadoPor: ["-"] }))).not.toContain("e");
    expect(quedan(con({ enviadoPor: ["-", "ana"] }))).toHaveLength(fichas.length);
  });
  it("Fecha: vencidos (no en Hecho), hoy, próximos 7 días y sin fecha", () => {
    expect(quedan(con({ fechas: ["late"] }))).toEqual(["f"]);
    expect(quedan(con({ fechas: ["today"] }))).toEqual(["e"]);
    expect(quedan(con({ fechas: ["week"] }))).toEqual(["e", "h"]);
    expect(quedan(con({ fechas: ["none"] }))).toEqual(["a", "b", "c", "d"]);
    expect(quedan(con({ fechas: ["late", "today"] }))).toEqual(["e", "f"]);
  });
  it("«Mi plan de hoy» usa el plan del día (Fase 6); sin plan no deja nada", () => {
    expect(quedan(con({ fechas: ["plan"] }))).toEqual([]);
    const conPlan = { ...ctx, enPlan: (id: string) => id === "b" };
    expect(fichas.filter((x) => coincide(x, con({ fechas: ["plan"] }), conPlan)).map((x) => x.id)).toEqual(["b"]);
  });
  it("cuenta cuántas fichas quedan de cuántas hay", () => {
    expect(contarVisibles(fichas, con({ etiquetas: ["ventas"] }), ctx)).toEqual({ visibles: 2, total: 9 });
    expect(contarVisibles(fichas, SIN_FILTROS, ctx)).toEqual({ visibles: 9, total: 9 });
  });
  it("sin filtros pasa todo; la búsqueda con solo espacios no filtra", () => {
    expect(hayFiltros(SIN_FILTROS)).toBe(false);
    expect(hayFiltros(con({ texto: "   " }))).toBe(false);
    expect(hayFiltros(con({ fechas: ["late"] }))).toBe(true);
    expect(valoresElegidos(con({ etiquetas: ["ventas", "marketing"], fechas: ["late"] }))).toBe(3);
    expect(quedan(SIN_FILTROS)).toHaveLength(fichas.length);
  });
  it("una ficha nueva hereda los filtros únicos y no desaparece al crearse", () => {
    const filtros = con({ etiquetas: ["ventas"], fechas: ["today"] });
    const v = valoresPorFiltro(filtros, MARTES.hoy);
    const r = crear([], { id: "n", col: "todo", title: "Nueva", ...v }, MARTES)!;
    expect(coincide(r.despues[0], filtros, ctx)).toBe(true);
  });
});

describe("Paquete 1 · 9. Avance desde la tarjeta", () => {
  it("la barra da saltos de 5 y no se sale de 0 a 100", () => {
    expect(avanceEnBarra(100, 100, 200)).toBe(0);
    expect(avanceEnBarra(174, 100, 200)).toBe(35);
    expect(avanceEnBarra(176, 100, 200)).toBe(40);
    expect(avanceEnBarra(300, 100, 200)).toBe(100);
    expect(avanceEnBarra(20, 100, 200)).toBe(0);
    expect(avanceEnBarra(900, 100, 200)).toBe(100);
    expect(avanceEnBarra(150, 100, 0)).toBe(0);
  });
  it("la primera vez que cambia en el día guarda dónde estaba: 40% → 80% deja la partida en 40", () => {
    const f = ficha("h1", "doing", 0, { progress: 40, progressOn: LUNES.hoy, progressFrom: 10, progressFromOn: LUNES.hoy });
    const c = cambiarAvance(f, 80, MARTES)!;
    expect(c.ficha).toMatchObject({ progress: 80, progressFrom: 40, progressFromOn: MARTES.hoy });
    expect(partidaDeHoy(c.ficha, MARTES.hoy)).toBe(40);
    expect(textosDeAvance(80, 40)).toEqual({ nombre: "Avance 80%, hoy empezaste en 40%", pista: "Hoy: de 40% a 80%" });
  });
  it("los siguientes cambios del mismo día no mueven la partida", () => {
    const f = ficha("h1", "doing", 0, { progress: 40, progressOn: LUNES.hoy });
    const uno = cambiarAvance(f, 60, MARTES)!.ficha;
    const dos = cambiarAvance(uno, 80, MARTES)!.ficha;
    expect(dos).toMatchObject({ progress: 80, progressFrom: 40, progressFromOn: MARTES.hoy });
  });
  it("sin marca: si empezó en 0, si la partida es de otro día o si quedó en lo mismo o por debajo", () => {
    const base = { progress: 80, progressFrom: 40, progressFromOn: MARTES.hoy };
    expect(partidaDeHoy(base, MARTES.hoy)).toBe(40);
    expect(partidaDeHoy({ ...base, progressFrom: 0 }, MARTES.hoy)).toBeNull();
    expect(partidaDeHoy({ ...base, progressFromOn: LUNES.hoy }, MARTES.hoy)).toBeNull();
    expect(partidaDeHoy({ ...base, progress: 40 }, MARTES.hoy)).toBeNull();
    expect(partidaDeHoy({ ...base, progress: 20 }, MARTES.hoy)).toBeNull();
    expect(partidaDeHoy({ ...base, progress: null }, MARTES.hoy)).toBeNull();
    expect(textosDeAvance(80, null)).toEqual({ nombre: "Avance 80%", pista: undefined });
  });
  it("una ficha que empieza a tener avance hoy parte de 0: sin marca", () => {
    const c = cambiarAvance(ficha("h1", "doing", 0), 30, MARTES)!;
    expect(c.ficha).toMatchObject({ progressFrom: 0, progressFromOn: MARTES.hoy });
    expect(partidaDeHoy(c.ficha, MARTES.hoy)).toBeNull();
  });
  it("deshacer el 100% la regresa con el porcentaje que tenía: bajar a 40 no cuenta como avance nuevo", () => {
    const f = ficha("h1", "doing", 0, { progress: 40, progressOn: LUNES.hoy });
    const cien = cambiarAvance(f, 100, MARTES)!;
    expect(cien.aHecho).toBe(true);
    const regreso = cambiarAvance(cien.ficha, 40, MARTES)!;
    expect(regreso.ficha.progress).toBe(40);
    expect(regreso.subio).toBe(false);
    expect(partidaDeHoy(regreso.ficha, MARTES.hoy)).toBeNull();
  });
});

describe("02 · 40. Ya lo estoy haciendo", () => {
  const f = ficha("a", "doing", 0);

  it("se prende y se apaga en Hoy; repetirlo no cambia nada", () => {
    const si = ponerHaciendo(f, true, LUNES)!;
    expect(si.doingAt).toBe(LUNES.ahora);
    expect(seHace(si)).toBe(true);
    expect(ponerHaciendo(si, true, MARTES)).toBeNull();
    expect(seHace(ponerHaciendo(si, false, LUNES)!)).toBe(false);
  });

  it("fuera de Hoy no aplica", () => {
    expect(ponerHaciendo(ficha("b", "todo", 0), true, LUNES)).toBeNull();
  });

  it("reacomodarla la conserva; al cambiar de columna o terminarla se apaga", () => {
    const si = ponerHaciendo(f, true, LUNES)!;
    expect(seHace(colocar(si, "doing", 4, LUNES))).toBe(true);
    expect(seHace(colocar(colocar(si, "todo", 0, LUNES), "doing", 0, MARTES))).toBe(false);
    expect(colocar(si, "done", 0, LUNES).doingAt).toBeNull();
  });

  it("deshacer un «hecho» la deja como estaba", () => {
    const si = ponerHaciendo(f, true, LUNES)!;
    const r = alternarHecho([si], "a", LUNES)!.resultado;
    expect(seHace(deshacer(r.fichas, r)[0])).toBe(true);
  });
});
