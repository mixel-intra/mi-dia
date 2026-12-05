// Fase 6: empezar y cerrar el día y la actividad de la racha (docs/02, secciones 8 a 11) contra
// la migración 20261202020608_el_dia.sql, en PGlite. Para probar la hora de cierre sin falsear el
// reloj, a la cuenta se le pone una zona donde ahora mismo son las 10 o las 18.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { crear } from "../../src/lib/tablero/reglas";
import type { ColumnaId } from "../../src/lib/tablero/tipos";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let david: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
});

/** Una zona fija (Etc/GMT±N) donde ahora mismo es la hora `h` local. */
function zonaALas(h: number): string {
  let n = h - new Date().getUTCHours();
  if (n < -12) n += 24;
  if (n > 14) n -= 24;
  return n === 0 ? "Etc/GMT" : n > 0 ? `Etc/GMT-${n}` : `Etc/GMT+${-n}`;
}

async function ponerHora(h: number) {
  await db.query("update public.users set timezone = $1 where id = $2", [zonaALas(h), eyder]);
}

async function hoyDe(uid: string): Promise<string> {
  return (await consultarComo<{ hoy: string }>(db, uid, "select public.hoy()::text as hoy"))[0].hoy;
}

/** Tablero limpio para cada prueba. */
beforeEach(async () => {
  await db.query("delete from public.tasks");
  await db.query("delete from public.day_plans");
  await db.query("delete from public.activity_days");
  await ponerHora(10);
});

async function ficha(uid: string, col: ColumnaId, titulo: string): Promise<string> {
  const f = crear([], { id: randomUUID(), col: col === "inbox" ? "todo" : col, title: titulo }, relojDe("America/Merida"))!.despues[0];
  const hoy = await hoyDe(uid);
  const datos: Record<string, unknown> = {
    id: f.id,
    owner_id: uid,
    created_by: uid,
    ...filaEditable(f),
    since_on: hoy,
    ...(f.col === "done" ? { done_on: hoy } : {}),
  };
  const columnas = Object.keys(datos);
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (workspace_id, ${columnas.join(", ")})
     select workspace_id, ${columnas.map((_, i) => `$${i + 1}`).join(", ")} from public.users where id = $${columnas.length + 1}`,
    [...Object.values(datos), uid],
  );
  return f.id;
}

async function recibida(de: string, para: string, titulo: string): Promise<string> {
  const id = await ficha(de, "todo", titulo);
  await consultarComo(db, de, "select public.enviar_ficha($1, $2)", [id, para]);
  return id;
}

const columnas = async (uid: string) =>
  Object.fromEntries(
    (await consultarComo<{ id: string; col: string; is_new: boolean }>(db, uid, "select id, col, is_new from public.tasks")).map((f) => [f.id, f]),
  );
const empezar = (uid: string, ids: string[]) =>
  consultarComo<{ r: { planeadas: number; a_hoy: number; regresaron: number } }>(db, uid, "select public.empezar_dia($1::uuid[]) as r", [ids]);
const cerrar = (uid: string, manana: string[]) =>
  consultarComo<{ r: { planeadas: number; cerradas: number; fuera: number } }>(db, uid, "select public.cerrar_dia($1::uuid[]) as r", [manana]);

describe("02 · 8. Empezar el día", () => {
  it("marcar una de Recibidos → queda al final de Hoy, sin marca de nueva; desmarcar una de Hoy → regresa a Por hacer", async () => {
    const enHoy = await ficha(eyder, "doing", "Flujo de WhatsApp");
    const desmarcada = await ficha(eyder, "doing", "Creativos de diciembre");
    const deRecibidos = await recibida(david, eyder, "Revisar la propuesta");
    const [{ r }] = await empezar(eyder, [enHoy, deRecibidos]);
    expect(r).toEqual({ planeadas: 2, a_hoy: 1, regresaron: 1 });
    const t = await columnas(eyder);
    expect(t[deRecibidos]).toMatchObject({ col: "doing", is_new: false });
    expect(t[desmarcada].col).toBe("todo");
    expect(t[enHoy].col).toBe("doing");
    const orden = await consultarComo<{ id: string }>(db, eyder, "select id from public.tasks where col = 'doing' order by position");
    expect(orden.map((f) => f.id)).toEqual([enHoy, deRecibidos]); // brinca al final
  });

  it("lo elegido de En revisión se queda ahí, en el plan", async () => {
    const enRevision = await ficha(eyder, "review", "Contrato de iguala");
    await empezar(eyder, [enRevision]);
    expect((await columnas(eyder))[enRevision].col).toBe("review");
    const items = await consultarComo<{ task_id: string }>(db, eyder, "select task_id from public.day_plan_items");
    expect(items.map((i) => i.task_id)).toEqual([enRevision]);
  });

  it("una vez al día; vacío, ajeno o en Hecho no se puede", async () => {
    const a = await ficha(eyder, "todo", "A");
    await expect(empezar(eyder, [])).rejects.toThrow(/Elige al menos uno/);
    const deDavid = await ficha(david, "todo", "De David");
    await expect(empezar(eyder, [deDavid])).rejects.toThrow(/No existe/);
    const hecha = await ficha(eyder, "done", "Hecha");
    await expect(empezar(eyder, [hecha])).rejects.toThrow(/No existe/);
    await empezar(eyder, [a]);
    await expect(empezar(eyder, [a])).rejects.toThrow(/Ya empezaste/);
  });

  it("«Ahora no» deja registrado que hoy ya se abrió, sin plan empezado", async () => {
    await consultarComo(db, eyder, "select public.posponer_dia()");
    const [p] = await consultarComo<{ prompted: boolean; started: boolean }>(
      db,
      eyder,
      "select prompted_at is not null as prompted, started_at is not null as started from public.day_plans",
    );
    expect(p).toEqual({ prompted: true, started: false });
    // y luego todavía puede empezar
    const a = await ficha(eyder, "todo", "A");
    await empezar(eyder, [a]);
  });
});

describe("02 · 10. Cerrar el día", () => {
  it("antes de las 17:00 no se puede cerrar; sin empezar, tampoco", async () => {
    await ponerHora(18);
    await expect(cerrar(eyder, [])).rejects.toThrow(/No hay un día empezado/);
    await ponerHora(10);
    const a = await ficha(eyder, "doing", "A");
    await empezar(eyder, [a]);
    await expect(cerrar(eyder, [])).rejects.toThrow(/17:00/);
  });

  it("plan de 4: una hecha, una avanzada, una a «Mañana», una a «Después», y una fuera del plan", async () => {
    await ponerHora(18);
    const [hecha, avanzada, manana, despues] = [
      await ficha(eyder, "doing", "Hecha"),
      await ficha(eyder, "doing", "Avanzada"),
      await ficha(eyder, "doing", "Mañana"),
      await ficha(eyder, "doing", "Después"),
    ];
    const fuera = await ficha(eyder, "todo", "Fuera del plan");
    await empezar(eyder, [hecha, avanzada, manana, despues]);
    const hoy = await hoyDe(eyder);
    await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now(), done_on = $2 where id = $1", [hecha, hoy]);
    await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now(), done_on = $2 where id = $1", [fuera, hoy]);
    await consultarComo(db, eyder, "select * from public.cambiar_avance($1, 40)", [avanzada]);

    const [{ r }] = await cerrar(eyder, [manana]);
    expect(r).toEqual({ planeadas: 4, cerradas: 2, fuera: 1 });
    const items = Object.fromEntries(
      (await consultarComo<{ task_id: string; outcome: string }>(db, eyder, "select task_id, outcome from public.day_plan_items")).map((i) => [
        i.task_id,
        i.outcome,
      ]),
    );
    expect(items).toEqual({ [hecha]: "done", [avanzada]: "progressed", [manana]: "carry", [despues]: "later" });
    await expect(cerrar(eyder, [])).rejects.toThrow(/No hay un día empezado/); // no se vuelve a abrir
  });
});

describe("02 · 11. Racha: días con actividad", () => {
  it("terminar algo (moviéndolo o creándolo en Hecho) registra el día; subir el avance también", async () => {
    const hoy = await hoyDe(eyder);
    const a = await ficha(eyder, "doing", "A");
    await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now(), done_on = $2 where id = $1", [a, hoy]);
    const dias = () => consultarComo<{ d: string }>(db, eyder, "select local_day::text as d from public.activity_days");
    expect(await dias()).toEqual([{ d: hoy }]);
    await db.query("delete from public.activity_days");
    await ficha(eyder, "done", "Creada hecha");
    expect(await dias()).toEqual([{ d: hoy }]);
  });

  it("nadie ve la actividad de otro ni escribe la de otro día", async () => {
    const a = await ficha(david, "doing", "De David");
    const hoy = await hoyDe(david);
    await escribirComo(db, david, "update public.tasks set col = 'done', done_at = now(), done_on = $2 where id = $1", [a, hoy]);
    expect(await consultarComo(db, eyder, "select * from public.activity_days where user_id = $1", [david])).toEqual([]);
    await expect(
      escribirComo(db, eyder, "insert into public.activity_days (user_id, local_day) values ($1, '2020-01-01')", [eyder]),
    ).rejects.toThrow(/row-level security/);
  });
});

// Paquete 1, punto 14 (migración 20261204190733_cierre_y_cuenta.sql; docs/02, sección 21).
describe("02 · 21. Cierre del día y cuenta (paquete 1, punto 14)", () => {
  const adelantar = (uid: string, ids: string[]) =>
    consultarComo<{ r: { planeadas: number; a_hoy: number; regresaron: number } }>(db, uid, "select public.adelantar_dia($1::uuid[]) as r", [ids]);
  const delPlan = async () =>
    (await consultarComo<{ task_id: string }>(db, eyder, "select task_id from public.day_plan_items")).map((i) => i.task_id).sort();

  it("al cerrar cuenta lo que hoy pasó a En revisión; lo que ya estaba en revisión desde antes, no", async () => {
    // La hora de cierre desde el principio: cambiar de zona a media prueba puede cambiar de día.
    await ponerHora(18);
    const aRevisionHoy = await ficha(eyder, "doing", "Pasa a revisión hoy");
    const enRevisionDesdeAyer = await ficha(eyder, "review", "En revisión desde ayer");
    const sinTocar = await ficha(eyder, "doing", "Sin tocar");
    await db.query("update public.tasks set since_on = since_on - 1 where id = $1", [enRevisionDesdeAyer]);
    await empezar(eyder, [aRevisionHoy, enRevisionDesdeAyer, sinTocar]);
    const hoy = await hoyDe(eyder);
    await escribirComo(db, eyder, "update public.tasks set col = 'review', since_on = $2 where id = $1", [aRevisionHoy, hoy]);
    const [{ r }] = await cerrar(eyder, []);
    expect(r).toEqual({ planeadas: 3, cerradas: 1, fuera: 0 });
    const items = Object.fromEntries(
      (await consultarComo<{ task_id: string; outcome: string }>(db, eyder, "select task_id, outcome from public.day_plan_items")).map((i) => [i.task_id, i.outcome]),
    );
    expect(items).toEqual({ [aRevisionHoy]: "progressed", [enRevisionDesdeAyer]: "later", [sinTocar]: "later" });
  });

  it("adelantar algo: lo nuevo entra a Hoy y al plan, lo ya cerrado se queda en la cuenta", async () => {
    const hecha = await ficha(eyder, "doing", "La cerré");
    const nueva = await ficha(eyder, "todo", "Para adelantar");
    await empezar(eyder, [hecha]);
    const hoy = await hoyDe(eyder);
    await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now(), done_on = $2 where id = $1", [hecha, hoy]);
    const [{ r }] = await adelantar(eyder, [nueva]);
    expect(r).toEqual({ planeadas: 2, a_hoy: 1, regresaron: 0 });
    expect((await columnas(eyder))[nueva].col).toBe("doing");
    expect(await delPlan()).toEqual([hecha, nueva].sort());
  });

  it("adelantar algo: lo de Hoy que se desmarca regresa a Por hacer y sale del plan", async () => {
    const sigue = await ficha(eyder, "doing", "Sigue");
    const sale = await ficha(eyder, "doing", "Sale");
    const nueva = await ficha(eyder, "todo", "Nueva");
    await empezar(eyder, [sigue, sale]);
    const [{ r }] = await adelantar(eyder, [sigue, nueva]);
    expect(r).toEqual({ planeadas: 2, a_hoy: 1, regresaron: 1 });
    expect((await columnas(eyder))[sale].col).toBe("todo");
    expect(await delPlan()).toEqual([sigue, nueva].sort());
  });

  it("adelantar algo: solo con el día empezado y sin cerrar; vacío o ajeno no se puede", async () => {
    await ponerHora(18);
    const a = await ficha(eyder, "todo", "A");
    const b = await ficha(eyder, "todo", "B");
    await expect(adelantar(eyder, [a])).rejects.toThrow(/No hay un día empezado/);
    await empezar(eyder, [a]);
    await expect(adelantar(eyder, [])).rejects.toThrow(/Elige al menos uno/);
    const deDavid = await ficha(david, "todo", "De David");
    await expect(adelantar(eyder, [deDavid])).rejects.toThrow(/No existe/);
    await expect(adelantar(david, [deDavid])).rejects.toThrow(/No hay un día empezado/);
    await cerrar(eyder, []);
    await expect(adelantar(eyder, [b])).rejects.toThrow(/No hay un día empezado/);
  });
});
