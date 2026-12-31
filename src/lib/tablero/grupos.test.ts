import { describe, expect, it } from "vitest";
import { ocupadoAhora, ratosOcupados, type Bloque, type Evento } from "./calendario";
import { MOVIMIENTO_VACIO, partesDelChat, type Movimiento } from "./chats";
import { arrobas, dichoHasta, dichoOcupado, enCalma, enLista, hastaCuando, lineaDeGrupo, meEtiqueta, nombreDelGrupo, partirArrobas, renglones, SIN_LADO, textoDeHecho } from "./grupos";
import { alAzar, ALTO, ANCHO, BARBA, conParte, cuadros, DETALLE, escribirMonito, GORRO, leerMonito, LENTES, PARTES, SALE } from "./monito";
import type { Persona } from "./tipos";

const NOMBRES: Record<string, string> = { yo: "Eyder", ana: "Ana Ríos", luis: "Luis Peña", ana2: "Ana Soto" };
const nombre = (id: string) => NOMBRES[id] ?? "";
const m = (d: Partial<Movimiento>): Movimiento => ({ ...MOVIMIENTO_VACIO, id: "m", tipo: "mensaje", otro: "g", autor: "ana", texto: "", at: "2026-12-31T15:00:00Z", ...d });
const g = { id: "g", nombre: "Hotel", miembros: ["ana", "luis", "yo"] };

describe("grupos (sección 57)", () => {
  it("sin nombre, se llama como su gente", () => {
    expect(nombreDelGrupo("  Hotel   Casona ", [])).toBe("Hotel Casona");
    expect(nombreDelGrupo(" ", ["Ana Ríos", "Luis Peña", "Sofía M"])).toBe("Ana, Luis y Sofía");
    expect(enLista(["Luis", "Inés"])).toBe("Luis e Inés");
  });
  it("dice lo que pasó y quién escribió", () => {
    expect(textoDeHecho(m({ hecho: { que: "creo" }, autor: "yo" }), "yo", nombre)).toBe("Creaste el grupo");
    expect(textoDeHecho(m({ hecho: { que: "agrego", a: ["yo"] } }), "yo", nombre)).toBe("Ana te agregó");
    expect(textoDeHecho(m({ hecho: { que: "agrego", a: ["luis", "yo"] } }), "yo", nombre)).toBe("Ana agregó a Luis y ti");
    expect(lineaDeGrupo(m({ texto: "Va" }), "yo", nombre)).toBe("Ana: Va");
    expect(lineaDeGrupo(m({ texto: "Va", autor: "yo" }), "yo", nombre)).toBe("Tú: Va");
  });
  it("lo de dos personas seguidas no se junta", () => {
    const partes = partesDelChat([m({ id: "1", texto: "a" }), m({ id: "2", texto: "b", autor: "luis" })], { yo: "yo", zona: "UTC", hoy: "2026-12-31", porRevisar: new Set() });
    expect(partes.filter((p) => p.tipo === "mensajes")).toHaveLength(2);
  });
  it("lo fijo va arriba, en el orden en que se fijó; lo demás, por lo más reciente", () => {
    const p = ["ana", "luis"].map((id) => ({ id, name: nombre(id) }) as Persona);
    const chat = [m({ id: "1", otro: "ana", at: "2026-12-30T10:00:00Z" }), m({ id: "2", otro: "g" })];
    expect(renglones(p, [g], chat, []).map((r) => r.id)).toEqual(["g", "ana", "luis"]);
    expect(renglones(p, [g], chat, ["luis", "ana"]).map((r) => r.id)).toEqual(["luis", "ana", "g"]);
  });
});

describe("etiquetar con «@»", () => {
  it("con dos del mismo nombre, se etiqueta con el completo", () => {
    expect(arrobas(["ana", "luis"], nombre).map((x) => x.dice)).toEqual(["@Ana", "@Luis"]);
    expect(arrobas(["ana", "ana2"], nombre).map((x) => x.dice)).toEqual(["@Ana Ríos", "@Ana Soto"]);
  });
  it("solo cuenta el nombre completo y separado", () => {
    const de = arrobas(["ana", "luis"], nombre);
    expect(partirArrobas("Oye @Ana, ¿va?", de)).toEqual([{ texto: "Oye " }, { texto: "@Ana", id: "ana" }, { texto: ", ¿va?" }]);
    expect(partirArrobas("@Anaís y correo@Ana.mx", de).some((x) => x.id)).toBe(false);
  });
  it("me etiqueta otra persona, no yo", () => {
    expect(meEtiqueta(m({ texto: "@Eyder ¿los tienes?" }), g, "yo", nombre)).toBe(true);
    expect(meEtiqueta(m({ texto: "@Eyder", autor: "yo" }), g, "yo", nombre)).toBe(false);
    expect(meEtiqueta(m({ texto: "@Luis" }), g, "yo", nombre)).toBe(false);
  });
});

describe("no molestar", () => {
  const ahora = new Date("2026-12-31T18:10:00Z");
  it("una hora, tres horas o mañana a las 8 de mi zona", () => {
    expect(hastaCuando("1h", ahora, "America/Mexico_City")).toBe("2026-12-31T19:10:00.000Z");
    expect(hastaCuando("manana", ahora, "America/Mexico_City")).toBe("2027-01-01T14:00:00.000Z");
    expect(hastaCuando("manana", ahora, "Asia/Tokyo")).toBe("2027-01-01T23:00:00.000Z");
    expect(hastaCuando("manana", ahora, "America/Los_Angeles")).toBe("2027-01-01T16:00:00.000Z");
  });
  it("se acaba solo y dice hasta cuándo", () => {
    const l = { ...SIN_LADO, calmaHasta: "2026-12-31T19:10:00Z" };
    expect(enCalma(l, ahora.getTime())).toBe(true);
    expect(enCalma(l, Date.parse("2026-12-31T19:10:00Z"))).toBe(false);
    expect(dichoHasta("2026-12-31T19:10:00Z", "America/Mexico_City", "2026-12-31")).toBe("Hasta las 13:10");
    expect(dichoHasta("2027-01-01T14:00:00Z", "America/Mexico_City", "2026-12-31")).toBe("Hasta mañana");
  });
});

describe("en junta", () => {
  const e = (d: Partial<Evento>) => ({ id: "e", dia: "2026-12-31", de: 600, a: 660, titulo: "X", libre: false, todo: false, ...d }) as Evento;
  const b = (de: number, a: number) => ({ id: "b", dia: "2026-12-31", de, a, fichaId: "f" }) as Bloque;
  it("la junta de ahora; ni la de otro rato, ni la de todo el día, ni lo disponible", () => {
    expect(ocupadoAhora(ratosOcupados([e({})], [], "2026-12-31"), 630)).toEqual({ que: "junta", hasta: 660 });
    expect(ocupadoAhora(ratosOcupados([e({})], [], "2026-12-31"), 660)).toBeNull();
    expect(ocupadoAhora(ratosOcupados([e({ todo: true }), e({ libre: true })], [], "2026-12-31"), 630)).toBeNull();
  });
  it("lo que aparté también, y manda lo que termina después", () => {
    expect(ocupadoAhora(ratosOcupados([], [b(600, 690)], "2026-12-31"), 630)).toEqual({ que: "solo", hasta: 690 });
    expect(ocupadoAhora(ratosOcupados([e({}), e({ a: 700 })], [], "2026-12-31"), 630)?.hasta).toBe(700);
  });
  it("si se enciman, la junta manda sobre lo que aparté; a lo que dije que no, no cuenta", () => {
    expect(ocupadoAhora(ratosOcupados([e({})], [b(600, 720)], "2026-12-31"), 630)).toEqual({ que: "junta", hasta: 660 });
    expect(ratosOcupados([e({ detalle: { invitados: [{ nombre: "yo", va: "no", yo: true }] } })], [], "2026-12-31")).toEqual([]);
  });
  it("de lo que ve el equipo no sale el título, solo las horas", () => {
    expect(ratosOcupados([e({ titulo: "Secreto" })], [], "2026-12-31")).toEqual([{ que: "junta", de: 600, a: 660 }]);
  });
  it("se dice sin el nombre de la junta", () => {
    expect(dichoOcupado({ que: "junta", hasta: "2026-12-31T17:30:00Z" }, "America/Mexico_City")).toBe("En junta hasta las 11:30");
    expect(dichoOcupado({ que: "solo", hasta: "2026-12-31T07:30:00Z" }, "America/Mexico_City")).toBe("Ocupado hasta la 1:30");
    expect(dichoOcupado({ que: "calma", hasta: "2026-12-31T17:30:00Z" }, "America/Mexico_City")).toBe("No molestar hasta las 11:30");
  });
});

describe("60 · tu monito", () => {
  const liso = leerMonito("0-0-0-0-0-0", "x");

  it("sale del id si nadie lo ha cambiado, con el cuerpo de siempre y sin accesorios", () => {
    expect(leerMonito(null, "ana")).toEqual(leerMonito("", "ana"));
    expect(leerMonito(null, "ana")).toHaveLength(PARTES.length);
    expect(leerMonito(null, "ana").slice(5).every((x) => x === 0)).toBe(true);
    // Algo que ya no existe no lo rompe.
    expect(leerMonito("0-9-0-0-0-0", "ana")).toEqual(leerMonito(null, "ana"));
    expect(leerMonito("1-2-3-4", "ana")).toEqual(leerMonito(null, "ana"));
    const mio = conParte(conParte(liso, GORRO, 6), LENTES, 2);
    expect(leerMonito(escribirMonito(mio), "ana")).toEqual(mio);
  });

  it("el que alguien ya había armado, de seis números, se ve igual", () => {
    const antes = (extra: number) => leerMonito(`1-2-3-4-5-${extra}`, "ana");
    expect(antes(0)).toEqual([1, 2, 3, 4, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const es = (extra: number, parte: number) => PARTES[parte].opciones[antes(extra)[parte]];
    expect([es(1, LENTES), es(2, LENTES), es(3, GORRO), es(4, GORRO), es(5, DETALLE), es(6, BARBA), es(7, GORRO)]).toEqual(["Lentes", "Lentes de sol", "Gorra", "Audífonos", "Aretes", "Barba", "Moño"]);
  });

  it("cada opción se ve distinta de las demás de su parte, y ninguna se sale de su lugar", () => {
    PARTES.forEach(({ nombre, opciones }, parte) => {
      const vistas = opciones.map((_, v) => cuadros(conParte(liso, parte, v)));
      expect(new Set(vistas.map((l) => JSON.stringify(l))).size, nombre).toBe(opciones.length);
    });
  });

  it("todo combina: ninguna mezcla se sale, se encima ni se queda sin color", () => {
    let r = 7;
    const azar = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) {
      const m = PARTES.map((p) => Math.floor(azar() * p.opciones.length));
      for (const pose of ["pie", "duerme", "mesa"] as const) {
        const l = cuadros(m, pose);
        if (!l.every((q) => q.c && q.x >= -SALE && q.x < ANCHO + SALE && q.y >= 0 && q.y < ALTO)) throw new Error(`${escribirMonito(m)} ${pose}`);
        if (new Set(l.map((q) => `${q.x},${q.y}`)).size !== l.length) throw new Error(`encimado ${escribirMonito(m)}`);
      }
      expect(leerMonito(escribirMonito(alAzar(azar)), "x")).toHaveLength(PARTES.length);
    }
  });

  it("cada pose se distingue", () => {
    const m = liso;
    expect(new Set((["pie", "duerme", "mesa"] as const).map((p) => JSON.stringify(cuadros(m, p)))).size).toBe(3);
  });
});
