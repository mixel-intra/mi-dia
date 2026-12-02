import { describe, expect, it } from "vitest";
import { esRegresoDeClaude, idDeSolicitud } from "./clientes";

describe("Solo Claude puede recibir el permiso", () => {
  it("Claude en la web y Claude Code en tu computadora", () => {
    expect(esRegresoDeClaude("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(esRegresoDeClaude("https://claude.com/api/mcp/auth_callback")).toBe(true);
    expect(esRegresoDeClaude("http://localhost:61234/callback")).toBe(true);
    expect(esRegresoDeClaude("http://127.0.0.1:8080/callback")).toBe(true);
  });

  it("nada más: otros sitios, imitaciones o direcciones raras", () => {
    expect(esRegresoDeClaude("https://claude.ai.otro.sitio/callback")).toBe(false);
    expect(esRegresoDeClaude("https://mi-claude.ai/callback")).toBe(false);
    expect(esRegresoDeClaude("http://claude.ai/api/mcp/auth_callback")).toBe(false);
    expect(esRegresoDeClaude("https://localhost/callback")).toBe(false);
    expect(esRegresoDeClaude("https://claude.ai@otro.sitio/callback")).toBe(false);
    expect(esRegresoDeClaude("https://usuario@claude.ai/callback")).toBe(false);
    expect(esRegresoDeClaude("miapp://callback")).toBe(false);
    expect(esRegresoDeClaude("no es una dirección")).toBe(false);
    expect(esRegresoDeClaude(null)).toBe(false);
    expect(esRegresoDeClaude("https://claude.ai/otra/ruta")).toBe(false);
  });

  it("el id de la solicitud no puede traer rutas", () => {
    expect(idDeSolicitud("3f1c2a7e-9b1d-4c2e-8f00-1a2b3c4d5e6f")).toBe("3f1c2a7e-9b1d-4c2e-8f00-1a2b3c4d5e6f");
    expect(idDeSolicitud("../../reauthenticate")).toBeNull();
    expect(idDeSolicitud("abc/def")).toBeNull();
    expect(idDeSolicitud("")).toBeNull();
    expect(idDeSolicitud(undefined)).toBeNull();
  });
});
