import { describe, expect, it } from "vitest";
import { esRutaPublica } from "./proxy";

describe("Rutas sin sesión", () => {
  it("/prueba (tablero con datos de ejemplo) solo pasa sin sesión en desarrollo", () => {
    expect(esRutaPublica("/prueba", "development")).toBe(true);
    expect(esRutaPublica("/prueba", "production")).toBe(false);
    expect(esRutaPublica("/prueba", "test")).toBe(false);
    expect(esRutaPublica("/prueba/escenas", "development")).toBe(true);
    expect(esRutaPublica("/prueba/escenas", "production")).toBe(false);
  });
  it("el conector de Claude revisa su propio token; su pantalla de permiso sí pide sesión", () => {
    expect(esRutaPublica("/api/mcp", "production")).toBe(true);
    expect(esRutaPublica("/.well-known/oauth-protected-resource/api/mcp", "production")).toBe(true);
    expect(esRutaPublica("/.well-known/oauth-protected-resource", "production")).toBe(true);
    expect(esRutaPublica("/oauth/consent", "production")).toBe(false);
    expect(esRutaPublica("/oauth/decision", "production")).toBe(false);
  });
  it("un robot escribe sin sesión: su llave va en la dirección", () => {
    expect(esRutaPublica("/api/robot/abc", "production")).toBe(true);
    expect(esRutaPublica("/api/robots", "production")).toBe(false);
  });
  it("el tablero y el estado siempre piden sesión", () => {
    expect(esRutaPublica("/", "development")).toBe(false);
    expect(esRutaPublica("/estado", "production")).toBe(false);
    expect(esRutaPublica("/login", "production")).toBe(true);
    expect(esRutaPublica("/auth/callback", "production")).toBe(true);
  });
  it("el manifest de la app se ve sin sesión: el navegador lo pide sin cookies", () => {
    expect(esRutaPublica("/manifest.webmanifest", "production")).toBe(true);
    expect(esRutaPublica("/manifest.json", "production")).toBe(false);
  });
  it("la privacidad se lee sin sesión: Google la enlaza al pedir el permiso del calendario", () => {
    expect(esRutaPublica("/privacidad", "production")).toBe(true);
  });
});
