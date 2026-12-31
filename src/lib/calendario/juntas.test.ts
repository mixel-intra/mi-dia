import { describe, expect, it } from "vitest";
import { aEventos, comoEnGoogle, comoEvento, legible, planear, sinRepetir, type Apartado, type EnGoogle, type EventoGoogle } from "./juntas";

// docs/02, sección 54. Hoy es miércoles 30 de diciembre de 2026, 11:20 en Mérida (UTC-6).
const ZONA = "America/Merida";
const HOY = "2026-12-30";
const cal = { id: "c/ana@gmail.com", color: "#7db7ff" };
const junta = (c: Partial<EventoGoogle> = {}): EventoGoogle => ({ id: "abc_20261230T180000Z", summary: "Junta", start: { dateTime: "2026-12-30T12:00:00-06:00" }, end: { dateTime: "2026-12-30T13:00:00-06:00" }, ...c });

describe("Las juntas de Google en Mi día", () => {
  it("sale en el día y la hora de la persona, aunque Google mande otra zona", () => {
    expect(aEventos(junta({ start: { dateTime: "2026-12-31T04:30:00Z" }, end: { dateTime: "2026-12-31T05:00:00Z" } }), cal, ZONA)).toEqual([{ id: "abc_20261230T180000Z-2026-12-30", dia: HOY, de: 1350, a: 1380, titulo: "Junta", cal: cal.id, color: cal.color }]);
  });

  it("si pasa de la medianoche sale en los dos días; si acaba justo a medianoche, solo en uno", () => {
    const de = (fin: string) => aEventos(junta({ start: { dateTime: "2026-12-30T22:00:00-06:00" }, end: { dateTime: fin } }), cal, ZONA).map((e) => [e.dia, e.de, e.a]);
    expect(de("2026-12-31T01:00:00-06:00")).toEqual([[HOY, 1320, 1440], ["2026-12-31", 0, 60]]);
    expect(de("2026-12-31T00:00:00-06:00")).toEqual([[HOY, 1320, 1440]]);
  });

  it("la de todo el día sale cada día que dura; Google no cuenta el último", () => {
    expect(aEventos(junta({ start: { date: "2026-12-31" }, end: { date: "2027-01-02" } }), cal, ZONA)).toMatchObject([{ dia: "2026-12-31", todo: true }, { dia: "2027-01-01", todo: true }]);
  });

  it("lo que rechacé, lo cancelado y desde dónde trabajo no salen", () => {
    expect(aEventos(junta({ attendees: [{ responseStatus: "accepted" }, { self: true, responseStatus: "declined" }] }), cal, ZONA)).toEqual([]);
    expect(aEventos(junta({ status: "cancelled" }), cal, ZONA)).toEqual([]);
    expect(aEventos(junta({ eventType: "workingLocation" }), cal, ZONA)).toEqual([]);
    expect(aEventos(junta({ attendees: [{ responseStatus: "declined" }, { self: true, responseStatus: "needsAction" }] }), cal, ZONA)).toHaveLength(1);
  });

  it("encuentra la videollamada: la de Meet, la de otra app, o la que pegaron en el lugar o la descripción", () => {
    const liga = (c: Partial<EventoGoogle>) => aEventos(junta(c), cal, ZONA)[0].liga;
    expect(liga({ hangoutLink: "https://meet.google.com/abc" })).toBe("https://meet.google.com/abc");
    expect(liga({ conferenceData: { entryPoints: [{ entryPointType: "phone", uri: "tel:1" }, { entryPointType: "video", uri: "https://zoom.us/j/1" }] } })).toBe("https://zoom.us/j/1");
    expect(liga({ location: "https://us02web.zoom.us/j/99?pwd=a" })).toBe("https://us02web.zoom.us/j/99?pwd=a");
    expect(liga({ description: '<a href="https://teams.microsoft.com/l/meetup-join/x?a=1&amp;b=2">Unirse</a>' })).toBe("https://teams.microsoft.com/l/meetup-join/x?a=1&b=2");
    expect(liga({ location: "https://malozoom.us.ejemplo.com/j/1" })).toBeUndefined();
    expect(liga({ hangoutLink: "javascript:alert(1)" })).toBeUndefined();
  });

  it("sin título dice «Sin título»; si solo se ve que está ocupado, «Ocupado»", () => {
    expect(aEventos(junta({ summary: " " }), cal, ZONA)[0].titulo).toBe("Sin título");
    expect(aEventos(junta({ summary: undefined }), { ...cal, soloOcupado: true }, ZONA)[0].titulo).toBe("Ocupado");
  });

  it("lleva la liga para cambiarla, salvo en un calendario que solo puedo ver", () => {
    const htmlLink = "https://www.google.com/calendar/event?eid=x";
    expect(aEventos(junta({ htmlLink }), cal, ZONA)[0].url).toBe(htmlLink);
    expect(aEventos(junta({ htmlLink }), { ...cal, soloVer: true }, ZONA)[0]).not.toHaveProperty("url");
  });

  it("la misma junta en dos calendarios sale una vez; dos repeticiones de la misma, las dos", () => {
    const a = junta({ iCalUID: "u" });
    const b = junta({ iCalUID: "u", start: { dateTime: "2026-12-30T18:00:00Z" } });
    const otra = junta({ iCalUID: "u", start: { dateTime: "2027-01-06T12:00:00-06:00" } });
    expect(sinRepetir([{ e: a }, { e: b }, { e: otra }]).map((x) => x.e)).toEqual([a, otra]);
  });

  it("aclara los colores oscuros para que la letra se lea y deja igual los claros", () => {
    expect(legible("#9fe1e7")).toBe("#9fe1e7");
    expect(legible("#3f51b5")).not.toBe("#3f51b5");
    expect(legible("#000000")).toMatch(/^#[0-9a-f]{6}$/);
    expect(legible("rojo")).toBe("#7db7ff");
  });
});

describe("Lo que aparto, en Google", () => {
  it("va con su hora local, privado y con la marca de quién es", () => {
    expect(comoEvento({ dia: HOY, de: 690, a: 1440 }, "Propuesta", ZONA, "yo")).toEqual({
      summary: "Propuesta",
      status: "confirmed",
      visibility: "private",
      start: { dateTime: "2026-12-30T11:30:00", timeZone: ZONA },
      end: { dateTime: "2026-12-31T00:00:00", timeZone: ZONA },
      extendedProperties: { private: { miDia: "yo" } },
    });
  });

  const b = (c: Partial<Apartado> = {}): Apartado => ({ fichaId: "f", dia: HOY, de: 720, a: 780, eventoId: "ev1", cuentaId: "c", listo: true, titulo: "Propuesta", ...c });
  const g = (...l: EnGoogle[]) => new Map([["c", l]]);
  const igual: EnGoogle = { id: "ev1", rato: { dia: HOY, de: 720, a: 780 } };
  const plan = (l: Apartado[], m = g(igual)) => Object.fromEntries(Object.entries(planear(l, m, HOY, 680)).filter(([, v]) => v.length));

  it("si los dos dicen lo mismo, no hay nada que hacer", () => expect(plan([b()])).toEqual({}));
  it("lo nuevo y lo que moví aquí va a Google, aunque allá diga otra cosa", () => {
    const nuevo = b({ eventoId: null, cuentaId: null, listo: false });
    expect(plan([nuevo], g())).toEqual({ poner: [nuevo] });
    const movido = b({ de: 900, a: 960, listo: false });
    expect(plan([movido])).toEqual({ poner: [movido] });
  });
  it("lo que moví en Google se mueve aquí", () => {
    const a = { dia: "2026-12-31", de: 540, a: 600 };
    expect(plan([b()], g({ id: "ev1", rato: a }))).toEqual({ mover: [{ b: b(), a }] });
    expect(plan([b()], g({ id: "ev1", rato: null }))).toEqual({});
  });
  it("si no salió en Google, se pregunta por él; lo que ya pasó no se toca", () => {
    expect(plan([b()], g())).toEqual({ buscar: [b()] });
    expect(plan([b({ de: 540, a: 600 })], g())).toEqual({});
    expect(plan([b({ de: 540, a: 600, eventoId: null, cuentaId: null, listo: false })], g())).toEqual({});
  });
  it("al terminar el pendiente su rato se quita de Google; al quitarlo aquí, también", () => {
    expect(plan([b({ titulo: null })])).toEqual({ soltar: [b({ titulo: null })] });
    expect(plan([])).toEqual({ sobran: [{ cuentaId: "c", eventoId: "ev1" }] });
    expect(plan([], g({ id: "ayer", rato: { dia: "2026-12-29", de: 0, a: 60 } }))).toEqual({});
  });
  it("si su cuenta no responde no se mueve nada; si ya no está conectada, va a la que quede", () => {
    expect(plan([b(), b({ titulo: null })], new Map())).toEqual({});
    expect(plan([b({ cuentaId: null })], new Map())).toEqual({ poner: [b({ cuentaId: null })] });
  });
  it("lee la hora de un evento propio", () => expect(comoEnGoogle(junta({ id: "x" }), ZONA)).toEqual({ id: "x", rato: { dia: HOY, de: 720, a: 780 } }));
});
