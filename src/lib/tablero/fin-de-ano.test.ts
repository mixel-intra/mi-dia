import { describe, expect, it } from "vitest";
import { anchoDe, anoQueLlega, cuadrosDe, cuadrosDeHora, debajoDelFin, enReloj, paraLasDoce, yaVi } from "./fin-de-ano";

// docs/02, sección 56.
describe("56 · Fin de año", () => {
  it("cuenta lo que falta para las doce de cada quien", () => {
    const ahora = new Date("2026-12-31T16:20:55Z");
    expect(enReloj(paraLasDoce(ahora, "America/Mexico_City"))).toBe("13:39:05");
    expect(enReloj(paraLasDoce(ahora, "America/Cancun"))).toBe("12:39:05");
    expect(paraLasDoce(new Date("2027-01-01T05:59:59Z"), "America/Mexico_City")).toBe(1);
  });
  it("el reloj mide siempre lo mismo: no brinca con cada segundo", () => {
    expect(cuadrosDeHora("11:11:11").ancho).toBe(cuadrosDeHora("08:08:08").ancho);
    expect(Math.max(...cuadrosDeHora("08:08:08").cuadros.map((c) => c.x))).toBeLessThan(cuadrosDeHora("08:08:08").ancho);
  });
  it("sale el 31 y espera hasta el 3 de enero", () => {
    expect(anoQueLlega("2026-12-30")).toBeNull();
    expect(anoQueLlega("2026-12-31")).toBe(2027);
    expect(anoQueLlega("2027-01-01")).toBe(2027);
    expect(anoQueLlega("2027-01-03")).toBe(2027);
    expect(anoQueLlega("2027-01-04")).toBeNull();
    expect(anoQueLlega("2027-10-31")).toBeNull();
  });

  it("visto se queda visto, y al año siguiente vuelve a salir", () => {
    expect(yaVi(2027, null)).toBe(false);
    expect(yaVi(2027, "2027")).toBe(true);
    expect(yaVi(2028, "2027")).toBe(false);
  });

  it("en enero ya no dice «este año»", () => {
    expect(debajoDelFin(2027, "2026-12-31")).toBe("Y todo lo que lograste este año. Gracias por todo.");
    expect(debajoDelFin(2027, "2027-01-02")).toBe("Y todo lo que lograste en 2026. Gracias por todo.");
  });

  it("las diez cifras caben en su cuadro de 5 por 7", () => {
    const todas = cuadrosDe(1234567890);
    expect(new Set(todas.map((c) => c.cifra)).size).toBe(10);
    expect(todas.every((c) => c.x - c.cifra * 6 < 5 && c.y < 7)).toBe(true);
    expect(anchoDe(2027)).toBe(23);
  });
});
