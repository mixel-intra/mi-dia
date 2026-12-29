// Sin conexión (Fase 8; docs/10, D «Sin conexión»). Un cambio que no llegó por falta de red no se
// tira: espera en la cola, en orden, y se vuelve a mandar cuando regresa la conexión. Un error de
// la base (permiso, regla) sí se reporta y el tablero se recarga, como antes (decisión 107).

/** ¿El error es de red (no llegó al servidor) y no de la base? */
export function esFallaDeRed(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return error instanceof TypeError;
}

/** Espera a que vuelva la conexión, o 15 s, lo que pase primero (a veces no llega el evento). */
export function esperarConexion(tope = 15_000): Promise<void> {
  return new Promise((listo) => {
    const fin = () => {
      clearTimeout(t);
      window.removeEventListener("online", fin);
      listo();
    };
    const t = window.setTimeout(fin, tope);
    window.addEventListener("online", fin);
  });
}

/**
 * En memoria (/prueba) no hay red: sin conexión, el repositorio falla como fallaría el servidor,
 * para probar el camino real con `context.setOffline(true)`. Con `window.tardanza` (ms) cada
 * llamada tarda eso y van en fila, como las acciones de servidor de Next.
 */
let fila: Promise<unknown> = Promise.resolve();

export function comoServidor<T extends object>(repo: T): T {
  return new Proxy(repo, {
    get(objetivo, nombre, receptor) {
      const valor = Reflect.get(objetivo, nombre, receptor);
      if (typeof valor !== "function") return valor;
      // Esto no va por la red: es la pantalla, o la prueba haciendo de la otra persona.
      if (nombre === "conFichas" || nombre === "llegaDe") return valor.bind(objetivo);
      return (...args: unknown[]) => {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          return Promise.reject(new TypeError("Failed to fetch"));
        }
        const tarda = typeof window === "undefined" ? 0 : ((window as { tardanza?: number }).tardanza ?? 0);
        if (!tarda) return valor.apply(objetivo, args);
        const r = fila.then(() => new Promise((listo) => setTimeout(listo, tarda))).then(() => valor.apply(objetivo, args));
        fila = r.catch(() => undefined);
        return r;
      };
    },
  });
}
