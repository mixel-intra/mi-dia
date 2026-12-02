import { describe, expect, it } from "vitest";
import { fechaCorta, fechaLarga, momento, relojDe } from "./fechas";

describe("Fechas del tablero", () => {
  it("fecha del encabezado en español de México", () => {
    expect(fechaLarga("2026-12-01")).toBe("martes, 1 de diciembre");
    expect(fechaCorta("2026-12-01")).toBe("mar 1 de dic");
  });
  it("el reloj del usuario usa su zona, no la del servidor", () => {
    expect(relojDe("America/Merida", new Date("2026-12-01T05:59:00Z"))).toEqual({
      hoy: "2026-11-30",
      ahora: "2026-12-01T05:59:00.000Z",
    });
    expect(relojDe("America/Merida", new Date("2026-12-01T06:00:00Z")).hoy).toBe("2026-12-01");
  });
  it("hora del último estatus y del historial, en la zona del usuario", () => {
    const zona = "America/Merida";
    expect(momento("2026-12-01T15:30:00.000Z", zona, "2026-12-01")).toBe("hoy 9:30 a.m.");
    expect(momento("2026-11-30T18:45:00.000Z", zona, "2026-12-01")).toBe("ayer 12:45 p.m.");
    expect(momento("2026-11-29T15:00:00.000Z", zona, "2026-12-01")).toBe("29 nov");
    // 2 dic 3:00 UTC todavía es 1 dic en Mérida.
    expect(momento("2026-12-02T03:00:00.000Z", zona, "2026-12-01")).toBe("hoy 9:00 p.m.");
  });
});
