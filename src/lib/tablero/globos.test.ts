// El color de los globos, «gracias» y Hoy en ceros (docs/02, sección 49).
import { describe, expect, it } from "vitest";
import { COLORES_GLOBO, conColor, contraste, daGracias, escribirGlobos, GLOBO_INICIAL, lanzaFuegos, leerGlobos, pintaDe, vestirGlobos } from "./globos";
import { hoyEnCeros } from "./nuevo";
import type { Ficha } from "./tipos";

describe("49 · Globos", () => {
  it("se guarda y se lee igual; lo de siempre es vacío y lo que no se entiende también", () => {
    const g = { yo: { color: "azul", fuerza: 85 }, el: { color: "gris", fuerza: 50 } } as const;
    expect(escribirGlobos(g)).toBe("azul-85 gris-50");
    expect(leerGlobos("azul-85 gris-50")).toEqual(g);
    expect(escribirGlobos(leerGlobos(""))).toBe("");
    expect(escribirGlobos(leerGlobos("morado-300 url(x)"))).toBe("");
  });

  it("del gris se pasa a un color que se nota; entre colores la intensidad se queda; al gris se vuelve como estaba", () => {
    const azul = conColor(GLOBO_INICIAL, "azul");
    expect(azul).toEqual({ color: "azul", fuerza: 100 });
    expect(conColor({ ...azul, fuerza: 30 }, "rosa")).toEqual({ color: "rosa", fuerza: 30 });
    expect(conColor(azul, "gris")).toEqual(GLOBO_INICIAL);
  });

  it("la letra siempre se lee, con cualquier color, intensidad y tema", () => {
    for (const tema of ["claro", "oscuro"] as const)
      for (const lado of ["yo", "el"] as const)
        for (const { id } of COLORES_GLOBO)
          for (let fuerza = 0; fuerza <= 100; fuerza += 5) {
            const p = pintaDe({ color: id, fuerza }, lado, tema);
            const letra = p.letra === "#ffffff" ? [255, 255, 255] : [0, 0, 0];
            expect(contraste(p.rgb, letra), `${tema} ${lado} ${id} ${fuerza}`).toBeGreaterThanOrEqual(4.5);
          }
  });

  it("sin cambios no pinta nada; solo pinta el lado que cambié", () => {
    expect(vestirGlobos("", "claro")).toEqual({ clase: "", estilo: undefined });
    const { clase, estilo } = vestirGlobos("azul-85 gris-50", "claro");
    expect(clase).toBe(" pinta-yo");
    expect(Object.keys(estilo!)).toEqual(["--g-yo", "--gl-yo"]);
  });
});

it("«gracias» cuenta en cualquier parte, no dentro de otra palabra", () => {
  for (const t of ["Gracias", "muchas gracias!", "¡GRACIAS, me salvaste!", "ok,gracias"]) expect(daGracias(t), t).toBe(true);
  for (const t of ["agracias", "graciasito", "grac", "qué gracia"]) expect(daGracias(t), t).toBe(false);
});

it("Hoy en ceros: Hoy vacío y al menos una cerrada hoy", () => {
  const f = (col: Ficha["col"], doneOn: string | null = null) => ({ col, doneOn }) as Ficha;
  const HOY = "2026-12-29";
  expect(hoyEnCeros([f("todo"), f("done", HOY)], HOY)).toBe(true);
  expect(hoyEnCeros([f("doing"), f("done", HOY)], HOY)).toBe(false);
  expect(hoyEnCeros([f("todo"), f("done", "2026-12-28")], HOY)).toBe(false);
  expect(hoyEnCeros([], HOY)).toBe(false);
});

it("58 · solo 🎆 lanza fuegos, vaya solo o con texto", () => {
  for (const t of ["🎆", "Feliz año 🎆🎆", "🎆 a todos"]) expect(lanzaFuegos(t), t).toBe(true);
  for (const t of ["🎉", "fuegos", ""]) expect(lanzaFuegos(t), t).toBe(false);
});
