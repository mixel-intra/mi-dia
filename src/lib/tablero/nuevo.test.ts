import { describe, expect, it } from "vitest";
import { paraElDia, cuantoSeVe, cuentasDeInicio, etiquetaFiltrada, filtroAtrasados, fechasRapidas, filtroPorEtiqueta, fondoDe, haceRato, paraCuando, repeticionesRapidas, temaDe, tonosDe, vidrio, columnaALaVista, huecoDelTeclado, sentidoDelScroll } from "./nuevo";
import { textoRegla, toca } from "./repetir";
import { SIN_FILTROS } from "./tipos";

const HOY = "2026-12-01"; // martes

describe("diseño nuevo (docs/02, sección 34)", () => {
  it("el fondo y el tema guardados: lo desconocido regresa a lo de fábrica", () => {
    expect(fondoDe("nieve").nombre).toBe("Nieve");
    expect(fondoDe("otro").id).toBe("fuegos");
    expect(fondoDe(null).id).toBe("fuegos");
    expect(temaDe("claro")).toBe("claro");
    expect(temaDe("x")).toBe("oscuro");
    expect([null, "", "abc", "-5", "140", "73"].map(cuantoSeVe)).toEqual([50, 50, 50, 0, 100, 73]);
  });

  it("entre más se ve el fondo, más sólidas las tarjetas", () => {
    expect(vidrio(50, false)).toEqual({ "--op": "0.600", "--opc": "0.700" });
    expect(vidrio(0, false)["--op"]).toBe("0.920");
    expect(vidrio(100, false)["--card"]).toBe("rgba(23,23,27,0.800)");
    expect(vidrio(100, true)["--card"]).toBe("rgba(255,255,255,0.88)");
    expect(vidrio(100, true)["--bo"]).toBe("0.0px");
  });

  it("la fecha, como se diría", () => {
    expect(paraCuando("2026-12-01", HOY)).toEqual({ texto: "Hoy", vencida: false, esHoy: true });
    expect(paraCuando("2026-11-30", HOY)).toEqual({ texto: "Era para ayer", vencida: true, esHoy: false });
    expect(paraCuando("2026-11-25", HOY).texto).toBe("Era para el 25 nov");
  });

  it("hace cuánto se puso el estatus", () => {
    const min = 60_000;
    expect([haceRato(0, 0), haceRato(5 * min, 0), haceRato(200 * min, 0)]).toEqual(["Ahora", "Hace 5 min", "Hace 3 h"]);
    // Pasada la medianoche, a las pocas horas todavía se dice en horas.
    expect(haceRato(200 * min, 1)).toBe("Hace 3 h");
    expect(haceRato(900 * min, 1)).toBe("Ayer");
    expect(haceRato(5000 * min, 4)).toBe("Hace 4 días");
  });

  it("fechas a un toque: el lunes no se repite con mañana", () => {
    expect(fechasRapidas(HOY).map((f) => f.valor)).toEqual(["2026-12-01", "2026-12-02", "2026-12-07"]);
    expect(fechasRapidas("2026-12-06").map((f) => f.texto)).toEqual(["Hoy", "Mañana"]); // domingo
    expect(fechasRapidas("2026-12-07").at(-1)!.valor).toBe("2026-12-14"); // en lunes, el que viene
  });

  it("repetir en cinco opciones, con las reglas de siempre", () => {
    const [no, dia, semana, cada, mes] = repeticionesRapidas(HOY).map((r) => r.regla);
    expect(no).toBeNull();
    expect(toca(dia!, "2026-12-05")).toBe(true); // sábado
    expect(toca(semana!, "2026-12-05")).toBe(false);
    expect(toca(cada!, "2026-12-08")).toBe(true);
    expect(toca(mes!, "2027-01-01")).toBe(true);
    expect(textoRegla(cada!)).not.toBe("");
  });

  it("el filtro de arriba es solo por etiqueta", () => {
    expect(etiquetaFiltrada(filtroPorEtiqueta("a"))).toBe("a");
    expect(etiquetaFiltrada(filtroPorEtiqueta(null))).toBeNull();
    expect(etiquetaFiltrada({ ...SIN_FILTROS, etiquetas: ["a"], texto: "x" })).toBeNull();
    // Atrasados y etiqueta se combinan, y quitar uno deja el otro.
    const ambos = filtroPorEtiqueta("a", filtroAtrasados(true, SIN_FILTROS));
    expect(ambos).toMatchObject({ etiquetas: ["a"], fechas: ["late"] });
    expect(etiquetaFiltrada(ambos)).toBe("a");
    expect(filtroPorEtiqueta(null, ambos).fechas).toEqual(["late"]);
    expect(filtroAtrasados(false, ambos)).toEqual(filtroPorEtiqueta("a"));
  });

  it("el inicio solo cuenta lo que hay", () => {
    expect(cuentasDeInicio({ hoy: 3, revisar: 0, mensajes: 1 })).toEqual([
      { n: 3, texto: "para hoy", a: "tablero" },
      { n: 1, texto: "mensaje", a: "chats" },
    ]);
    expect(cuentasDeInicio({ hoy: 0, revisar: 0, mensajes: 0 })).toEqual([]);
  });
});

describe("teléfono (docs/02 §36)", () => {
  it("el punto encendido es la columna más cercana, y hasta el final la última", () => {
    const inicios = [0, 340, 680, 1020];
    expect(columnaALaVista(inicios, 0, 960)).toBe(0);
    expect(columnaALaVista(inicios, 200, 960)).toBe(1);
    expect(columnaALaVista(inicios, 959, 960)).toBe(3);
    expect(columnaALaVista(inicios, 0, 0)).toBe(0);
    expect(columnaALaVista([], 10, 10)).toBe(0);
  });

  it("subir 24 px abre el menú, bajar 24 px lo recoge, menos no hace nada", () => {
    const paso = (r: { y: number; suma: number }, y: number) => sentidoDelScroll(r, y, 1000);
    const a = paso({ y: 200, suma: 0 }, 190);
    expect(a.sentido).toBeNull();
    expect(paso(a.r, 175).sentido).toBe("sube");
    expect(paso({ y: 200, suma: -20 }, 210).sentido).toBeNull(); // cambió de sentido: empieza de cero
    expect(paso({ y: 200, suma: 0 }, 230).sentido).toBe("baja");
  });

  it("el rebote en la orilla no cuenta", () => {
    expect(sentidoDelScroll({ y: 1000, suma: 0 }, 1060, 1000).sentido).toBeNull();
    expect(sentidoDelScroll({ y: 0, suma: 0 }, -60, 1000).sentido).toBeNull();
  });

  it("con el teclado abierto, el panel ocupa solo lo que queda a la vista", () => {
    expect(huecoDelTeclado(700, 366, 280.4)).toEqual({ arriba: 280, alto: 366 });
    expect(huecoDelTeclado(700, 366, -8)).toEqual({ arriba: 0, alto: 366 }); // el rebote no cuenta
    expect(huecoDelTeclado(700, 640, 0)).toBeNull(); // solo la barra del navegador
    expect(huecoDelTeclado(700, 350, 100, 2)).toBeNull(); // zoom con los dedos
  });
});

describe("el color de quien no puso foto (docs/02 §39)", () => {
  it("cada quien el suyo, sin repetir hasta diez, y no depende del orden", () => {
    const ids = Array.from({ length: 10 }, (_, i) => `persona-${i}`);
    const t = tonosDe(ids);
    expect(new Set(t.values()).size).toBe(10);
    expect(tonosDe([...ids].reverse())).toEqual(t);
    expect(tonosDe([...ids, "otra"]).size).toBe(11);
  });
});

describe("68 · Para cuándo, dicho completo", () => {
  it("hoy, mañana, otro día y ya pasado", () => {
    expect(["2027-01-01", "2027-01-02", "2027-01-05", "2026-12-31"].map((f) => paraElDia(f, "2027-01-01").texto)).toEqual(["Para hoy", "Para mañana", "Para el 5 ene", "Era para ayer"]);
  });
});
