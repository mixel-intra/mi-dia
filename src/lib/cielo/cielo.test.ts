import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  cieloA,
  colorDelSol,
  dibujoDelReloj,
  horaEnTexto,
  posicionDelDia,
  puntoDelArco,
  scriptDelCielo,
  textoDelReloj,
} from "./cielo";

const h = (hora: number, minuto = 0) => hora * 60 + minuto;

describe("día y noche (06, «El cielo»; pendiente C11)", () => {
  it.each([
    ["5:59", h(5, 59), true],
    ["6:00", h(6), false],
    ["9:00", h(9), false],
    ["18:59", h(18, 59), false],
    ["19:00", h(19), true],
    ["22:00", h(22), true],
    ["0:00", 0, true],
  ])("a las %s es de noche: %s", (_, minutos, noche) => {
    expect(posicionDelDia(minutos).noche).toBe(noche);
    expect(cieloA(minutos).noche).toBe(noche);
  });

  it("f va de 0 a las 6:00 a 1 a las 19:00", () => {
    expect(posicionDelDia(h(6)).f).toBe(0);
    expect(posicionDelDia(h(12, 30)).f).toBe(0.5);
    expect(posicionDelDia(h(18, 59)).f).toBeCloseTo(779 / 780);
  });

  it("de noche la luna recorre el arco de 19:00 a 6:00", () => {
    expect(posicionDelDia(h(19)).f).toBe(0);
    expect(posicionDelDia(h(22)).f).toBeCloseTo(180 / 660);
    expect(posicionDelDia(h(0, 30)).f).toBe(0.5);
    expect(posicionDelDia(h(5, 59)).f).toBeCloseTo(659 / 660);
  });
});

describe("el cielo por hora (design/sky.json)", () => {
  it("6:00 es la fila del amanecer, sin interpolar", () => {
    expect(cieloA(h(6)).variables).toEqual({
      "--sky-top": "rgba(130,146,216,0.800)",
      "--sky-mid": "rgba(246,196,176,0.680)",
      "--glow": "rgba(255,176,128,0.400)",
      "--sky-k": "1.150",
    });
  });

  it("12:30 es el azul más limpio, arriba y sin resplandor", () => {
    expect(cieloA(h(12, 30)).variables).toEqual({
      "--sky-top": "rgba(72,164,252,0.460)",
      "--sky-mid": "rgba(160,210,255,0.391)",
      "--glow": "rgba(255,255,255,0.000)",
      "--sky-k": "0.900",
    });
  });

  it("9:00 queda entre las filas de las 7:33 y las 9:54", () => {
    expect(cieloA(h(9)).variables).toEqual({
      "--sky-top": "rgba(113,181,249,0.458)",
      "--sky-mid": "rgba(210,222,233,0.389)",
      "--glow": "rgba(255,235,215,0.077)",
      "--sky-k": "0.938",
    });
  });

  it("el atardecer es el único momento en que la franja llega más abajo (alcance 1.4)", () => {
    expect(cieloA(h(18, 30)).variables["--sky-k"]).toBe("1.400");
    expect(Number(cieloA(h(17, 30)).variables["--sky-k"])).toBeLessThan(1.4);
    expect(Number(cieloA(h(13)).variables["--sky-k"])).toBe(0.9);
  });

  it("de noche: azul marino profundo", () => {
    expect(cieloA(h(22)).variables).toEqual({
      "--sky-top": "rgba(39,52,138,1)",
      "--sky-mid": "rgba(58,61,134,0.85)",
      "--glow": "rgba(96,112,220,.30)",
      "--sky-k": "1.150",
    });
  });

  // La misma cuenta que hace el prototipo (prototype/src/body.html, applySky), con su propia tabla.
  it("da lo mismo que el prototipo a cualquier minuto del día", () => {
    const fuente = readFileSync(resolve(__dirname, "../../../prototype/src/body.html"), "utf8");
    const tabla = fuente.match(/var SKY=\[[^\n]*\n([\s\S]*?)\n\];/)![1].replace(/\/\*.*?\*\//g, "");
    const SKY = new Function(`return [${tabla}]`)() as number[][][];
    const skyAt = (f: number, k: number) => {
      for (let i = 1; i < SKY.length; i++)
        if (f <= (SKY[i][0] as unknown as number)) {
          const a = SKY[i - 1],
            b = SKY[i];
          const t = (f - (a[0] as unknown as number)) / ((b[0] as unknown as number) - (a[0] as unknown as number) || 1);
          return a[k].map((v, j) => v + (b[k][j] - v) * t);
        }
      return SKY[SKY.length - 1][k];
    };
    const rgba = (c: number[]) =>
      `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3] == null ? 1 : c[3].toFixed(3)})`;
    for (let m = h(6); m < h(19); m++) {
      const f = (m - 360) / 780;
      const k = skyAt(f, 4);
      const top = skyAt(f, 1);
      const mid = skyAt(f, 2);
      expect(cieloA(m).variables, `minuto ${m}`).toEqual({
        "--sky-top": rgba([top[0], top[1], top[2], k[0]]),
        "--sky-mid": rgba([mid[0], mid[1], mid[2], k[0] * 0.85]),
        "--glow": rgba(skyAt(f, 3)),
        "--sky-k": k[1].toFixed(3),
      });
    }
  });
});

describe("el reloj del día (06, «El reloj del día»)", () => {
  it("el sol sale a la izquierda, está arriba al mediodía y se pone a la derecha", () => {
    expect(puntoDelArco(0)).toEqual({ x: 10, y: 46 });
    const mediodia = puntoDelArco(0.5);
    expect(mediodia.x).toBeCloseTo(48);
    expect(mediodia.y).toBeCloseTo(8);
    const ocaso = puntoDelArco(1);
    expect(ocaso.x).toBeCloseTo(86);
    expect(ocaso.y).toBeCloseTo(46);
  });

  it("color del sol en sus paradas; de noche, la luna azul", () => {
    expect(colorDelSol(0)).toBe("rgb(255,209,102)");
    expect(colorDelSol(0.45)).toBe("rgb(255,180,0)");
    expect(colorDelSol(0.8)).toBe("rgb(255,138,60)");
    expect(colorDelSol(1)).toBe("rgb(228,87,46)");
    expect(colorDelSol(0.3, true)).toBe("#5b7fe0");
  });

  it("de noche el arco se detiene antes de la luna", () => {
    const dia = dibujoDelReloj(0.5, false);
    expect(dia.cuerpo).toBe("translate(48.00 8.00)");
    expect(dia.arco).toBe("M10 46A38 38 0 0 1 48.00 8.00");
    const noche = dibujoDelReloj(0.5, true);
    expect(noche.arco).not.toBe("M10 46A38 38 0 0 1 48.00 8.00");
    expect(noche.degradado).toEqual(["#27325f", "#5b7fe0"]);
  });

  it("la hora y lo que oye el lector de pantalla", () => {
    expect(horaEnTexto(h(9))).toBe("9:00 a.m.");
    expect(horaEnTexto(h(17, 30))).toBe("5:30 p.m.");
    expect(textoDelReloj(h(9))).toBe("Son las 9:00 a.m. Va el 23% del día.");
    expect(textoDelReloj(h(22))).toBe("Son las 10:00 p.m. Es de noche.");
  });
});

describe("script del cielo antes de pintar", () => {
  it("escribe las cuatro variables y la paleta nocturna", () => {
    const js = scriptDelCielo(cieloA(h(22)));
    expect(js).toContain('s.setProperty("--sky-top","rgba(39,52,138,1)")');
    expect(js).toContain('r.toggleAttribute("data-night",true)');
    expect(scriptDelCielo(cieloA(h(9)))).toContain('r.toggleAttribute("data-night",false)');
  });

  it("la paleta va con la hora, no con el sistema: de día fuerza la clara y de noche la suelta", () => {
    expect(scriptDelCielo(cieloA(h(7) + 50))).toContain('r.setAttribute("data-theme","light")');
    expect(scriptDelCielo(cieloA(h(15)))).toContain('r.setAttribute("data-theme","light")');
    expect(scriptDelCielo(cieloA(h(22)))).toContain('r.removeAttribute("data-theme")');
  });
});
