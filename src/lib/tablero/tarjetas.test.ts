import { describe, expect, it } from "vitest";
import { cuandoEsLaCita, estadoDeCopia, type Cita } from "./tarjetas";

const MX = "America/Mexico_City";
const c: Cita = { titulo: "Junta", inicia: "2027-01-06T01:30:00Z", termina: "2027-01-06T02:30:00Z", todo: false, repite: false, cancelada: false };

describe("66 · Cuándo es la cita", () => {
  it("el día es el de quien mira, no el de UTC", () => {
    expect(cuandoEsLaCita(c, MX, "2027-01-01")).toEqual({ dia: "2027-01-05", mes: "ene", numero: "5", texto: "Martes, 19:30 a 20:30" });
  });
  it("hoy, mañana, todo el día, se repite y cancelada", () => {
    expect(cuandoEsLaCita(c, MX, "2027-01-05").texto).toBe("Hoy, 19:30 a 20:30");
    expect(cuandoEsLaCita({ ...c, repite: true }, MX, "2027-01-04").texto).toBe("Mañana, 19:30 a 20:30, se repite");
    expect(cuandoEsLaCita({ ...c, todo: true, inicia: "2027-01-05T12:00:00Z" }, MX, "2027-01-05")).toMatchObject({ dia: "2027-01-05", texto: "Hoy, todo el día" });
    expect(cuandoEsLaCita({ ...c, cancelada: true }, MX, "2027-01-05").texto).toBe("Cancelada");
  });
});

describe("67 · En qué va lo que me copiaron", () => {
  it("lo dice como a quien lo pidió, y si ya no está pedido", () => {
    expect(estadoDeCopia({ id: "1", titulo: "x", col: "doing" })).toBe("Lo trabaja hoy");
    expect(estadoDeCopia({ id: "1", titulo: "x", retirada: true })).toBe("Ya no está pedido");
  });
});
