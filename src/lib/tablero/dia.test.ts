// Casos de docs/02, secciones 8 a 13 (el día), en las reglas puras.
import { describe, expect, it } from "vitest";
import type { Aviso } from "./avisos";
import {
  ADELANTAR_ACTIVO,
  anilloHoy,
  comoVas,
  aplicarPlan,
  avisosEnConcentracion,
  avisoPlanListo,
  botonEmpezar,
  calcularRacha,
  celebracion,
  consejos,
  contarDia,
  avisoDeCorte,
  corteQueToca,
  cuentaParaElDia,
  estadoDelPie,
  lineaDeCierre,
  planAlAdelantar,
  rachaAlCerrar,
  ritmo,
  veredictoDeCierre,
  marcadorDeCierre,
  numeroObjetivo,
  proponerDia,
  textoEsperan,
  type PlanDelDia,
} from "./dia";
import type { ColumnaId, Ficha } from "./tipos";

const HOY = "2026-12-01"; // martes
const ZONA = "America/Merida";
const nombre = (id: string) => ({ ana: "Ana Ríos", diego: "Diego Lara" })[id] ?? "";

let n = 0;
function f(col: ColumnaId, o: Partial<Ficha> = {}): Ficha {
  n++;
  return {
    id: `f${n}`,
    col,
    position: n,
    title: `Ficha ${n}`,
    notes: "",
    tagId: null,
    recId: null,
    dueOn: null,
    prevCol: null,
    doneAt: col === "done" ? `${HOY}T15:00:00Z` : null,
    doneOn: col === "done" ? HOY : null,
    sinceOn: HOY,
    sentBy: null,
    sentAt: null,
    isNew: false,
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
    ...o,
  };
}
const ctx = { hoy: HOY, zona: ZONA, dejadas: new Set<string>(), nombre };
const plan = (fichas: string[], o: Partial<PlanDelDia> = {}): PlanDelDia => ({
  dia: HOY,
  abierto: true,
  empezado: true,
  cerrado: false,
  fichas,
  planeadas: null,
  cerradas: null,
  ...o,
});

describe("02 · 8. Empezar el día", () => {
  it("4 fichas en Hoy, n = 3 → 4 marcadas, 0 sugerencias premarcadas, «Empezar mi día con 4»", () => {
    const tablero = [f("doing"), f("doing"), f("doing"), f("doing"), f("todo"), f("todo", { dueOn: HOY })];
    const p = proponerDia(tablero, ctx, null);
    expect(p.n).toBe(3);
    expect(p.enHoy).toHaveLength(4);
    expect(p.marcadas.size).toBe(4);
    expect(p.sugeridas.filter((s) => p.marcadas.has(s.ficha.id))).toHaveLength(0);
    expect(botonEmpezar(p.marcadas.size).texto).toBe("Empezar mi día con 4");
  });

  it("«Ya traes en Hoy» va por puntaje: lo que dejaste para hoy primero, luego lo que vence", () => {
    const [a, b, dejada, venceHoy] = [f("doing"), f("doing"), f("doing"), f("doing", { dueOn: HOY })];
    const p = proponerDia([a, b, dejada, venceHoy], { ...ctx, dejadas: new Set([dejada.id]) }, null);
    expect(p.enHoy.map((c) => c.ficha.id)).toEqual([dejada.id, venceHoy.id, a.id, b.id]);
  });

  it("1 ficha en Hoy, n = 3 → se premarcan las 2 sugerencias de mayor puntaje", () => {
    const vencida = f("todo", { dueOn: "2026-11-30" });
    const venceHoy = f("todo", { dueOn: HOY });
    const estancada = f("todo", { sinceOn: "2026-11-20" });
    const tablero = [f("doing"), estancada, vencida, venceHoy, f("todo")];
    const p = proponerDia(tablero, ctx, null);
    expect(p.sugeridas.map((s) => [s.ficha.id, s.puntaje, s.motivo])).toEqual([
      [vencida.id, 90, "Venció ayer"],
      [venceHoy.id, 80, "Vence hoy"],
      [estancada.id, 55, "11 días sin moverse"],
    ]);
    expect([...p.marcadas].sort()).toEqual([tablero[0].id, vencida.id, venceHoy.id].sort());
    expect(p.otras.map((o) => o.motivo)).toEqual(["Por hacer"]);
  });

  it("puntajes: dejada para hoy, de Recibidos, atorada, sin moverse, vence mañana; las de Hecho no participan", () => {
    const dejada = f("todo");
    const recibida = f("inbox", { sentBy: "ana", sentAt: "2026-11-30T16:00:00Z" });
    const atorada = f("review", { sinceOn: "2026-11-27" });
    const quieta = f("todo", { sinceOn: "2026-11-23" });
    const manana = f("todo", { dueOn: "2026-12-02" });
    const hecha = f("done");
    const p = proponerDia([dejada, recibida, atorada, quieta, manana, hecha], { ...ctx, dejadas: new Set([dejada.id]) }, null);
    const motivos = [...p.sugeridas, ...p.otras].map((c) => [c.puntaje, c.motivo]);
    expect(motivos).toEqual([
      [100, "Lo dejaste para hoy"],
      [70, "Te lo envió Ana ayer"],
      [60, "4 días en En revisión"],
      [55, "8 días sin moverse"],
      [30, "Vence mañana"],
    ]);
  });

  it("número objetivo: ayer planeó 4 y cerró 1 → 2; planeó 3 y cerró 3 → 3; siempre entre 1 y 5", () => {
    expect(numeroObjetivo({ planeadas: 4, cerradas: 1 })).toBe(2);
    expect(numeroObjetivo({ planeadas: 3, cerradas: 3 })).toBe(3);
    expect(numeroObjetivo({ planeadas: 7, cerradas: 7 })).toBe(5);
    expect(numeroObjetivo({ planeadas: 6, cerradas: 5 })).toBe(5);
    expect(numeroObjetivo(null)).toBe(3);
  });

  it("botón: cero marcadas lo deshabilita; más de 5 avisa", () => {
    expect(botonEmpezar(0)).toEqual({ texto: "Elige al menos uno", activo: false, aviso: "" });
    expect(botonEmpezar(6).aviso).toBe("Más de 5 suele ser demasiado para un solo día.");
  });

  // «Empezar mi día» ya no se abre solo: lo abre el botón del home (paquete 2, §18).
  it("el aviso de plan listo", () => {
    expect(avisoPlanListo(4, 1)).toBe("Plan listo: 4 para hoy · 1 regresó a Por hacer");
  });
});

describe("02 · 9. Cómo cuenta el día", () => {
  it("plan de 4: una terminada y a otra le subió el avance → 2/4", () => {
    const [a, b, c, d] = [f("done"), f("doing", { progress: 40, progressOn: HOY }), f("doing"), f("doing")];
    const conteo = contarDia([a, b, c, d], plan([a.id, b.id, c.id, d.id]), HOY);
    expect(anilloHoy(conteo).valor).toBe("2/4");
  });
  it("plan de 4: terminó 4 del plan y 1 que no estaba → 4/4 y 1 fuera del plan", () => {
    const delPlan = [f("done"), f("done"), f("done"), f("done")];
    const fuera = f("done");
    const conteo = contarDia([...delPlan, fuera], plan(delPlan.map((x) => x.id)), HOY);
    expect(anilloHoy(conteo).valor).toBe("4/4");
    expect(conteo.fuera).toBe(1);
  });
  it("sin plan: cuántas terminaste hoy", () => {
    const conteo = contarDia([f("done"), f("done", { doneOn: "2026-11-30" }), f("todo")], null, HOY);
    expect(anilloHoy(conteo)).toMatchObject({ valor: "1" });
  });
});

describe("02 · 10. Cerrar el día y pie de página", () => {
  const conPlan = () => {
    const fichas = [f("doing"), f("doing"), f("doing"), f("doing")];
    return { fichas, p: plan(fichas.map((x) => x.id)) };
  };
  it("día empezado: 16:59 → solo el reloj; 17:00 → «Cerrar mi día»", () => {
    const { fichas, p } = conPlan();
    const c = contarDia(fichas, p, HOY);
    expect(estadoDelPie(p, HOY, c, 16 * 60 + 59)).toEqual({ tipo: "reloj" });
    expect(estadoDelPie(p, HOY, c, 17 * 60)).toEqual({ tipo: "cerrar" });
  });
  it("día sin empezar, 20:00 → «Empezar mi día», nunca «Cerrar mi día»", () => {
    const fichas = [f("todo")];
    expect(estadoDelPie(null, HOY, contarDia(fichas, null, HOY), 20 * 60)).toEqual({ tipo: "empezar" });
  });
  it("cerrado: «Día cerrado · 2 de 4»; sin pendientes: «Todo hecho» o «Sin pendientes»", () => {
    const fichas = [f("done")];
    expect(estadoDelPie(plan([], { cerrado: true, planeadas: 4, cerradas: 2 }), HOY, contarDia(fichas, null, HOY), 600)).toEqual({
      tipo: "cerrado",
      texto: "Día cerrado · 2 de 4",
    });
    expect(estadoDelPie(null, HOY, contarDia(fichas, null, HOY), 600)).toEqual({ tipo: "vacio", texto: "Todo hecho" });
    expect(estadoDelPie(null, HOY, contarDia([], null, HOY), 600)).toEqual({ tipo: "vacio", texto: "Sin pendientes" });
  });
  it("plan de 4, cerró 1 → «Planeaste 4 y cerraste 1. Mañana elige 2…»; marcador y línea", () => {
    const fichas = [f("done"), f("doing"), f("doing"), f("doing")];
    const c = contarDia(fichas, plan(fichas.map((x) => x.id)), HOY);
    expect(lineaDeCierre(c)).toBe("Día a medias: 1 de 4. Mañana planea menos o arranca por lo rápido.");
    expect(marcadorDeCierre(c)).toEqual({ numero: "1 de 4", detalle: "de tu plan" });
    expect(consejos(fichas, c, { hoy: HOY, zona: ZONA, racha: 0, enviados: [], nombre })[0]).toBe(
      "Planeaste 4 y cerraste 1. Mañana elige 2: pesa más cerrar todo lo planeado que planear mucho.",
    );
  });
  it("consejos en orden y máximo 3: plan, atorada, Recibidos, fuera del plan, racha", () => {
    const atorada = f("doing", { title: "Onboarding", sinceOn: "2026-11-25" });
    const fichas = [f("done"), f("done"), atorada, f("inbox", { sentBy: "ana" }), f("done")];
    const c = contarDia(fichas, plan([fichas[0].id, fichas[1].id, atorada.id]), HOY);
    const lista = consejos(fichas, c, { hoy: HOY, zona: ZONA, racha: 4, enviados: [], nombre });
    expect(lista).toEqual([
      "Te quedaste a 1 de cerrar el plan. Mañana empieza por lo que quedó, antes que cualquier otra cosa.",
      '"Onboarding" lleva 6 días en tu Hoy. Pártelo en un paso que sí puedas cerrar mañana.',
      "Tienes 1 en Recibidos sin acomodar. Decide temprano: lo haces, lo agendas o lo regresas.",
    ]);
  });
  it("todo cerrado: «súbele a N+1», sin esa parte si ya eran 5", () => {
    const cinco = [f("done"), f("done"), f("done"), f("done"), f("done")];
    expect(consejos(cinco, contarDia(cinco, plan(cinco.map((x) => x.id)), HOY), { hoy: HOY, zona: ZONA, racha: 0, enviados: [], nombre })[0]).toBe(
      "Cerraste todo lo que te propusiste. Mañana repite la dosis.",
    );
  });
});

describe("02 · 11. Racha", () => {
  it("actividad jueves, viernes y lunes; hoy martes sin actividad → 3", () => {
    expect(calcularRacha(new Set(["2026-11-26", "2026-11-27", "2026-11-30"]), HOY).dias).toBe(3);
  });
  it("actividad lunes y miércoles, martes no → el miércoles la racha es 1", () => {
    expect(calcularRacha(new Set(["2026-11-30", "2026-12-02"]), "2026-12-02").dias).toBe(1);
  });
  it("viernes con actividad, fin de semana sin nada, lunes con actividad → 2", () => {
    expect(calcularRacha(new Set(["2026-11-27", "2026-11-30"]), "2026-11-30").dias).toBe(2);
  });
  it("racha 7 → roja y los 5 puntitos encendidos", () => {
    const siete = new Set(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-30", "2026-12-01"]);
    const r = calcularRacha(siete, HOY);
    expect(r.dias).toBe(7);
    expect(r.roja).toBe(true);
    expect(r.semana.every((p) => p.encendido)).toBe(true);
    expect(r.semana.map((p) => p.hoy)).toEqual([false, true, false, false, false]);
  });
});

describe("02 · 12. Celebraciones", () => {
  const conteo = (o: Partial<ReturnType<typeof contarDia>>) => ({
    conPlan: true,
    planeadas: 3,
    cerradas: 2,
    hechasHoy: 2,
    fuera: 0,
    pendientes: 3,
    total: 6,
    ...o,
  });
  it("terminar la última del plan → «Plan de hoy cumplido» (grande); una cualquiera → chico", () => {
    expect(celebracion({ conteo: conteo({}), racha: 1 }, { conteo: conteo({ cerradas: 3 }), racha: 1 }, true)).toEqual({
      grande: true,
      texto: "Plan de hoy cumplido",
    });
    expect(celebracion({ conteo: conteo({ cerradas: 1 }), racha: 1 }, { conteo: conteo({}), racha: 1 }, true)).toEqual({
      grande: false,
      texto: "Marcado como hecho",
    });
  });
  it("tablero sin pendientes → «Todo hecho. Tablero limpio.»; racha a 5 por primera vez → «5 días en racha»", () => {
    expect(celebracion({ conteo: conteo({}), racha: 1 }, { conteo: conteo({ conPlan: false, pendientes: 0 }), racha: 1 }, true)?.texto).toBe(
      "Todo hecho. Tablero limpio.",
    );
    expect(celebracion({ conteo: conteo({}), racha: 4 }, { conteo: conteo({}), racha: 5 }, true)?.texto).toBe("5 días en racha");
  });
});

describe("02 · 13. Concentración", () => {
  const aviso = (tipo: Aviso["tipo"], i: number): Aviso => ({ id: `${i}`, tipo, fichaId: "x", actor: "ana", texto: null, aCol: null, at: "2026-12-01T10:00:00Z", titulo: "T" });
  it("4 avisos normales y 1 toque → en concentración muestra 1; al salir, 5", () => {
    const avisos = [aviso("new", 1), aviso("done", 2), aviso("reply", 3), aviso("status", 4), aviso("nudge", 5)];
    const dentro = avisosEnConcentracion(avisos, true);
    expect(dentro.visibles.map((a) => a.tipo)).toEqual(["nudge"]);
    expect(dentro.esperan).toBe(4);
    expect(textoEsperan(4)).toBe("En concentración solo pasan los toques. 4 avisos te esperan al salir.");
    expect(avisosEnConcentracion(avisos, false).visibles).toHaveLength(5);
  });
});

describe("02 · 8. Al confirmar el plan", () => {
  it("de Recibidos brinca al final de Hoy sin marca de nueva; lo desmarcado de Hoy regresa arriba de Por hacer; En revisión se queda", () => {
    const h1 = f("doing", { position: 1 });
    const h2 = f("doing", { position: 2 });
    const t1 = f("todo", { position: 1 });
    const r1 = f("inbox", { sentBy: "ana", isNew: true });
    const v1 = f("review");
    const { fichas, aHoy, regresaron } = aplicarPlan([h1, h2, t1, r1, v1], [h1.id, r1.id, v1.id], HOY);
    const por = new Map(fichas.map((x) => [x.id, x]));
    expect(aHoy).toBe(1);
    expect(regresaron).toBe(1);
    expect(por.get(r1.id)).toMatchObject({ col: "doing", isNew: false, sinceOn: HOY });
    expect(por.get(r1.id)!.position).toBeGreaterThan(por.get(h1.id)!.position);
    expect(por.get(h2.id)).toMatchObject({ col: "todo" });
    expect(por.get(h2.id)!.position).toBeLessThan(por.get(t1.id)!.position);
    expect(por.get(v1.id)!.col).toBe("review");
  });
});

// Paquete 1, punto 14 (docs/02, sección 21).
describe("02 · 21. Cierre del día y cuenta (paquete 1, punto 14)", () => {
  const AYER = "2026-11-30";
  const conteo = (planeadas: number, cerradas: number) => ({ conPlan: planeadas > 0, planeadas, cerradas });

  it("una ficha del plan cuenta si está en Hecho, si su avance subió hoy o si hoy pasó a En revisión", () => {
    expect(cuentaParaElDia(f("done"), HOY)).toBe(true);
    expect(cuentaParaElDia(f("doing", { progress: 40, progressOn: HOY }), HOY)).toBe(true);
    expect(cuentaParaElDia(f("review", { sinceOn: HOY }), HOY)).toBe(true);
    expect(cuentaParaElDia(f("review", { sinceOn: AYER }), HOY)).toBe(false);
    expect(cuentaParaElDia(f("doing", { progress: 40, progressOn: AYER }), HOY)).toBe(false);
    expect(cuentaParaElDia(f("doing", { sinceOn: HOY }), HOY)).toBe(false);
    expect(cuentaParaElDia(f("todo"), HOY)).toBe(false);
  });

  it("el anillo cuenta lo que hoy pasó a En revisión: plan de 4 con una hecha, una avanzada y una a revisión → 3/4", () => {
    const fichas = [
      f("done", { id: "a" }),
      f("doing", { id: "b", progress: 50, progressOn: HOY }),
      f("review", { id: "c", sinceOn: HOY }),
      f("doing", { id: "d" }),
      f("review", { id: "e", sinceOn: AYER }),
    ];
    const c = contarDia(fichas, plan(["a", "b", "c", "d"]), HOY);
    expect(c.cerradas).toBe(3);
    expect(c.planeadas).toBe(4);
    expect(contarDia(fichas, plan(["d", "e"]), HOY).cerradas).toBe(0);
  });

  it("el veredicto: todo, 60 % o más, algo, nada", () => {
    expect(veredictoDeCierre(conteo(4, 4))).toBe("Día redondo: cerraste todo lo que te propusiste.");
    expect(veredictoDeCierre(conteo(5, 3))).toBe("Buen día: 3 de 5. Decide abajo qué haces con lo que faltó.");
    expect(veredictoDeCierre(conteo(4, 3))).toBe("Buen día: 3 de 4. Decide abajo qué haces con lo que faltó.");
    expect(veredictoDeCierre(conteo(4, 2))).toBe("Día a medias: 2 de 4. Mañana planea menos o arranca por lo rápido.");
    expect(veredictoDeCierre(conteo(5, 1))).toBe("Día a medias: 1 de 5. Mañana planea menos o arranca por lo rápido.");
    expect(veredictoDeCierre(conteo(3, 0))).toBe("Hoy no salió nada del plan. Un día pasa; que no se vuelva costumbre.");
  });

  it("la racha al cerrar: nada con menos de 3; 3 y 4 dicen cuánto falta; 5 y 6, en rojo; 7 o más, en llamas", () => {
    expect(rachaAlCerrar(0)).toBe("");
    expect(rachaAlCerrar(2)).toBe("");
    expect(rachaAlCerrar(3)).toBe("Te faltan 2 días para la racha de 5.");
    expect(rachaAlCerrar(4)).toBe("Te falta 1 día para la racha de 5.");
    expect(rachaAlCerrar(5)).toBe("Racha de 5 días: ya estás en rojo, no la sueltes.");
    expect(rachaAlCerrar(6)).toBe("Racha de 6 días: ya estás en rojo, no la sueltes.");
    expect(rachaAlCerrar(7)).toBe("Llevas 7 días seguidos: estás en llamas.");
    expect(rachaAlCerrar(12)).toBe("Llevas 12 días seguidos: estás en llamas.");
  });

  it("el mensaje completo: veredicto y racha juntos", () => {
    expect(lineaDeCierre(conteo(4, 4), 5)).toBe("Día redondo: cerraste todo lo que te propusiste. Racha de 5 días: ya estás en rojo, no la sueltes.");
    expect(lineaDeCierre(conteo(4, 0), 1)).toBe("Hoy no salió nada del plan. Un día pasa; que no se vuelva costumbre.");
  });

  it("ritmo: plan de 4, a las 13:00 tocan 2; con 1 vas atrás, con 2 no", () => {
    expect(ritmo(conteo(4, 1), false, 13 * 60)).toEqual({ atras: true });
    expect(ritmo(conteo(4, 2), false, 13 * 60)).toEqual({ atras: false });
    // A las 10:59 todavía no toca ninguna (4 × 119/480 = 0.99).
    expect(ritmo(conteo(4, 0), false, 10 * 60 + 59)).toEqual({ atras: false });
    expect(ritmo(conteo(4, 0), false, 11 * 60)).toEqual({ atras: true });
  });

  it("ritmo: no se dice nada sin plan, con el día cerrado, antes de las 9:00, desde las 17:00 o con el plan cumplido", () => {
    expect(ritmo(conteo(0, 0), false, 13 * 60)).toBeNull();
    expect(ritmo(conteo(4, 1), true, 13 * 60)).toBeNull();
    expect(ritmo(conteo(4, 0), false, 8 * 60 + 59)).toBeNull();
    expect(ritmo(conteo(4, 0), false, 17 * 60)).toBeNull();
    expect(ritmo(conteo(4, 4), false, 13 * 60)).toBeNull();
  });

  it("los cortes: a las 12:00 y a las 15:00, durante la hora que sigue, una vez cada uno", () => {
    expect(corteQueToca(11 * 60 + 59, [])).toBeNull();
    expect(corteQueToca(12 * 60, [])).toEqual({ minuto: 720, nombre: "mediodía" });
    expect(corteQueToca(12 * 60 + 59, [])).toEqual({ minuto: 720, nombre: "mediodía" });
    expect(corteQueToca(13 * 60, [])).toBeNull();
    expect(corteQueToca(12 * 60 + 5, [720])).toBeNull();
    expect(corteQueToca(15 * 60 + 10, [720])).toEqual({ minuto: 900, nombre: "las 3" });
    expect(corteQueToca(15 * 60 + 10, [720, 900])).toBeNull();
  });

  it("el aviso del corte: ir atrás dice solo «Vas atrás.»; con el plan cumplido, nada", () => {
    expect(avisoDeCorte("mediodía", conteo(4, 0), false, 12 * 60)).toBe("Corte de mediodía: llevas 0 de 4. Vas atrás.");
    expect(avisoDeCorte("mediodía", conteo(4, 2), false, 12 * 60)).toBe("Corte de mediodía: llevas 2 de 4. Vas bien.");
    expect(avisoDeCorte("las 3", conteo(4, 2), false, 15 * 60)).toBe("Corte de las 3: llevas 2 de 4. Vas atrás.");
    expect(avisoDeCorte("las 3", conteo(4, 4), false, 15 * 60)).toBeNull();
    expect(avisoDeCorte("las 3", conteo(0, 0), false, 15 * 60)).toBeNull();
  });

  // «Adelantar algo» está apagado (decisión 145): con el plan cumplido, el pie se queda en el reloj.
  it("el pie: con el plan cumplido antes de las 17:00, solo el reloj; a las 17:00, «cerrar»", () => {
    const hechas = [f("done", { id: "a" }), f("review", { id: "b", sinceOn: HOY }), f("todo", { id: "z" })];
    const p = plan(["a", "b"]);
    const c = contarDia(hechas, p, HOY);
    const antes = { tipo: ADELANTAR_ACTIVO ? "adelantar" : "reloj" };
    expect(estadoDelPie(p, HOY, c, 11 * 60)).toEqual(antes);
    expect(estadoDelPie(p, HOY, c, 16 * 60 + 59)).toEqual(antes);
    expect(estadoDelPie(p, HOY, c, 17 * 60)).toEqual({ tipo: "cerrar" });
    const falta = [f("done", { id: "a" }), f("doing", { id: "b" })];
    expect(estadoDelPie(p, HOY, contarDia(falta, p, HOY), 11 * 60)).toEqual({ tipo: "reloj" });
  });

  it("al adelantar: lo elegido, más lo del plan que ya se cerró o está en revisión; lo de Hoy desmarcado sale", () => {
    const fichas = [f("done", { id: "a" }), f("review", { id: "b" }), f("doing", { id: "c" }), f("doing", { id: "d" }), f("todo", { id: "n" })];
    expect(planAlAdelantar(["a", "b", "c", "d"], ["c", "n"], fichas)).toEqual(["c", "n", "a", "b"]);
  });

  it("la propuesta al adelantar no premarca nada nuevo: solo lo que ya está en Hoy", () => {
    const fichas = [f("doing", { id: "h" }), f("todo", { id: "t", dueOn: HOY }), f("inbox", { id: "r", sentBy: "ana" })];
    const normal = proponerDia(fichas, ctx, null);
    const adelantar = proponerDia(fichas, ctx, null, true);
    expect(normal.marcadas.size).toBeGreaterThan(1);
    expect([...adelantar.marcadas]).toEqual(["h"]);
    expect(botonEmpezar(2, true).texto).toBe("Agregar a mi día");
    expect(botonEmpezar(0, true).texto).toBe("Elige al menos uno");
  });
});

describe("Pulido · «Cómo vas» (docs/02, sección 23)", () => {
  const base = { conPlan: true, planeadas: 5, cerradas: 3, hechasHoy: 3, fuera: 0, pendientes: 6, total: 9 };
  it("con plan: «3 de 5 hoy» y el anillo al 60 %", () => {
    expect(comoVas(base, 4)).toEqual({ fraccion: 0.6, hoy: "3 de 5 hoy", racha: "Racha de 4 días" });
  });
  it("sin plan cuenta lo hecho hoy, en singular y plural; la racha de un día va en singular", () => {
    expect(comoVas({ ...base, conPlan: false, hechasHoy: 1 }, 1)).toMatchObject({ hoy: "1 hecho hoy", racha: "Racha de 1 día" });
    expect(comoVas({ ...base, conPlan: false, hechasHoy: 0 }, 0)).toMatchObject({ fraccion: 0, hoy: "0 hechos hoy", racha: "Racha de 0 días" });
  });
  it("el anillo nunca pasa de lleno", () => {
    expect(comoVas({ ...base, conPlan: false, hechasHoy: 9 }, 2).fraccion).toBe(1);
  });
});
