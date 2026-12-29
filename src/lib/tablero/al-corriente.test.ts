import { describe, expect, it } from "vitest";
import { tocaLeer, type Situacion } from "./al-corriente";

const s = (c: Partial<Situacion> = {}): Situacion => ({ ahora: 100_000, leido: 0, visible: true, conectado: true, ...c });

describe("Ponerse al corriente (docs/02, sección 44)", () => {
  it("al volver a la ventana lee, salvo que acabe de leer", () => {
    expect(tocaLeer("volvio", s())).toBe(true);
    expect(tocaLeer("volvio", s({ leido: 90_000 }))).toBe(false);
    expect(tocaLeer("volvio", s({ leido: 90_000, conectado: false }))).toBe(true);
    expect(tocaLeer("volvio", s({ visible: false }))).toBe(false);
  });
  it("el tiempo real se reconectó: lee siempre, aunque no la esté viendo", () => {
    expect(tocaLeer("revivio", s({ leido: 99_999, visible: false }))).toBe(true);
  });
  it("con el tiempo real caído pregunta cada 20 segundos, y solo si la estoy viendo", () => {
    expect(tocaLeer("reloj", s({ conectado: false }))).toBe(true);
    expect(tocaLeer("reloj", s({ conectado: false, leido: 85_000 }))).toBe(false);
    expect(tocaLeer("reloj", s({ conectado: false, visible: false }))).toBe(false);
    expect(tocaLeer("reloj", s())).toBe(false);
  });
});
