// Paquete 1, punto 5: Mi etiqueta. Las etiquetas son de la persona; aquí las reglas puras.
import { describe, expect, it } from "vitest";
import { buscarEtiquetaPorNombre, limpiarNombreEtiqueta, nuevaEtiqueta, PALETA_ETIQUETAS } from "./etiquetas";
import type { Etiqueta } from "./tipos";

const mias: Etiqueta[] = [
  { id: "a", name: "Ventas", color: PALETA_ETIQUETAS[0] },
  { id: "b", name: "Operación", color: PALETA_ETIQUETAS[1] },
];

describe("Paquete 1 · 5. Mi etiqueta", () => {
  it("el nombre se guarda sin espacios de más y de 24 letras a lo mucho", () => {
    expect(limpiarNombreEtiqueta("  Clientes   nuevos ")).toBe("Clientes nuevos");
    expect(limpiarNombreEtiqueta("x".repeat(40))).toHaveLength(24);
    expect(limpiarNombreEtiqueta("   ")).toBe("");
  });

  it("encuentra la mía sin importar mayúsculas ni acentos", () => {
    expect(buscarEtiquetaPorNombre(mias, "operacion")?.id).toBe("b");
    expect(buscarEtiquetaPorNombre(mias, " VENTAS ")?.id).toBe("a");
    expect(buscarEtiquetaPorNombre(mias, "Finanzas")).toBeUndefined();
    expect(buscarEtiquetaPorNombre(mias, "")).toBeUndefined();
  });

  it("una etiqueta nueva recibe el siguiente color de la paleta de 6, y la paleta vuelve a empezar", () => {
    expect(PALETA_ETIQUETAS).toHaveLength(6);
    expect(nuevaEtiqueta(mias, "Finanzas", "c")).toEqual({ etiqueta: { id: "c", name: "Finanzas", color: PALETA_ETIQUETAS[2] }, creada: true });
    const seis = PALETA_ETIQUETAS.map((color, i) => ({ id: `e${i}`, name: `Etiqueta ${i}`, color }));
    expect(nuevaEtiqueta(seis, "Séptima", "s")?.etiqueta.color).toBe(PALETA_ETIQUETAS[0]);
  });

  it("si ya tengo una con ese nombre no se crea otra; sin nombre no se crea nada", () => {
    expect(nuevaEtiqueta(mias, "ventas", "z")).toEqual({ etiqueta: mias[0], creada: false });
    expect(nuevaEtiqueta(mias, "   ", "z")).toBeNull();
  });
});
