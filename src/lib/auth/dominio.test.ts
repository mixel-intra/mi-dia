import { describe, expect, it } from "vitest";
import { esCorreoPermitido } from "./dominio";

describe("esCorreoPermitido", () => {
  it("acepta correos de intralabs.ai, sin importar mayúsculas ni espacios", () => {
    expect(esCorreoPermitido("eyder@intralabs.ai")).toBe(true);
    expect(esCorreoPermitido(" Mixel@IntraLabs.AI ")).toBe(true);
    expect(esCorreoPermitido("mixel+midia@intralabs.ai")).toBe(true);
  });

  it("rechaza otros dominios, incluidos los que solo se parecen", () => {
    expect(esCorreoPermitido("alguien@gmail.com")).toBe(false);
    expect(esCorreoPermitido("alguien@intralabs.ai.mx")).toBe(false);
    expect(esCorreoPermitido("alguien@mintralabs.ai")).toBe(false);
    expect(esCorreoPermitido("alguien@sub.intralabs.ai")).toBe(false);
    expect(esCorreoPermitido("intralabs.ai@gmail.com")).toBe(false);
  });

  it("rechaza vacíos y textos sin arroba", () => {
    expect(esCorreoPermitido(undefined)).toBe(false);
    expect(esCorreoPermitido(null)).toBe(false);
    expect(esCorreoPermitido("")).toBe(false);
    expect(esCorreoPermitido("intralabs.ai")).toBe(false);
    expect(esCorreoPermitido("@intralabs.ai")).toBe(false);
  });
});
