import { describe, expect, it } from "vitest";
import { buscarTodo } from "./buscador";
import { ETIQUETAS_DE_PRUEBA, PERSONAS_DE_PRUEBA, enviosDePrueba, fichasDePrueba } from "./datos-de-prueba";

const HOY = "2026-12-01";
const fichas = fichasDePrueba(HOY);
const enviados = enviosDePrueba(HOY).map((e) => e.enviado);
const ctx = {
  etiqueta: (id: string) => ETIQUETAS_DE_PRUEBA.find((t) => t.id === id)?.name ?? "",
  persona: (id: string) => PERSONAS_DE_PRUEBA.find((p) => p.id === id)?.name ?? "",
};
const buscar = (texto: string, maximo?: number) => buscarTodo(fichas, enviados, texto, ctx, maximo);

describe("El buscador grande (decisión 118)", () => {
  it("vacío o solo espacios → nada", () => {
    expect(buscar("")).toEqual([]);
    expect(buscar("   ")).toEqual([]);
  });

  it("busca en mi tablero y en lo que envié, sin acentos ni mayúsculas", () => {
    const r = buscar("PIXEL");
    expect(r.some((h) => h.tipo === "ficha")).toBe(true);
    expect(r.some((h) => h.tipo === "enviado" && h.titulo.startsWith("Enviar accesos"))).toBe(true);
    expect(buscar("campana").some((h) => h.titulo.includes("campaña"))).toBe(true);
  });

  it("un enviado dice a quién y en qué columna va; una ficha, su columna", () => {
    const enviado = buscar("accesos del pixel").find((h) => h.tipo === "enviado")!;
    expect(enviado.detalle).toBe("Enviado a Ana Ríos · Hoy");
    const ficha = buscar("licencias")[0];
    expect(ficha.tipo).toBe("ficha");
    expect(ficha.detalle.startsWith("Por hacer")).toBe(true);
  });

  it("primero lo que coincide en el título; lo hecho, después de lo abierto; con tope", () => {
    const base = fichas[0];
    const propias = [
      { ...base, id: "1", title: "Otra cosa", notes: "hablar de cobranza", col: "todo" as const },
      { ...base, id: "2", title: "Cobranza vieja", notes: "", col: "done" as const },
      { ...base, id: "3", title: "Cobranza de diciembre", notes: "", col: "doing" as const },
    ];
    expect(buscarTodo(propias, [], "cobranza", ctx).map((h) => h.id)).toEqual(["3", "2", "1"]);
    expect(buscar("a", 3)).toHaveLength(3);
    expect(buscar("zzzz")).toEqual([]);
  });
});
