import { describe, expect, it } from "vitest";
import { conDictado, errorDeDictado, juntarDictado } from "./dictado";

describe("65 · Dictar", () => {
  it("junta las partes, y si una ya trae lo anterior la sustituye", () => {
    expect(juntarDictado(["hola ana", " ya quedó"])).toBe("hola ana ya quedó");
    expect(juntarDictado(["hola", "hola ana", "Hola ana ya quedó"])).toBe("Hola ana ya quedó");
    expect(juntarDictado(["", " "])).toBe("");
  });
  it("va después de lo escrito, con mayúscula solo al empezar una frase", () => {
    expect(conDictado("", "ya quedó")).toBe("Ya quedó");
    expect(conDictado("Oye", "ya quedó")).toBe("Oye ya quedó");
    expect(conDictado("Listo.", "ya quedó")).toBe("Listo. Ya quedó");
    expect(conDictado("Uno\n", "dos")).toBe("Uno\nDos");
    expect(conDictado("Oye", "")).toBe("Oye");
    expect(conDictado("abc", "def", 5)).toBe("abc d");
  });
  it("el silencio no es un error", () => {
    expect(errorDeDictado("no-speech")).toBeNull();
    expect(errorDeDictado("not-allowed")).toContain("permiso");
    expect(errorDeDictado("service-not-allowed")).toContain("teclado");
  });
});
