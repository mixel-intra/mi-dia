import { describe, expect, it } from "vitest";
import { diasEntre, fechaCorta, fechaLarga, relojDe, sumarDias, vencimiento } from "./fechas";

describe("Fechas de vencimiento (docs/02, sección 0)", () => {
  const hoy = "2026-12-01";
  it("Hoy, Mañana, Ayer o la fecha corta", () => {
    expect(vencimiento("2026-12-01", hoy, false)).toEqual({ texto: "Hoy", vencido: false, esHoy: true });
    expect(vencimiento("2026-12-02", hoy, false)?.texto).toBe("Mañana");
    expect(vencimiento("2026-12-09", hoy, false)?.texto).toBe("9 dic");
    expect(vencimiento(null, hoy, false)).toBeNull();
  });
  it("vencido: «Venció ayer» o «Venció 3 dic»; lo hecho no vence", () => {
    expect(vencimiento("2026-11-30", hoy, false)).toEqual({ texto: "Venció ayer", vencido: true, esHoy: false });
    expect(vencimiento("2026-11-03", hoy, false)?.texto).toBe("Venció 3 nov");
    expect(vencimiento("2026-11-30", hoy, true)).toEqual({ texto: "Ayer", vencido: false, esHoy: false });
  });
  it("cuenta días de calendario sin importar el horario de verano", () => {
    expect(diasEntre("2026-03-07", "2026-03-09")).toBe(2);
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("fecha del encabezado en español de México", () => {
    expect(fechaLarga(hoy)).toBe("martes, 1 de diciembre");
    expect(fechaCorta(hoy)).toBe("mar 1 de dic");
  });
  it("el reloj del usuario usa su zona, no la del servidor", () => {
    expect(relojDe("America/Merida", new Date("2026-12-01T05:59:00Z")).hoy).toBe("2026-11-30");
    expect(relojDe("America/Merida", new Date("2026-12-01T06:00:00Z")).hoy).toBe("2026-12-01");
  });
});
