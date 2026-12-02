import { describe, expect, it } from "vitest";
import { fechaCorta, fechaLarga, relojDe } from "./fechas";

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
});
