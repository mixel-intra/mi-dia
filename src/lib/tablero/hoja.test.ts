import { describe, expect, it } from "vitest";
import { hayAlgoEscrito, sePuedeGuardar } from "./hoja";

const vacia = { title: "", notes: "", estatus: "", para: "" };

describe("Cerrar la hoja de crear sin decidir (decisión 112)", () => {
  it("sin nada escrito → se cierra sin preguntar", () => {
    expect(hayAlgoEscrito(vacia)).toBe(false);
    expect(hayAlgoEscrito({ ...vacia, title: "   ", notes: "\n" })).toBe(false);
  });

  it("con título, notas, estatus o alguien en «Para» → pregunta", () => {
    expect(hayAlgoEscrito({ ...vacia, title: "Cotizar salón" })).toBe(true);
    expect(hayAlgoEscrito({ ...vacia, notes: "Pedir dos opciones" })).toBe(true);
    expect(hayAlgoEscrito({ ...vacia, estatus: "Esperando precios" })).toBe(true);
    expect(hayAlgoEscrito({ ...vacia, para: "mixel" })).toBe(true);
  });

  it("solo con título se puede agregar o enviar desde la pregunta", () => {
    expect(sePuedeGuardar({ ...vacia, notes: "Algo" })).toBe(false);
    expect(sePuedeGuardar({ ...vacia, title: "  \n " })).toBe(false);
    expect(sePuedeGuardar({ ...vacia, title: "Cotizar salón" })).toBe(true);
  });
});
