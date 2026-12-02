// Versiones de Mi día (decisión 116). Cada vez que se publica, las acciones de servidor cambian y
// una pestaña abierta desde antes llama a acciones que ya no existen: Next responde «Failed to find
// Server Action» y no se guarda nada. En el plan gratis de Vercel no hay protección contra esto
// (Skew Protection es de Pro), así que la página lo resuelve sola:
// - Si una llamada falla por eso, el tablero avisa que tu último cambio no se guardó y recarga.
// - Para que casi nunca pase: al volver a la pestaña (y cada 5 minutos) revisa si ya hay una versión
//   nueva y, si no estás a la mitad de algo, recarga antes de que hagas un cambio.

import { unstable_isUnrecognizedActionError } from "next/navigation";

export { VERSION_LOCAL } from "@/lib/version-app";

/** ¿La llamada falló porque esta página es de una versión anterior a la del servidor? */
export function esPaginaVieja(error: unknown): boolean {
  if (unstable_isUnrecognizedActionError(error)) return true;
  // Si Next queda duplicado en el bundle, instanceof falla: se revisa también el nombre.
  return error instanceof Error && error.name === "UnrecognizedActionError";
}

const oyentes = new Set<() => void>();

/** Escucha cuando la página queda vieja. Devuelve cómo dejar de escuchar. */
export function alQuedarVieja(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

function avisarPaginaVieja() {
  oyentes.forEach((oyente) => oyente());
}

/**
 * Envuelve un repositorio que llama al servidor: si una llamada falla porque la página quedó
 * vieja, avisa (alQuedarVieja) y deja pasar el error para que nadie lo dé por guardado.
 */
export function conVersion<T extends object>(repo: T): T {
  return new Proxy(repo, {
    get(objetivo, nombre, receptor) {
      const valor = Reflect.get(objetivo, nombre, receptor);
      if (typeof valor !== "function") return valor;
      return async (...args: unknown[]) => {
        try {
          return await valor.apply(objetivo, args);
        } catch (error) {
          if (esPaginaVieja(error)) avisarPaginaVieja();
          throw error;
        }
      };
    },
  });
}

/**
 * ¿Se recarga sola la página? Solo si el servidor ya tiene otra versión, se sabe cuál es la de esta
 * página (en desarrollo no) y no estás a la mitad de algo (una ficha abierta, algo sin guardar).
 */
export function debeRecargarPorVersion(p: { local: string; servidor: string | null; ocupado: boolean }): boolean {
  if (p.local === "local" || !p.servidor || p.ocupado) return false;
  return p.servidor !== p.local;
}

/** La versión que tiene el servidor ahora, o nulo si no se pudo saber. */
export async function versionDelServidor(): Promise<string | null> {
  try {
    const r = await fetch("/api/version", { cache: "no-store" });
    if (!r.ok) return null;
    const { version } = (await r.json()) as { version?: unknown };
    return typeof version === "string" && version ? version : null;
  } catch {
    return null;
  }
}
