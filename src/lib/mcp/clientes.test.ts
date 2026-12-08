import { describe, expect, it } from "vitest";
import { appDeRegreso, esRegresoPermitido, idDeSolicitud } from "./clientes";

describe("Solo Claude y Muse pueden recibir el permiso", () => {
  it("Claude en la web y Claude Code en tu computadora", () => {
    expect(appDeRegreso("https://claude.ai/api/mcp/auth_callback")).toBe("Claude");
    expect(appDeRegreso("https://claude.com/api/mcp/auth_callback")).toBe("Claude");
    expect(appDeRegreso("http://localhost:61234/callback")).toBe("Claude");
    expect(appDeRegreso("http://127.0.0.1:8080/callback")).toBe("Claude");
  });

  it("Muse, el agente de Meta", () => {
    expect(appDeRegreso("https://agent.meta.ai/oauth/callback")).toBe("Muse");
    expect(appDeRegreso("https://agent.meta.ai/")).toBe("Muse");
    expect(esRegresoPermitido("https://agent.meta.ai/connectors/callback?x=1")).toBe(true);
  });

  it("nada más: otros sitios, imitaciones o direcciones raras", () => {
    const rechazadas = [
      "https://claude.ai.otro.sitio/callback",
      "https://mi-claude.ai/callback",
      "http://claude.ai/api/mcp/auth_callback",
      "https://localhost/callback",
      "https://claude.ai@otro.sitio/callback",
      "https://usuario@claude.ai/callback",
      "miapp://callback",
      "no es una dirección",
      "https://claude.ai/otra/ruta",
      "http://agent.meta.ai/oauth/callback",
      "https://agent.meta.ai.otro.sitio/callback",
      "https://otro.agent.meta.ai/callback",
      "https://meta.ai/callback",
      "https://agent.meta.ai@otro.sitio/callback",
      "https://usuario@agent.meta.ai/callback",
    ];
    for (const direccion of rechazadas) {
      expect(appDeRegreso(direccion), direccion).toBeNull();
      expect(esRegresoPermitido(direccion), direccion).toBe(false);
    }
    expect(esRegresoPermitido(null)).toBe(false);
    expect(esRegresoPermitido(undefined)).toBe(false);
  });

  it("el id de la solicitud no puede traer rutas", () => {
    expect(idDeSolicitud("3f1c2a7e-9b1d-4c2e-8f00-1a2b3c4d5e6f")).toBe("3f1c2a7e-9b1d-4c2e-8f00-1a2b3c4d5e6f");
    expect(idDeSolicitud("../../reauthenticate")).toBeNull();
    expect(idDeSolicitud("abc/def")).toBeNull();
    expect(idDeSolicitud("")).toBeNull();
    expect(idDeSolicitud(undefined)).toBeNull();
  });
});
