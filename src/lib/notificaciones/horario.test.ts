import { describe, expect, it } from "vitest";
import { alternarDia, esHorario, HORARIO_INICIAL } from "./horario";

describe("Horario de las notificaciones (docs/02, sección 43)", () => {
  it("quita y pone días, pero nunca se queda sin ninguno", () => {
    expect(alternarDia(HORARIO_INICIAL, 5).dias).toEqual([1, 2, 3, 4]);
    expect(alternarDia(HORARIO_INICIAL, 0).dias).toEqual([0, 1, 2, 3, 4, 5]);
    const uno = { ...HORARIO_INICIAL, dias: [3] };
    expect(alternarDia(uno, 3)).toBe(uno);
  });

  it("acepta pasar la medianoche; rechaza lo que no es un horario", () => {
    expect(esHorario(HORARIO_INICIAL)).toBe(true);
    expect(esHorario({ dias: [5], desde: "22:00", hasta: "06:00" })).toBe(true);
    for (const h of [null, {}, { ...HORARIO_INICIAL, dias: [] }, { ...HORARIO_INICIAL, dias: [1, 1] }, { ...HORARIO_INICIAL, dias: [7] }, { ...HORARIO_INICIAL, desde: "" }, { ...HORARIO_INICIAL, hasta: "24:00" }, { ...HORARIO_INICIAL, hasta: "09:00" }])
      expect(esHorario(h)).toBe(false);
  });
});
