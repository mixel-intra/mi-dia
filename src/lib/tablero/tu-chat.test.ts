import { describe, expect, it } from "vitest";
import { MOVIMIENTO_VACIO, type Movimiento } from "./chats";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";
import { enColumnas, enNotas, hallarTemas, limpiarNota, limpiarTema, listaDe, pendienteDeNotas, temaEnComun, temasPorUso, type Tema, palomeadosTras, pendientesDeChat } from "./tu-chat";

// docs/02, sección 53.
let n = 0;
const nota = (texto: string, extra: Partial<Movimiento> = {}): Movimiento => ({ ...MOVIMIENTO_VACIO, id: `n${++n}`, tipo: "mensaje", otro: "yo", autor: "yo", at: "2026-12-30T16:00:00Z", texto, ...extra });
const foto = (extra: Partial<Movimiento> = {}) => nota("Foto", { archivo: { id: "a", nombre: "luz.jpg", mime: "image/jpeg", bytes: 1, ancho: 1, alto: 1, url: "", chica: null }, ...extra });
const T: Tema[] = [{ id: "casa", nombre: "Casa" }, { id: "ideas", nombre: "Ideas" }, { id: "jardin", nombre: "Jardín" }];

describe("52 · Tu chat", () => {
  it("varios renglones son una lista, sin guiones ni vacíos; uno solo queda como está", () => {
    expect(limpiarNota("- Focos  cálidos\n\n• Cinta\n  Pilas ")).toBe("Focos cálidos\nCinta\nPilas");
    expect(limpiarNota("  - 5 grados ")).toBe("- 5 grados");
    expect(listaDe(nota("a\nb"))).toEqual(["a", "b"]);
    expect(listaDe(nota("a"))).toBeNull();
    expect(listaDe(foto())).toBeNull();
  });

  it("busca sin acentos; si ninguno se llama igual, ofrece crearlo", () => {
    expect(hallarTemas(T, "jardin")).toEqual({ lista: [T[2]], nuevo: "" });
    expect(hallarTemas(T, " Ca ")).toEqual({ lista: [T[0]], nuevo: "Ca" });
    expect(hallarTemas(T, "Hotel")).toEqual({ lista: [], nuevo: "Hotel" });
    expect(hallarTemas(T, "")).toEqual({ lista: T, nuevo: "" });
    expect(hallarTemas([{ id: "1", nombre: "La casa" }, T[0]], "ca").lista.map((t) => t.nombre)).toEqual(["Casa", "La casa"]);
    expect(limpiarTema("Remodelación de la cocina nueva")).toHaveLength(24);
  });

  it("los temas que usé al último van arriba", () => {
    const l = [nota("a", { tema: "casa" }), nota("b", { tema: "jardin", at: "2026-12-30T17:00:00Z" })];
    expect(temasPorUso(T, l).map((t) => t.id)).toEqual(["jardin", "casa", "ideas"]);
    expect(temaEnComun([l[0], nota("c", { tema: "casa" })])).toBe("casa");
    expect(temaEnComun(l)).toBeNull();
  });

  it("junta lo de menos de dos minutos y marca solo el último de cada pendiente", () => {
    const l = [
      nota("ayer", { at: "2026-12-29T16:00:00Z" }),
      nota("a", { at: "2026-12-30T16:00:00Z", pendiente: "p" }),
      nota("b", { at: "2026-12-30T16:01:00Z", pendiente: "p" }),
      nota("c", { at: "2026-12-30T16:04:00Z" }),
    ];
    const r = enNotas(l, "America/Merida", "2026-12-30");
    expect(r.map((x) => x.dia)).toEqual(["Ayer", "Hoy", null, null]);
    expect(r.map((x) => x.aparte)).toEqual([false, false, false, true]);
    expect(r.map((x) => x.marca)).toEqual([false, false, true, false]);
    // La hora, al cerrar cada grupo.
    expect(r.map((x) => x.hora)).toEqual(["10:00", null, "10:01", "10:04"]);
  });

  it("en el mural, lo último va arriba y cada pieza cae en la columna más corta", () => {
    const l = enNotas([nota("a"), nota("b"), nota("largo ".repeat(40)), nota("d")], "America/Merida", "2026-12-30").reverse();
    expect(enColumnas(l, 2).map((c) => c.map((x) => x.m.texto[0]))).toEqual([["d", "b", "a"], ["l"]]);
  });

  it("lo que se marca junto es un pendiente: el primer texto es el nombre", () => {
    expect(pendienteDeNotas([foto(), nota("Vista para la portada"), nota("Preguntar precio")])).toEqual({ title: "Vista para la portada", notes: "Preguntar precio" });
    expect(pendienteDeNotas([nota("Focos\nCinta"), nota("Ir a la tienda")])).toEqual({ title: "Ir a la tienda", notes: "- Focos\n- Cinta" });
    expect(pendienteDeNotas([nota("Focos\nCinta")])).toEqual({ title: "Focos, Cinta", notes: "- Focos\n- Cinta" });
    expect(pendienteDeNotas([foto()])).toEqual({ title: "Foto", notes: "" });
  });

  it("un texto largo se corta en una palabra y va completo en las notas; una liga sola se llama como su página", () => {
    const largo = "palabra ".repeat(40).trim();
    const p = pendienteDeNotas([nota(largo)]);
    expect(p.title.length).toBeLessThanOrEqual(121);
    expect(p.title).toMatch(/palabra…$/);
    expect(p.notes).toBe(largo);
    const url = "https://ejemplo.com/casa";
    expect(pendienteDeNotas([nota(url, { liga: { url, titulo: "Casa en Mérida", descripcion: "", imagen: null } })])).toEqual({ title: "Casa en Mérida", notes: url });
  });

  it("en memoria se comporta como la base", async () => {
    const r = repositorioDelegarEnMemoria("yo", "America/Merida", [], {}, [], [], {}, T);
    const { id } = await r.escribirle("yo", { texto: "- Focos\n- Cinta", tema: "casa" });
    expect((await r.chat())[0]).toMatchObject({ id, otro: "yo", texto: "Focos\nCinta", tema: "casa" });
    await r.eliminarTema("casa");
    expect((await r.chat())[0].tema).toBeNull();
    await expect(r.ponerTema([id, "no"], "ideas")).rejects.toThrow("No existe ese mensaje");
    await r.eliminarNotas([id]);
    expect(await r.chat()).toEqual([]);
  });
});

describe("editar una lista mía", () => {
  it("sigue palomeado lo que no cambió de texto, aunque cambie de lugar", () => {
    expect(palomeadosTras("Pan\nLeche\nCafé", "Azúcar\nPan\nCafé molido", [0, 2])).toEqual([1]);
    expect(palomeadosTras("Pan\nPan", "Pan\nPan", [0])).toEqual([0]);
    expect(palomeadosTras("Pan\nLeche", "Pan", [0])).toEqual([]);
  });
});

describe("pendientes de un chat", () => {
  const nombre = (id: string) => ({ yo: "Eyder", ana: "Ana", luis: "Luis" })[id] ?? id;
  const msj = (autor: string, texto: string): Movimiento => ({ ...MOVIMIENTO_VACIO, id: texto, tipo: "mensaje", otro: "ana", autor, texto, at: "2026-12-31T16:00:00Z" });
  const de = (...l: Movimiento[]) => pendientesDeChat(l, "yo", nombre);
  it("uno corto es el título; si no cabe o trae renglones, va completo en las notas", () => {
    expect(de(msj("ana", "Manda la liga"))).toEqual([{ para: "ana", title: "Manda la liga", notes: "" }]);
    expect(de(msj("yo", "Revisa esto\n\n1. Pauta"))).toEqual([{ para: "", title: "Revisa esto", notes: "Revisa esto\n\n1. Pauta" }]);
    expect(de(msj("ana", "palabra ".repeat(40).trim()))[0].title.length).toBeLessThanOrEqual(121);
  });
  it("sale una por persona, ya con su responsable y con toda la plática", () => {
    const notes = "Ana: ¿Subes la campaña?\n\nEyder: Va, hoy\n\nLuis: Yo las fotos\n\nAna: Gracias";
    expect(de(msj("ana", "¿Subes la campaña?"), msj("yo", "Va, hoy"), msj("luis", "Yo las fotos"), msj("ana", "Gracias"))).toEqual([
      { para: "ana", title: "¿Subes la campaña?", notes },
      { para: "", title: "Va, hoy", notes },
      { para: "luis", title: "Yo las fotos", notes },
    ]);
  });
  it("varios de la misma persona son una sola", () => {
    expect(de(msj("ana", "Uno"), msj("ana", "Dos"))).toHaveLength(1);
  });
});
