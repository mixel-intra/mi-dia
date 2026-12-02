import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { alQuedarVieja, conVersion, debeRecargarPorVersion, esPaginaVieja } from "./version";

// Cada publicación cambia las acciones de servidor. Una pestaña abierta desde antes llama a
// acciones que ya no existen: Next responde «Failed to find Server Action» y nada se guarda.

describe("Página de una versión anterior", () => {
  let eventos: number;
  let dejarDeEscuchar: () => void;

  beforeEach(() => {
    eventos = 0;
    dejarDeEscuchar = alQuedarVieja(() => (eventos += 1));
  });
  afterEach(() => dejarDeEscuchar());

  it("reconoce el error de Next de una acción que ya no existe", () => {
    expect(esPaginaVieja(new UnrecognizedActionError('Server Action "40ab" was not found on the server.'))).toBe(true);
    expect(esPaginaVieja(new Error("No se pudo guardar el estatus"))).toBe(false);
    expect(esPaginaVieja(new TypeError("Failed to fetch"))).toBe(false);
    expect(esPaginaVieja(null)).toBe(false);
  });

  it("el repositorio avisa que la página quedó vieja y no esconde el error", async () => {
    const repo = conVersion({
      estatus: async (): Promise<string> => {
        throw new UnrecognizedActionError('Server Action "40ab" was not found on the server.');
      },
    });
    await expect(repo.estatus()).rejects.toBeInstanceOf(UnrecognizedActionError);
    expect(eventos).toBe(1);
  });

  it("lo demás pasa igual: resultados y otros errores, sin avisar", async () => {
    const repo = conVersion({
      cargar: async () => ["f1"],
      editar: async () => {
        throw new Error("No se pudo guardar la ficha");
      },
      nombre: "base",
    });
    await expect(repo.cargar()).resolves.toEqual(["f1"]);
    await expect(repo.editar()).rejects.toThrow("No se pudo guardar la ficha");
    expect(repo.nombre).toBe("base");
    expect(eventos).toBe(0);
  });
});

describe("Cuándo recargar sola la página por una versión nueva", () => {
  it("si el servidor ya tiene otra versión y no estás a la mitad de algo", () => {
    expect(debeRecargarPorVersion({ local: "aaa", servidor: "bbb", ocupado: false })).toBe(true);
  });
  it("nunca a la mitad de algo (una ficha abierta, algo sin guardar)", () => {
    expect(debeRecargarPorVersion({ local: "aaa", servidor: "bbb", ocupado: true })).toBe(false);
  });
  it("ni si es la misma versión, ni sin saber cuál es (en desarrollo o si falló la consulta)", () => {
    expect(debeRecargarPorVersion({ local: "aaa", servidor: "aaa", ocupado: false })).toBe(false);
    expect(debeRecargarPorVersion({ local: "local", servidor: "bbb", ocupado: false })).toBe(false);
    expect(debeRecargarPorVersion({ local: "aaa", servidor: null, ocupado: false })).toBe(false);
  });
});
