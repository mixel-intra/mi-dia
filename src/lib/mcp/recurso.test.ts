import { describe, expect, it } from "vitest";
import { metadatosDelRecurso, respuestaNoAutorizado, servidorDeAutorizacion, tokenDe } from "./recurso";

const ORIGEN = "https://midia.intralabs.ai";
const SUPABASE = "https://yymokhlqjwbtrgvyespz.supabase.co";

describe("Cómo se presenta el conector ante Claude", () => {
  it("los permisos los da el servidor OAuth de Supabase del proyecto", () => {
    expect(servidorDeAutorizacion(SUPABASE)).toBe(`${SUPABASE}/auth/v1`);
    expect(servidorDeAutorizacion(`${SUPABASE}/`)).toBe(`${SUPABASE}/auth/v1`);
    expect(metadatosDelRecurso(ORIGEN, SUPABASE)).toMatchObject({
      resource: `${ORIGEN}/api/mcp`,
      authorization_servers: [`${SUPABASE}/auth/v1`],
      bearer_methods_supported: ["header"],
    });
  });

  it("sin token responde 401 y dice dónde pedir permiso", async () => {
    const r = respuestaNoAutorizado(ORIGEN, "falta");
    expect(r.status).toBe(401);
    expect(r.headers.get("WWW-Authenticate")).toBe(
      `Bearer resource_metadata="${ORIGEN}/.well-known/oauth-protected-resource/api/mcp"`,
    );
    expect((await r.json()).error.code).toBe(-32001);
  });

  it("con un token que no sirve, lo dice (invalid_token)", () => {
    const r = respuestaNoAutorizado(ORIGEN, "invalido");
    expect(r.headers.get("WWW-Authenticate")).toContain('error="invalid_token"');
  });

  it("lee el token del encabezado Authorization", () => {
    expect(tokenDe("Bearer eyJhbGciOi.abc-_.xyz")).toBe("eyJhbGciOi.abc-_.xyz");
    expect(tokenDe("bearer   abc")).toBe("abc");
    expect(tokenDe("Basic abc")).toBeNull();
    expect(tokenDe("Bearer")).toBeNull();
    expect(tokenDe(null)).toBeNull();
  });
});
