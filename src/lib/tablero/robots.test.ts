import { describe, expect, it } from "vitest";
import { ALTO_DE_ROBOT, ANCHO_DE_ROBOT, conPieza, cuadrosDeRobot, escribirPinta, leerPinta, limpiarRobot, nombreEntero, nombreLibre, PARTES_DE_ROBOT } from "./robots";

const NADA = [0, 0, 0, 0, 0];

describe("robots", () => {
  it("el nombre se limpia y no se parte", () => {
    expect(limpiarRobot("  Leads \n nuevos ")).toBe("Leads nuevos");
    expect(limpiarRobot("x".repeat(80))).toHaveLength(30);
    expect(nombreEntero({ nombre: "Pauta del día" }).split(" ")).toHaveLength(1);
  });
  it("uno nuevo toma el primer nombre libre", () => {
    expect(nombreLibre([])).toBe("Robot");
    expect(nombreLibre([{ nombre: "Robot" }, { nombre: "Robot 3" }])).toBe("Robot 2");
  });
  it("su avatar se guarda y se lee igual; si no se entiende, sale uno de su id", () => {
    expect(leerPinta(escribirPinta([3, 4, 1, 2, 5]), "x")).toEqual([3, 4, 1, 2, 5]);
    for (const mala of [null, "", "1-2", "99-0-0-0-0", "a-b-c-d-e"]) expect(leerPinta(mala, "x")).toEqual(leerPinta(null, "x"));
  });
  it("cada opción cambia el dibujo y nada se sale", () => {
    PARTES_DE_ROBOT.forEach((p, i) => {
      const dibujos = p.opciones.map((_, v) => cuadrosDeRobot(conPieza(NADA, i, v)));
      expect(new Set(dibujos.map((d) => JSON.stringify(d))).size, p.nombre).toBe(p.opciones.length);
      for (const { x, y, c } of dibujos.flat()) {
        expect(x >= 0 && x < ANCHO_DE_ROBOT && y >= 0 && y < ALTO_DE_ROBOT).toBe(true);
        expect(c).toMatch(/^#[0-9a-f]{6}$/);
      }
    });
  });
});
