// Paquete 1, punto 6: Repetir. Los casos de prueba del documento, más los bordes de cada regla.
import { describe, expect, it } from "vitest";
import {
  campoDeRegla,
  campoVacio,
  fraseRegla,
  FRECUENCIAS,
  proximaDespues,
  reglaAGuardar,
  reglaDelCampo,
  repeticionesDeHoy,
  textoCreadaSola,
  textoRegla,
  toca,
  ultimoDiaHabil,
  type CampoRepetir,
  type ReglaRepetir,
  type Repeticion,
} from "./repetir";

// 2026: el 1 de diciembre es martes; el sábado 5 es el primer sábado; el 31 es jueves.
const SABADO_5 = "2026-12-05";
const HOY = "2026-12-04"; // viernes

const regla = (cambios: Partial<ReglaRepetir>): ReglaRepetir => ({
  every: "day",
  n: 1,
  biz: false,
  days: [],
  mk: "dom",
  dom: 5,
  nth: 1,
  dow: 6,
  anchorOn: SABADO_5,
  ...cambios,
});
const campo = (cambios: Partial<CampoRepetir>, ancla = SABADO_5): CampoRepetir => ({ ...campoVacio(ancla), ...cambios });
const guardada = (id: string, r: ReglaRepetir, lastOn: string | null = null): Repeticion => ({ ...r, id, title: id, notes: "", tagId: null, lastOn });

describe("Repetir: el campo (revisión del paquete 1)", () => {
  it("las opciones son «No se repite» y tres frecuencias; lo demás se arma abajo", () => {
    expect(FRECUENCIAS.map((o) => o.texto)).toEqual(["No se repite", "Diario", "Semanal", "Mensual"]);
  });

  it("los controles arrancan en el día ancla: sábado 5, primer sábado", () => {
    expect(campoVacio(SABADO_5)).toMatchObject({ cada: "", n: 1, days: [6], mk: "dom", dom: 5, nth: 1, dow: 6, alLunes: false });
    expect(campoVacio("2026-12-31")).toMatchObject({ dom: 31, nth: -1, dow: 4 });
  });

  it("mensual: se elige cualquier día del mes, no solo el de la fecha", () => {
    const r = reglaDelCampo(campo({ cada: "month", dom: 1 }), SABADO_5)!;
    expect(textoRegla(r)).toBe("Cada mes, el día 1");
    expect(toca(r, "2027-01-01")).toBe(true);
    expect(toca(r, "2026-12-05")).toBe(false);
  });

  it("mensual: «el tercer viernes» se elige con sus dos selectores", () => {
    const r = reglaDelCampo(campo({ cada: "month", mk: "nth", nth: 3, dow: 5 }), SABADO_5)!;
    expect(textoRegla(r)).toBe("Cada mes, el tercer viernes");
    expect(toca(r, "2026-12-18")).toBe(true);
  });
});

describe("Repetir: el día 1 que cae en fin de semana pasa al lunes", () => {
  const dia1 = regla({ every: "month", dom: 1, biz: true, anchorOn: "2026-12-01" });

  it("se dice en la regla", () => {
    expect(textoRegla(dia1)).toBe("Cada mes, el día 1 (o el lunes, si cae en fin de semana)");
  });

  it("entre semana, toca ese día", () => {
    expect(toca(dia1, "2026-12-01")).toBe(true); // martes
    expect(toca(dia1, "2027-01-01")).toBe(true); // viernes
  });

  it("el 1 de agosto de 2027 es domingo: toca el lunes 2 y no el domingo", () => {
    expect(toca(dia1, "2027-08-01")).toBe(false);
    expect(toca(dia1, "2027-08-02")).toBe(true);
    expect(toca(dia1, "2027-08-03")).toBe(false);
  });

  it("el 1 de mayo de 2027 es sábado: toca el lunes 3", () => {
    expect(toca(dia1, "2027-05-01")).toBe(false);
    expect(toca(dia1, "2027-05-02")).toBe(false);
    expect(toca(dia1, "2027-05-03")).toBe(true);
  });

  it("un lunes cualquiera no toca", () => {
    expect(toca(dia1, "2026-12-07")).toBe(false);
  });

  it("sin el interruptor, toca el día aunque sea domingo", () => {
    expect(toca({ ...dia1, biz: false }, "2027-08-01")).toBe(true);
  });

  it("el 31 que cae en sábado pasa al lunes del mes siguiente", () => {
    const dia31 = regla({ every: "month", dom: 31, biz: true, anchorOn: "2026-12-01" });
    expect(toca(dia31, "2027-07-31")).toBe(false); // sábado
    expect(toca(dia31, "2027-08-02")).toBe(true);
  });
});

describe("Repetir: el día 31 en un mes más corto es su último día", () => {
  const dia31 = regla({ every: "month", dom: 31, anchorOn: "2026-12-01" });
  it("diciembre 31, febrero 28, abril 30", () => {
    expect(toca(dia31, "2026-12-31")).toBe(true);
    expect(toca(dia31, "2027-02-28")).toBe(true);
    expect(toca(dia31, "2027-04-30")).toBe(true);
    expect(toca(dia31, "2027-04-29")).toBe(false);
  });
});

describe("Paquete 1 · 6. Repetir: la regla en palabras", () => {
  it("día", () => {
    expect(textoRegla(regla({}))).toBe("Cada día");
    expect(textoRegla(regla({ biz: true }))).toBe("De lunes a viernes");
    expect(textoRegla(regla({ n: 3 }))).toBe("Cada 3 días");
    expect(textoRegla(regla({ n: 3, biz: true }))).toBe("Cada 3 días hábiles");
  });

  it("semana", () => {
    expect(textoRegla(regla({ every: "week", days: [6] }))).toBe("Cada sábado");
    expect(textoRegla(regla({ every: "week", days: [4, 1] }))).toBe("Cada lunes y jueves");
    expect(textoRegla(regla({ every: "week", n: 2, days: [6, 1] }))).toBe("Cada 2 semanas, lunes y sábado");
    expect(textoRegla(regla({ every: "week", days: [1, 2, 3, 4, 5] }))).toBe("De lunes a viernes");
  });

  it("mes", () => {
    expect(textoRegla(regla({ every: "month" }))).toBe("Cada mes, el día 5");
    expect(textoRegla(regla({ every: "month", mk: "nth" }))).toBe("Cada mes, el primer sábado");
    expect(textoRegla(regla({ every: "month", mk: "nth", nth: -1, dow: 4 }))).toBe("Cada mes, el último jueves");
    expect(textoRegla(regla({ every: "month", n: 2, mk: "lastbiz" }))).toBe("Cada 2 meses, el último día hábil");
  });

  it("lo que queda en el historial de la ficha creada", () => {
    expect(textoCreadaSola(regla({ every: "week", days: [6] }))).toBe("Creada sola: cada sábado");
  });
});

describe("Paquete 1 · 6. Repetir: la frase bajo el campo", () => {
  it("Personalizado, cada 2 semanas, L y S", () => {
    const r = reglaDelCampo(campo({ cada: "week", n: 2, days: [1, 6] }), SABADO_5)!;
    expect(fraseRegla(r, HOY)).toBe("Se crea sola en Hoy: cada 2 semanas, lunes y sábado. Próxima: mañana.");
  });

  it("Personalizado, cada 2 meses, el último día hábil: la próxima es el 31 de diciembre", () => {
    const r = reglaDelCampo(campo({ cada: "month", n: 2, mk: "lastbiz" }), SABADO_5)!;
    expect(fraseRegla(r, HOY)).toBe("Se crea sola en Hoy: cada 2 meses, el último día hábil. Próxima: 31 dic.");
  });

  it("«No se repite» no tiene regla ni frase", () => {
    expect(reglaDelCampo(campo({}), SABADO_5)).toBeNull();
  });
});

describe("Paquete 1 · 6. Repetir: cuándo toca", () => {
  it("cada día, y solo de lunes a viernes", () => {
    expect(toca(regla({}), "2026-12-06")).toBe(true);
    expect(toca(regla({ biz: true }), "2026-12-05")).toBe(false); // sábado
    expect(toca(regla({ biz: true }), "2026-12-06")).toBe(false); // domingo
    expect(toca(regla({ biz: true }), "2026-12-07")).toBe(true);
  });

  it("cada 3 días cuenta desde la fecha ancla, y nunca antes de ella", () => {
    const r = regla({ n: 3 });
    expect(toca(r, "2026-12-05")).toBe(true);
    expect(toca(r, "2026-12-06")).toBe(false);
    expect(toca(r, "2026-12-08")).toBe(true);
    expect(toca(r, "2026-12-02")).toBe(false);
  });

  it("cada 2 semanas cuenta semanas de lunes a lunes desde la del ancla", () => {
    const r = regla({ every: "week", n: 2, days: [1, 6] });
    expect(toca(r, "2026-12-05")).toBe(true); // sábado de la semana del ancla
    expect(toca(r, "2026-12-07")).toBe(false); // lunes de la semana siguiente
    expect(toca(r, "2026-12-12")).toBe(false);
    expect(toca(r, "2026-12-14")).toBe(true);
    expect(toca(r, "2026-12-19")).toBe(true);
    expect(toca(r, "2026-12-15")).toBe(false); // martes
  });

  it("cada mes: el día, el n-ésimo día de la semana, el último y el último día hábil", () => {
    expect(toca(regla({ every: "month" }), "2027-01-05")).toBe(true);
    expect(toca(regla({ every: "month" }), "2027-01-06")).toBe(false);
    expect(toca(regla({ every: "month", mk: "nth" }), "2027-01-02")).toBe(true); // primer sábado de enero
    expect(toca(regla({ every: "month", mk: "nth" }), "2027-01-09")).toBe(false);
    expect(toca(regla({ every: "month", mk: "nth", nth: -1, dow: 4 }), "2026-12-31")).toBe(true);
    expect(toca(regla({ every: "month", mk: "nth", nth: -1, dow: 4 }), "2026-12-24")).toBe(false);
    expect(toca(regla({ every: "month", mk: "lastbiz" }), "2026-12-31")).toBe(true);
    // Enero de 2027 termina en domingo: el último día hábil es el viernes 29.
    expect(ultimoDiaHabil(2027, 0)).toBe(29);
    expect(toca(regla({ every: "month", mk: "lastbiz" }), "2027-01-29")).toBe(true);
    expect(toca(regla({ every: "month", mk: "lastbiz" }), "2027-01-31")).toBe(false);
  });

  it("cada 2 meses salta el mes de en medio", () => {
    const r = regla({ every: "month", n: 2 });
    expect(toca(r, "2027-01-05")).toBe(false);
    expect(toca(r, "2027-02-05")).toBe(true);
    expect(proximaDespues(r, "2026-12-05")).toBe("2027-02-05");
  });

  it("un día 31 toca el último día en los meses que no lo tienen", () => {
    const r = regla({ every: "month", dom: 31, anchorOn: "2026-12-31" });
    expect(proximaDespues(r, "2026-12-31")).toBe("2027-01-31");
    expect(proximaDespues(r, "2027-01-31")).toBe("2027-02-28");
  });
});

describe("Paquete 1 · 6. Repetir: guardar y reabrir muestra lo mismo", () => {
  it.each<[string, Partial<CampoRepetir>]>([
    ["cada día", { cada: "day" }],
    ["de lunes a viernes", { cada: "day", biz: true }],
    ["cada semana, el sábado", { cada: "week" }],
    ["cada mes, el día 12", { cada: "month", dom: 12 }],
    ["cada mes, el día 1 o el lunes", { cada: "month", dom: 1, alLunes: true }],
    ["cada mes, el tercer viernes", { cada: "month", mk: "nth", nth: 3, dow: 5 }],
    ["cada 2 semanas, L y S", { cada: "week", n: 2, days: [1, 6] }],
    ["cada 2 meses, último día hábil", { cada: "month", n: 2, mk: "lastbiz" }],
    ["cada 3 días hábiles", { cada: "day", n: 3, biz: true }],
  ])("%s", (_, cambios) => {
    const antes = reglaDelCampo(campo(cambios), SABADO_5)!;
    const reabierto = campoDeRegla(antes, SABADO_5);
    expect(reabierto).toEqual(campo(cambios));
    expect(textoRegla(reglaDelCampo(reabierto, SABADO_5)!)).toBe(textoRegla(antes));
  });

  it("una regla de otro día de la semana no cambia al mover la Entrega deseada", () => {
    const sabados = reglaDelCampo(campo({ cada: "week" }), SABADO_5)!;
    const reabierto = campoDeRegla(sabados, "2026-12-07"); // la ficha ahora vence un lunes
    expect(reabierto.days).toEqual([6]);
    expect(textoRegla(reglaDelCampo(reabierto, "2026-12-07")!)).toBe("Cada sábado");
  });

  it("Personalizado por semana siempre deja al menos un día: el del ancla", () => {
    expect(reglaDelCampo(campo({ cada: "week", days: [] }), SABADO_5)!.days).toEqual([6]);
  });

  it("el número se acota de 1 a 30", () => {
    expect(reglaDelCampo(campo({ cada: "day", n: 99 }), SABADO_5)!.n).toBe(30);
    expect(reglaDelCampo(campo({ cada: "day", n: 0 }), SABADO_5)!.n).toBe(1);
  });

  it("guardar otro día sin cambiar la regla conserva la fecha ancla", () => {
    const anterior = regla({ every: "week", n: 2, days: [1, 6] });
    const otra = { ...anterior, anchorOn: "2026-12-12" };
    expect(reglaAGuardar(anterior, otra)?.anchorOn).toBe(SABADO_5);
    expect(reglaAGuardar(anterior, { ...otra, n: 3 })?.anchorOn).toBe("2026-12-12");
    expect(reglaAGuardar(anterior, null)).toBeNull();
  });
});

describe("Paquete 1 · 6. Repetir: crear las de hoy", () => {
  const diario = guardada("diario", regla({}), "2026-12-03");

  it("una regla que toca hoy y no se ha revisado crea su ficha", () => {
    expect(repeticionesDeHoy([diario], new Set(), HOY).crear.map((r) => r.id)).toEqual(["diario"]);
  });

  it("«Cada día» con la ficha de ayer todavía abierta: hoy no se crea otra, pero queda revisada", () => {
    const r = repeticionesDeHoy([diario], new Set(["diario"]), HOY);
    expect(r.crear).toEqual([]);
    expect(r.revisadas.map((x) => x.id)).toEqual(["diario"]);
  });

  it("ya revisada hoy (o creada hoy): no se repite el mismo día", () => {
    expect(repeticionesDeHoy([{ ...diario, lastOn: HOY }], new Set(), HOY).revisadas).toEqual([]);
  });

  it("si hoy no toca, no se crea ni se marca", () => {
    const sabados = guardada("sabados", regla({ every: "week", days: [6] }));
    expect(repeticionesDeHoy([sabados], new Set(), HOY).revisadas).toEqual([]);
    expect(repeticionesDeHoy([sabados], new Set(), SABADO_5).crear.map((r) => r.id)).toEqual(["sabados"]);
  });
});
