// Casos de docs/02, sección 18 (paquete 2): la bienvenida, la foto del día y el fondo de columna.
import { describe, expect, it } from "vitest";
import {
  acomodarFondo,
  alDeslizar,
  archivoDeFoto,
  botonDeBienvenida,
  entraAlSoltar,
  fechaDeBienvenida,
  FONDO_DE_FABRICA,
  fotoDeHoy,
  leerFondo,
  leerFoto,
  lineasDeBienvenida,
  parteDelDia,
  siguienteFoto,
  tituloDeBienvenida,
} from "./bienvenida";

describe("la foto", () => {
  it("mañana de 6:00 a 11:59, tarde de 12:00 a 18:59, noche de 19:00 a 5:59", () => {
    expect(parteDelDia(5 * 60 + 59)).toBe("noche");
    expect(parteDelDia(6 * 60)).toBe("manana");
    expect(parteDelDia(11 * 60 + 59)).toBe("manana");
    expect(parteDelDia(12 * 60)).toBe("tarde");
    expect(parteDelDia(18 * 60 + 59)).toBe("tarde");
    expect(parteDelDia(19 * 60)).toBe("noche");
    expect(parteDelDia(0)).toBe("noche");
  });

  it("una por día, en orden silla, nube, ramas", () => {
    const lunes = fotoDeHoy(null, "2026-12-07");
    expect(lunes).toEqual({ dia: "2026-12-07", indice: 0 });
    const martes = fotoDeHoy(lunes, "2026-12-08");
    expect(martes.indice).toBe(1);
    const miercoles = fotoDeHoy(martes, "2026-12-09");
    expect(miercoles.indice).toBe(2);
    expect(fotoDeHoy(miercoles, "2026-12-10").indice).toBe(0);
  });

  it("el mismo día se queda la misma, y la que eliges a mano se queda por hoy", () => {
    const hoy = fotoDeHoy(null, "2026-12-07");
    expect(fotoDeHoy(hoy, "2026-12-07")).toEqual(hoy);
    const elegida = siguienteFoto(hoy);
    expect(elegida).toEqual({ dia: "2026-12-07", indice: 1 });
    expect(fotoDeHoy(elegida, "2026-12-07")).toEqual(elegida);
    // Mañana sigue la que va después de la que elegí.
    expect(fotoDeHoy(elegida, "2026-12-08").indice).toBe(2);
    expect(siguienteFoto({ dia: "2026-12-07", indice: 2 }).indice).toBe(0);
  });

  it("lo guardado raro cuenta como nunca abierto", () => {
    expect(leerFoto(null)).toBeNull();
    expect(leerFoto("no es json")).toBeNull();
    expect(leerFoto('{"dia":"2026-12-07","indice":7}')).toBeNull();
    expect(leerFoto('{"d":"2026-12-07","i":1}')).toBeNull();
    expect(leerFoto('{"dia":"2026-12-07","indice":2}')).toEqual({ dia: "2026-12-07", indice: 2 });
  });

  it("solo la silla tiene corte vertical", () => {
    expect(archivoDeFoto("silla", "manana", false)).toBe("silla-manana.jpg");
    expect(archivoDeFoto("silla", "noche", true)).toBe("silla-vertical-noche.jpg");
    expect(archivoDeFoto("nube", "tarde", true)).toBe("nube-tarde.jpg");
    expect(archivoDeFoto("ramas", "noche", false)).toBe("ramas-noche.jpg");
  });
});

describe("el saludo", () => {
  it("la fecha va sin coma y con mayúscula", () => {
    expect(fechaDeBienvenida("sábado, 5 de diciembre")).toBe("Sábado 5 de diciembre");
  });

  it("saluda por la hora la primera vez y «Qué bueno que regresas» las siguientes", () => {
    expect(tituloDeBienvenida("Buenos días", "Eyder", false)).toBe("Buenos días, Eyder");
    expect(tituloDeBienvenida("Buenas tardes", "Eyder", true)).toBe("Qué bueno que regresas, Eyder");
    expect(tituloDeBienvenida("Buenas noches", "", false)).toBe("Buenas noches");
  });

  it("hasta tres líneas, solo las que no están en cero; la de visto bueno es la que se toca", () => {
    expect(lineasDeBienvenida({ vistoBueno: 2, recibidos: 1, paraHoy: 5 })).toEqual([
      { n: 2, texto: "esperan tu visto bueno", abre: "enviados" },
      { n: 1, texto: "recibido nuevo" },
      { n: 5, texto: "para hoy" },
    ]);
    expect(lineasDeBienvenida({ vistoBueno: 1, recibidos: 0, paraHoy: 0 })).toEqual([{ n: 1, texto: "espera tu visto bueno", abre: "enviados" }]);
    expect(lineasDeBienvenida({ vistoBueno: 0, recibidos: 3, paraHoy: 0 })).toEqual([{ n: 3, texto: "recibidos nuevos" }]);
    expect(lineasDeBienvenida({ vistoBueno: 0, recibidos: 0, paraHoy: 4 })).toEqual([{ n: 4, texto: "para hoy" }]);
  });

  it("sin nada: ninguna línea (se pinta «Nada pendiente.»)", () => {
    expect(lineasDeBienvenida({ vistoBueno: 0, recibidos: 0, paraHoy: 0 })).toEqual([]);
  });

  it("el botón planea antes de las 17:00 si el día no se ha empezado; si no, solo entra", () => {
    expect(botonDeBienvenida(9 * 60, true)).toEqual({ texto: "Empezar mi día", planea: true });
    expect(botonDeBienvenida(16 * 60 + 59, true)).toEqual({ texto: "Empezar mi día", planea: true });
    expect(botonDeBienvenida(17 * 60, true)).toEqual({ texto: "Ver mi tablero", planea: false });
    expect(botonDeBienvenida(9 * 60, false)).toEqual({ texto: "Ver mi tablero", planea: false });
  });
});

describe("deslizar hacia arriba", () => {
  it("entra con más de 96 px, o con más de 36 px en menos de 260 ms", () => {
    expect(entraAlSoltar(-97, 900)).toBe(true);
    expect(entraAlSoltar(-96, 900)).toBe(false);
    expect(entraAlSoltar(-40, 200)).toBe(true);
    expect(entraAlSoltar(-40, 260)).toBe(false);
    expect(entraAlSoltar(-30, 100)).toBe(false);
    expect(entraAlSoltar(50, 100)).toBe(false);
  });

  it("el saludo sube el 60 %, la foto se desenfoca en 240 px y la flecha se va en el primer tercio", () => {
    expect(alDeslizar(0)).toEqual({ sube: 0, saludo: 1, suave: 0, flecha: 1 });
    const medio = alDeslizar(-120);
    expect(medio.sube).toBe(-72);
    expect(medio.suave).toBe(0.5);
    expect(medio.flecha).toBe(0);
    expect(alDeslizar(-80).flecha).toBe(0);
    expect(alDeslizar(-480).suave).toBe(1);
    // Hacia abajo no se mueve nada.
    expect(alDeslizar(60).suave).toBe(0);
  });
});

describe("fondo de columna", () => {
  it("de 0 a 100 en pasos de 5; de fábrica, 35", () => {
    expect(FONDO_DE_FABRICA).toBe(35);
    expect(acomodarFondo(37)).toBe(35);
    expect(acomodarFondo(38)).toBe(40);
    expect(acomodarFondo(-10)).toBe(0);
    expect(acomodarFondo(140)).toBe(100);
  });

  it("lo guardado vacío o raro regresa al de fábrica", () => {
    expect(leerFondo(null)).toBe(35);
    expect(leerFondo("")).toBe(35);
    expect(leerFondo("[object Object]")).toBe(35);
    expect(leerFondo("0")).toBe(0);
    expect(leerFondo("60")).toBe(60);
  });
});
