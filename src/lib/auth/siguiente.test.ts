import { describe, expect, it } from "vitest";
import { rutaSiguiente } from "./siguiente";

describe("A dónde regresar después de entrar", () => {
  it("acepta la pantalla de permiso del conector, con su parámetro", () => {
    expect(rutaSiguiente("/oauth/consent?authorization_id=abc-123")).toBe("/oauth/consent?authorization_id=abc-123");
  });

  it("no acepta otros sitios ni trucos para salir de la app", () => {
    expect(rutaSiguiente("https://otro.sitio/oauth/consent")).toBeNull();
    expect(rutaSiguiente("//otro.sitio/oauth/consent")).toBeNull();
    expect(rutaSiguiente("/\\otro.sitio/oauth/consent")).toBeNull();
    expect(rutaSiguiente("/oauth/../\\otro.sitio")).toBeNull();
    expect(rutaSiguiente("javascript:alert(1)")).toBeNull();
    expect(rutaSiguiente("/oauth/consent\n")).toBeNull();
  });

  it("solo regresa a rutas del conector; lo demás va al tablero", () => {
    expect(rutaSiguiente("/")).toBeNull();
    expect(rutaSiguiente("/estado")).toBeNull();
    expect(rutaSiguiente("/oauth")).toBeNull();
    expect(rutaSiguiente("/oauth/../estado")).toBeNull();
  });

  it("sin valor, nada", () => {
    expect(rutaSiguiente(null)).toBeNull();
    expect(rutaSiguiente(undefined)).toBeNull();
    expect(rutaSiguiente("")).toBeNull();
  });
});
