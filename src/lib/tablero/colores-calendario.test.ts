import { describe, expect, it } from "vitest";
import { legible } from "@/lib/calendario/juntas";
import { COLORES_CALENDARIO, coloresDe, leerElegidos } from "./colores-calendario";

const cal = (id: string, color: string) => ({ id, nombre: id, color });

describe("el color de cada calendario", () => {
  it("todos dejan leer la letra oscura encima", () => {
    for (const c of COLORES_CALENDARIO) expect(legible(c.hex), c.nombre).toBe(c.hex);
  });
  it("sin elegir, es el más parecido al de Google", () => {
    expect(coloresDe([cal("a", "#4285f4"), cal("b", "#0b8043"), cal("c", "#616161")], {})).toEqual({ a: "azul", b: "salvia", c: "grafito" });
  });
  it("dos calendarios del mismo color en Google no se confunden", () => {
    const { a, b } = coloresDe([cal("a", "#4285f4"), cal("b", "#4285f4")], {});
    expect(a).toBe("azul");
    expect(b).not.toBe("azul");
  });
  it("lo que elegí manda, y los demás se acomodan", () => {
    expect(coloresDe([cal("a", "#4285f4"), cal("b", "#0b8043")], { b: "azul" })).toMatchObject({ b: "azul" });
    expect(coloresDe([cal("a", "#4285f4"), cal("b", "#0b8043")], { b: "azul" }).a).not.toBe("azul");
  });
  it("con más calendarios que colores, se repiten", () => {
    expect(Object.keys(coloresDe(Array.from({ length: 12 }, (_, i) => cal(`c${i}`, "#4285f4")), {}))).toHaveLength(12);
  });
  it("lo guardado que no se entiende se ignora", () => {
    expect(leerElegidos("{mal")).toEqual({});
    expect(leerElegidos('["azul"]')).toEqual({});
    expect(leerElegidos('{"a":"arcoiris","b":"rosa"}')).toEqual({ b: "rosa" });
  });
});
