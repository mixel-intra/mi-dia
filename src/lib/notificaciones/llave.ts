import "server-only";

// La llave con que se firman las notificaciones. Es un secreto (LLAVE_NOTIFICACIONES, en GitHub y
// en .env.local); la mitad pública sale de ella y es la que usa el navegador. Sin llave no hay
// notificaciones: el interruptor no sale y nada falla.

import { createECDH } from "node:crypto";

export function llaves(privada = process.env.LLAVE_NOTIFICACIONES): { publica: string; privada: string } | null {
  if (!privada) return null;
  const crudo = Buffer.from(privada.trim(), "base64url");
  if (crudo.length !== 32) return null;
  try {
    const curva = createECDH("prime256v1");
    curva.setPrivateKey(crudo);
    return { publica: curva.getPublicKey().toString("base64url"), privada: crudo.toString("base64url") };
  } catch {
    return null;
  }
}
