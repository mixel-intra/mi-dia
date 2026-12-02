import { describe, expect, it } from "vitest";
import { acotarPunto, consejo, cuadranteDe, desdePrioridad, puntaje } from "./cuadrante";

describe("El cuadrante (propuesta, Fase 10; ejes de la decisión 120)", () => {
  it("los cuatro cuadrantes; el centro cuenta como alguien espera y rápido", () => {
    expect(cuadranteDe({ espera: 90, rapidez: 90 })).toBe("ya");
    expect(cuadranteDe({ espera: 90, rapidez: 20 })).toBe("bloque");
    expect(cuadranteDe({ espera: 10, rapidez: 90 })).toBe("hueco");
    expect(cuadranteDe({ espera: 10, rapidez: 20 })).toBe("fecha");
    expect(cuadranteDe({ espera: 50, rapidez: 50 })).toBe("ya");
  });

  it("el punto nunca se sale: de 0 a 100, enteros", () => {
    expect(acotarPunto({ espera: 140.4, rapidez: -3 })).toEqual({ espera: 100, rapidez: 0 });
    expect(acotarPunto({ espera: 49.6, rapidez: 12.2 })).toEqual({ espera: 50, rapidez: 12 });
  });

  it("la frase dice qué es y qué hacer", () => {
    expect(consejo({ espera: 80, rapidez: 20 })).toBe("Alguien espera y lleva tiempo: dale un bloque hoy.");
    expect(consejo({ espera: 80, rapidez: 80 })).toBe("Alguien espera y es rápido: sácalo ya.");
    expect(consejo({ espera: 10, rapidez: 80 })).toBe("Nadie espera y es rápido: para un hueco libre.");
    expect(consejo({ espera: 10, rapidez: 10 })).toBe("Nadie espera y lleva tiempo: ponle fecha o suéltalo.");
  });

  it("puntaje: sube si alguien espera y si es rápido, y que alguien espere pesa más", () => {
    expect(puntaje({ espera: 100, rapidez: 100 })).toBe(100);
    expect(puntaje({ espera: 0, rapidez: 0 })).toBe(0);
    expect(puntaje({ espera: 80, rapidez: 20 })).toBeGreaterThan(puntaje({ espera: 20, rapidez: 80 }));
    expect(puntaje({ espera: 60, rapidez: 70 })).toBeGreaterThan(puntaje({ espera: 60, rapidez: 20 }));
  });

  it("alta, media y baja caen en la línea del centro, de arriba a abajo; sin prioridad, sin punto", () => {
    expect(desdePrioridad("alta")!.espera).toBeGreaterThan(desdePrioridad("media")!.espera);
    expect(desdePrioridad("media")!.espera).toBeGreaterThan(desdePrioridad("baja")!.espera);
    expect(desdePrioridad(null)).toBeNull();
  });
});
