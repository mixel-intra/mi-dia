import { describe, expect, it } from "vitest";
import { esRegresoDeClaude } from "./clientes";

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
  });
});
