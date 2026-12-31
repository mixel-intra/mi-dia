import "server-only";

// El permiso de cada quien se guarda cifrado (AES-256-GCM). La llave sale del secreto del cliente de
// Google: no hay otra que cuidar, y si ese secreto cambia, cada quien vuelve a conectar su cuenta.
// Va atado a su dueño: copiado a la fila de alguien más, no abre.

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const llaveDe = (secreto: string) => Buffer.from(hkdfSync("sha256", secreto, "", "mi-dia:calendario", 32));

export function cifrar(texto: string, dueno: string, secreto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", llaveDe(secreto), iv);
  c.setAAD(Buffer.from(dueno));
  const cuerpo = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), cuerpo]).toString("base64url");
}

/** Nulo si no abre: otra llave, otro dueño o algo cambiado. */
export function descifrar(guardado: string, dueno: string, secreto: string): string | null {
  try {
    const crudo = Buffer.from(guardado, "base64url");
    const d = createDecipheriv("aes-256-gcm", llaveDe(secreto), crudo.subarray(0, 12), { authTagLength: 16 });
    d.setAAD(Buffer.from(dueno));
    d.setAuthTag(crudo.subarray(12, 28));
    return Buffer.concat([d.update(crudo.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
