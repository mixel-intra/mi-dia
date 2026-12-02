import { describe, expect, it } from "vitest";
import { acotarPunto, cuadranteDe, desdePrioridad, puntaje } from "./cuadrante";

describe("Prioridad en cuadrante (propuesta, Fase 10)", () => {
  it("los cuatro cuadrantes; el centro cuenta como mucho impacto y largo", () => {
    expect(cuadranteDe({ impacto: 90, esfuerzo: 10 })).toBe("primero");
    expect(cuadranteDe({ impacto: 90, esfuerzo: 80 })).toBe("planear");
    expect(cuadranteDe({ impacto: 10, esfuerzo: 10 })).toBe("rato");
    expect(cuadranteDe({ impacto: 10, esfuerzo: 80 })).toBe("soltar");
    expect(cuadranteDe({ impacto: 50, esfuerzo: 50 })).toBe("planear");
  });

  it("el punto nunca se sale: de 0 a 100, enteros", () => {
    expect(acotarPunto({ impacto: 140.4, esfuerzo: -3 })).toEqual({ impacto: 100, esfuerzo: 0 });
    expect(acotarPunto({ impacto: 49.6, esfuerzo: 12.2 })).toEqual({ impacto: 50, esfuerzo: 12 });
  });

  it("puntaje: sube con el impacto, baja con el esfuerzo, y el impacto pesa más", () => {
    expect(puntaje({ impacto: 100, esfuerzo: 0 })).toBe(100);
    expect(puntaje({ impacto: 0, esfuerzo: 100 })).toBe(0);
    expect(puntaje({ impacto: 80, esfuerzo: 80 })).toBeGreaterThan(puntaje({ impacto: 20, esfuerzo: 20 }));
    expect(puntaje({ impacto: 60, esfuerzo: 20 })).toBeGreaterThan(puntaje({ impacto: 60, esfuerzo: 70 }));
  });

  it("alta, media y baja caen en la línea del centro, de arriba a abajo; sin prioridad, sin punto", () => {
    expect(desdePrioridad("alta")!.impacto).toBeGreaterThan(desdePrioridad("media")!.impacto);
    expect(desdePrioridad("media")!.impacto).toBeGreaterThan(desdePrioridad("baja")!.impacto);
    expect(desdePrioridad(null)).toBeNull();
  });
});
