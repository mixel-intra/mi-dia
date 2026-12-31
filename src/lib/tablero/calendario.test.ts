import { describe, expect, it } from "vitest";
import { ajustar, avisaAntes, chocaCon, cuandoEsLaJunta, deCerca, diasDe, encabeza, eventosDeBloques, falta, hueco, libres, loQueViene, mesDe, mover, primerHueco, queEs, renglones, semanaDe, seVe, tituloDe, type Evento } from "./calendario";

// docs/02, sección 54. Hoy es miércoles 30 de diciembre de 2026.
const HOY = "2026-12-30";
const ev = (de: number, a: number, titulo = "Junta", dia = HOY): Evento => ({ id: `${dia}-${de}`, dia, de, a, titulo, color: "#7db7ff" });

describe("53 · Calendario", () => {
  it("la semana empieza en lunes y el mes trae semanas completas", () => {
    expect([semanaDe(HOY)[0], semanaDe(HOY)[6]]).toEqual(["2026-12-28", "2027-01-03"]);
    expect(semanaDe("2027-01-03")[0]).toBe("2026-12-28");
    const m = mesDe(HOY);
    expect([m[0], m.at(-1), m.length]).toEqual(["2026-11-30", "2027-01-03", 35]);
  });

  it("me muevo un día, una semana o un mes, también al cambiar de año", () => {
    expect(mover("dia", "2026-12-31", 1)).toBe("2027-01-01");
    expect(mover("semana", HOY, 1)).toBe("2027-01-06");
    expect(mover("mes", "2027-01-31", 1)).toBe("2027-02-01");
    expect(mover("mes", "2027-03-31", -1)).toBe("2027-02-01");
  });

  it("dice qué se está viendo", () => {
    expect(tituloDe("semana", HOY, HOY)).toBe("Esta semana");
    expect(tituloDe("semana", "2027-01-06", HOY)).toBe("4 al 10 de enero");
    expect(tituloDe("dia", "2026-12-31", HOY)).toBe("Mañana");
    expect(tituloDe("dia", "2027-01-02", HOY)).toBe("Sábado 2");
    expect(tituloDe("mes", HOY, HOY)).toBe("Diciembre");
    expect(tituloDe("mes", "2027-01-01", HOY)).toBe("Enero 2027");
    expect(seVe("semana", "2027-01-02", HOY)).toBe(true);
  });

  it("los ratos libres salen desde una hora y de aquí en adelante; la raya va donde vamos", () => {
    const l = [ev(540, 600), ev(720, 780), ev(960, 1020)];
    expect(renglones(l, HOY, HOY, 680).map((r) => ("evento" in r ? r.evento.de : "libre" in r ? r.libre : "ahora"))).toEqual([540, "ahora", 720, "3 h libres", 960]);
    expect(renglones([], HOY, HOY, 680)).toEqual([{ ahora: 680 }]);
    expect(renglones(l, "2026-12-29", HOY, 680)).toEqual([]);
    expect([libres(60), libres(90), libres(120)]).toEqual(["1 h libre", "1 h y media libres", "2 h libres"]);
  });

  it("lo grande del día", () => {
    expect(encabeza([ev(720, 780, "Cliente")], HOY, HOY, 680)).toEqual({ arriba: "En 40 min", grande: "Cliente" });
    expect(encabeza([ev(540, 600)], HOY, HOY, 680).grande).toBe("Ya no tienes nada");
    expect(encabeza([ev(540, 600, "A", "2026-12-31"), ev(700, 760, "B", "2026-12-31")], "2026-12-31", HOY, 680)).toEqual({ arriba: "Empiezas a las 9:00", grande: "2 cosas" });
    expect(falta(125)).toBe("2 h 5 min");
  });

  it("lo que viene sale una hora antes y se llena conforme se acerca", () => {
    const l = [ev(720, 780)];
    expect(loQueViene(l, HOY, 659)).toBeNull();
    expect(loQueViene(l, HOY, 660)).toMatchObject({ falta: 60, lleno: 6 });
    expect(loQueViene(l, HOY, 690)).toMatchObject({ falta: 30, lleno: 50 });
    expect(loQueViene(l, HOY, 720)).toBeNull();
  });

  it("con videollamada se puede entrar desde 5 minutos antes y hasta 10 después de empezar", () => {
    const l = [{ ...ev(720, 780), liga: "https://meet.google.com/a" }, ev(735, 800, "Otra")];
    expect(loQueViene(l, HOY, 714)?.entrar).toBeUndefined();
    expect(loQueViene(l, HOY, 715)).toMatchObject({ falta: 5, entrar: "https://meet.google.com/a" });
    expect(loQueViene(l, HOY, 729)).toMatchObject({ falta: 0, lleno: 100, entrar: "https://meet.google.com/a" });
    // La que ya casi empieza le gana a la que ya empezó.
    expect(loQueViene(l, HOY, 730)).toMatchObject({ falta: 5, evento: { titulo: "Otra" } });
  });

  it("lo de todo el día va arriba y no cuenta como ocupado", () => {
    const l = [ev(720, 780), { ...ev(0, 1440, "Festivo"), todo: true as const }];
    expect(renglones(l, HOY, HOY, 680).map((r) => ("evento" in r ? r.evento.titulo : "libre" in r ? r.libre : "ahora"))).toEqual(["Festivo", "ahora", "Junta"]);
    expect(encabeza(l.map((e) => ({ ...e, dia: "2026-12-31" })), "2026-12-31", HOY, 680)).toEqual({ arriba: "Empiezas a las 12:00", grande: "Junta" });
    expect(loQueViene([l[1]], HOY, 0)).toBeNull();
  });

  it("siempre se tienen a la mano esta semana y hasta pasado mañana", () => {
    expect(deCerca(HOY)).toEqual({ desde: "2026-12-28", hasta: "2027-01-03" });
    expect(deCerca("2027-01-03")).toEqual({ desde: "2026-12-28", hasta: "2027-01-05" });
    expect(diasDe("2026-12-30", "2027-01-01")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });
});

describe("54 · El detalle de una junta", () => {
  it("dice de cuándo a cuándo es y cuánto dura", () => {
    expect(cuandoEsLaJunta(ev(720, 810), HOY)).toEqual({ cuando: "Hoy, 12:00 a 13:30", dura: "1 h 30 min" });
    expect(cuandoEsLaJunta(ev(1320, 1440, "Cena", "2027-01-04"), HOY)).toEqual({ cuando: "Lunes 4 de enero, 22:00 a 0:00", dura: "2 h" });
    expect(cuandoEsLaJunta({ ...ev(0, 1440, "Festivo", "2026-12-31"), todo: true }, HOY)).toEqual({ cuando: "Mañana", dura: "Todo el día" });
  });

  it("lo de todo el día o de varios días es un evento, no una junta", () => {
    expect(queEs(ev(720, 780))).toBe("Junta");
    expect(queEs({ ...ev(0, 1440), todo: true })).toBe("Evento");
    expect(queEs({ ...ev(1320, 1440), detalle: { dura: { del: HOY, de: 1320, al: "2026-12-31", a: 60 } } })).toBe("Evento");
  });

  it("si dura más de un día, dice los dos", () => {
    const viaje = (de: number, a: number, al = "2027-01-02") => ({ ...ev(0, 1440), detalle: { dura: { del: HOY, de, al, a } } });
    expect(cuandoEsLaJunta({ ...viaje(0, 1440), todo: true }, HOY)).toEqual({ cuando: "Hoy a sábado 2 de enero", dura: "4 días" });
    expect(cuandoEsLaJunta(viaje(1320, 60, "2026-12-31"), HOY)).toEqual({ cuando: "Hoy, 22:00, a mañana, 1:00", dura: "3 h" });
    expect(cuandoEsLaJunta(viaje(600, 1440), HOY)).toEqual({ cuando: "Hoy, 10:00, a domingo 3 de enero, 0:00", dura: "86 h" });
  });

  it("los avisos se leen", () => {
    expect([0, 10, 60, 90, 1440, 2880].map(avisaAntes)).toEqual(["Al empezar", "10 min antes", "1 h antes", "1 h 30 min antes", "1 día antes", "2 días antes"]);
  });
});

describe("53 · Apartar tiempo", () => {
  it("propone el primer rato libre desde ahora; si hoy ya no cabe, mañana", () => {
    expect(primerHueco([ev(690, 750)], HOY, 680)).toEqual({ dia: HOY, de: 750, a: 810 });
    expect(primerHueco([], HOY, 1190)).toEqual({ dia: "2026-12-31", de: 540, a: 600 });
    expect(hueco([ev(540, 1200)], HOY, 60, HOY, 500)).toBeNull();
  });

  it("choca si se enciman; pegados no", () => {
    expect(chocaCon([ev(600, 660)], { dia: HOY, de: 630, a: 690 })).toBeDefined();
    expect(chocaCon([ev(600, 660)], { dia: HOY, de: 660, a: 720 })).toBeUndefined();
    expect(chocaCon([ev(600, 660)], { dia: "2026-12-31", de: 600, a: 660 })).toBeUndefined();
  });

  it("se mueve de 15 en 15, no se sale del día y dura al menos media hora", () => {
    const r = { dia: HOY, de: 600, a: 660 };
    expect(ajustar(r, 20, false)).toMatchObject({ de: 615, a: 675 });
    expect(ajustar(r, -999, false)).toMatchObject({ de: 480, a: 540 });
    expect(ajustar(r, -999, true)).toMatchObject({ de: 600, a: 630 });
    expect(ajustar(r, 999, true)).toMatchObject({ a: 1260 });
  });

  it("lo apartado se llama como su pendiente; si ya no está, no sale", () => {
    const b = { fichaId: "f", dia: HOY, de: 600, a: 660 };
    expect(eventosDeBloques([b, { ...b, fichaId: "x" }], (id) => (id === "f" ? "Propuesta" : undefined))).toMatchObject([{ titulo: "Propuesta", fichaId: "f" }]);
  });
});
