import { describe, expect, it } from "vitest";
import { CASOS_DIA_LOCAL } from "./casos";
import {
  diaLocal,
  diasEntre,
  esDeNoche,
  esDiaHabil,
  haceCuanto,
  hoy,
  saludo,
  sumarDias,
  vencimiento,
  ZONA_DEL_EQUIPO,
} from "./tiempo";

// Un instante a cierta hora de Mérida (UTC−6, sin horario de verano).
const enMerida = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-06:00`);

describe("hoy es la fecha local del usuario (02 §0)", () => {
  it.each(CASOS_DIA_LOCAL)("$caso", ({ zona, instante, dia }) => {
    expect(diaLocal(zona, new Date(instante))).toBe(dia);
  });

  it("un pendiente terminado a las 23:30 del lunes en Mérida cuenta para el lunes", () => {
    const terminado = enMerida("2026-11-30", "23:30");
    expect(terminado.toISOString().slice(0, 10)).toBe("2026-12-01"); // en UTC ya es martes
    expect(hoy(ZONA_DEL_EQUIPO, terminado)).toBe("2026-11-30");
  });
});

describe("días hábiles: lunes a viernes (02 §0)", () => {
  it("sábado y domingo no son días hábiles", () => {
    expect(esDiaHabil("2026-12-05")).toBe(false); // sábado
    expect(esDiaHabil("2026-12-06")).toBe(false); // domingo
  });

  it("de lunes a viernes sí", () => {
    for (const dia of ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) {
      expect(esDiaHabil(dia)).toBe(true);
    }
  });
});

describe("el día va de 6:00 a 19:00 (02 §0)", () => {
  it.each([
    ["18:59", false],
    ["19:00", true],
    ["5:59", true],
    ["6:00", false],
    ["12:00", false],
    ["23:30", true],
  ])("a las %s, ¿es de noche? %s", (hora, noche) => {
    const [h, m] = hora.split(":");
    expect(esDeNoche(ZONA_DEL_EQUIPO, enMerida("2026-12-01", `${h.padStart(2, "0")}:${m}`))).toBe(noche);
  });

  it("se mide en la hora del usuario, no en la del servidor", () => {
    // 01:30 UTC = 19:30 en Mérida (noche) y 17:30 en Tijuana (día).
    const instante = new Date("2026-12-02T01:30:00Z");
    expect(esDeNoche("America/Merida", instante)).toBe(true);
    expect(esDeNoche("America/Tijuana", instante)).toBe(false);
  });
});

describe("saludo por hora local (02 §0)", () => {
  it.each([
    ["06:00", "Buenos días"],
    ["11:59", "Buenos días"],
    ["12:00", "Buenas tardes"],
    ["18:59", "Buenas tardes"],
    ["19:00", "Buenas noches"],
  ])("a las %s: %s", (hora, texto) => {
    expect(saludo(ZONA_DEL_EQUIPO, enMerida("2026-12-01", hora))).toBe(texto);
  });
});

describe("fechas relativas y vencimientos (02 §0)", () => {
  const hoyLocal = "2026-12-01";

  it("hoy, ayer, hace N días", () => {
    expect(haceCuanto("2026-12-01", hoyLocal)).toBe("hoy");
    expect(haceCuanto("2026-11-30", hoyLocal)).toBe("ayer");
    expect(haceCuanto("2026-11-27", hoyLocal)).toBe("hace 4 días");
  });

  it("vencimientos: Hoy, Mañana, Ayer o la fecha", () => {
    expect(vencimiento("2026-12-01", hoyLocal)).toEqual({ texto: "Hoy", vencida: false, esHoy: true });
    expect(vencimiento("2026-12-02", hoyLocal).texto).toBe("Mañana");
    expect(vencimiento("2026-12-03", hoyLocal).texto).toBe("3 dic");
    expect(vencimiento("2026-11-30", hoyLocal, true)).toEqual({ texto: "Ayer", vencida: false, esHoy: false });
  });

  it("vencido: «Venció ayer» o «Venció 3 dic»", () => {
    expect(vencimiento("2026-11-30", hoyLocal)).toEqual({ texto: "Venció ayer", vencida: true, esHoy: false });
    expect(vencimiento("2026-11-27", hoyLocal).texto).toBe("Venció 27 nov");
  });

  it("cuentas de días", () => {
    expect(diasEntre("2026-11-30", "2026-12-03")).toBe(3);
    expect(sumarDias("2026-12-01", -2)).toBe("2026-11-29");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});
