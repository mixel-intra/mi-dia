import { describe, expect, it } from "vitest";
import { haceCuanto, sigoAqui } from "./presencia";

describe("02 · 41. Quién está en Mi día", () => {
  it("a los 5 minutos sin moverme ya no estoy", () => {
    expect(sigoAqui(4 * 60_000 + 59_000, 0)).toBe(true);
    expect(sigoAqui(5 * 60_000, 0)).toBe(false);
  });
});

describe("02 · 47. Hace cuánto estuvo", () => {
  const zona = "America/Mexico_City";
  const dice = (at: string, ahora = "2026-12-29T18:00:00Z") => haceCuanto(at, Date.parse(ahora), zona, "2026-12-29");
  it("minutos, horas, ayer y la fecha", () => {
    expect(dice("2026-12-29T17:59:40Z")).toBe("Hace 1 min");
    expect(dice("2026-12-29T17:48:00Z")).toBe("Hace 12 min");
    expect(dice("2026-12-29T15:00:00Z")).toBe("Hace 3 h");
    expect(dice("2026-12-29T01:00:00Z")).toBe("Ayer");
    expect(dice("2026-12-26T18:00:00Z")).toBe("El 26 dic");
  });
  it("de anoche, hace poco, se dice en horas", () => {
    expect(dice("2026-12-29T05:00:00Z", "2026-12-29T07:30:00Z")).toBe("Hace 2 h");
  });
});
