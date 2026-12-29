import { createECDH, randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { llaves } from "./llave";

describe("La llave de las notificaciones", () => {
  it("de la privada sale la pública", () => {
    const e = createECDH("prime256v1");
    e.generateKeys();
    expect(llaves(e.getPrivateKey("base64url" as "base64"))).toEqual({ publica: e.getPublicKey().toString("base64url"), privada: e.getPrivateKey().toString("base64url") });
    expect(llaves(randomBytes(32).toString("base64url"))?.publica).toHaveLength(87);
  });
  it("sin llave, o con una mala, no hay notificaciones y nada falla", () => {
    for (const v of ["", "corta", "A".repeat(43)]) expect(llaves(v)).toBeNull();
  });
});
