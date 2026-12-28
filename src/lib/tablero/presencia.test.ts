import { describe, expect, it } from "vitest";
import { sigoAqui } from "./presencia";

describe("02 · 41. Quién está en Mi día", () => {
  it("a los 5 minutos sin moverme ya no estoy", () => {
    expect(sigoAqui(4 * 60_000 + 59_000, 0)).toBe(true);
    expect(sigoAqui(5 * 60_000, 0)).toBe(false);
  });
});
