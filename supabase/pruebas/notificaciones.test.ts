// Notificaciones del sistema (docs/02, sección 42) contra 20261229120000_notificaciones.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let lu: string;
let ana: string;

const LLAVE = "B".repeat(87);
const equipo = (n: string) => `https://web.push.apple.com/${n}`;
const prender = (uid: string | null, dir: string) =>
  consultarComo(db, uid, "select public.recibir_notificaciones($1, $2, $3)", [dir, LLAVE, "A".repeat(22)]);
interface Fila { endpoint: string; clase: string; quien: string; persona_id: string; ficha_id: string | null; titulo: string | null; texto: string | null }
const recoger = (uid: string | null) => consultarComo<Fila>(db, uid, "select * from public.recoger_notificaciones()");
const ficha = async (dueno: string) =>
  (await db.query<{ id: string }>("insert into public.tasks (workspace_id, owner_id, created_by, title, col, position, since_on) select workspace_id, id, id, 'Contrato', 'todo', 0, public.hoy() from public.users where id = $1 returning id", [dueno])).rows[0].id;
const enviar = (de: string, id: string, a: string, ok = false) => consultarComo(db, de, "select public.enviar_ficha($1, $2, $3)", [id, a, ok]);

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu Pech" });
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
});
beforeEach(async () => {
  await db.exec("delete from public.push_queue; delete from public.push_devices");
});

describe("Notificaciones", () => {
  it("un mensaje sale una vez a cada equipo de quien lo recibe, y solo lo recoge quien lo mandó", async () => {
    await prender(lu, equipo("mac"));
    await prender(lu, equipo("iphone"));
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    expect(await recoger(ana)).toEqual([]);
    const filas = await recoger(eyder);
    expect(filas.map((f) => f.endpoint).sort()).toEqual([equipo("iphone"), equipo("mac")]);
    expect(filas[0]).toMatchObject({ clase: "mensaje", quien: "Eyder Carrillo", persona_id: eyder, ficha_id: null, texto: "Hola" });
    expect(await recoger(eyder)).toEqual([]);
  });

  it("quien no las prendió no recibe, ni deja nada pendiente", async () => {
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    expect((await db.query("select 1 from public.push_queue")).rows).toEqual([]);
  });

  it("avisa de algo nuevo, de lo que urge, del visto bueno y de lo que regresó; no de cada movimiento", async () => {
    await prender(lu, equipo("lu"));
    await prender(eyder, equipo("eyder"));
    const id = await ficha(eyder);
    await enviar(eyder, id, lu, true);
    expect((await recoger(eyder)).map((f) => [f.endpoint, f.clase, f.titulo])).toEqual([[equipo("lu"), "nuevo", "Contrato"]]);

    await consultarComo(db, lu, "update public.tasks set col = 'doing' where id = $1", [id]);
    expect(await recoger(lu)).toEqual([]);

    await consultarComo(db, eyder, "select public.dar_toque($1)", [id]);
    expect((await recoger(eyder)).map((f) => f.clase)).toEqual(["urge"]);

    await consultarComo(db, lu, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [id]);
    expect((await recoger(lu)).map((f) => [f.endpoint, f.clase])).toEqual([[equipo("eyder"), "visto"]]);

    await consultarComo(db, eyder, "select public.regresar_ficha($1, 'Falta la firma')", [id]);
    expect((await recoger(eyder)).map((f) => [f.clase, f.texto, f.ficha_id])).toEqual([["mensaje", "Falta la firma", id]]);
  });

  it("terminar algo que no pide visto bueno no suena; pedirlo después, sí, y marcar leído no", async () => {
    await prender(eyder, equipo("eyder"));
    const id = await ficha(eyder);
    await enviar(eyder, id, lu);
    await recoger(eyder);
    await consultarComo(db, lu, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [id]);
    expect(await recoger(lu)).toEqual([]);
    await consultarComo(db, lu, "select public.pedir_visto_bueno($1)", [id]);
    expect((await recoger(lu)).map((f) => f.clase)).toEqual(["visto"]);
    await consultarComo(db, eyder, "update public.notifications set read_at = now() where task_id = $1", [id]);
    expect((await db.query("select 1 from public.push_queue")).rows).toEqual([]);
  });

  it("regresar algo propio de la otra persona sí suena", async () => {
    await prender(lu, equipo("lu"));
    const id = await ficha(lu);
    await consultarComo(db, lu, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [id]);
    await consultarComo(db, lu, "select public.pedir_visto_bueno($1, $2)", [id, eyder]);
    await consultarComo(db, eyder, "select public.regresar_ficha($1, 'Falta el total')", [id]);
    expect((await recoger(eyder)).map((f) => [f.clase, f.texto])).toEqual([["regreso", "Falta el total"]]);
  });

  it("lo de hace más de 10 minutos ya no se manda y no se queda guardado", async () => {
    await prender(lu, equipo("lu"));
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    await db.exec("update public.push_queue set created_at = now() - interval '11 minutes'");
    expect(await recoger(eyder)).toEqual([]);
    expect((await db.query("select 1 from public.push_queue")).rows).toEqual([]);
  });

  it("el equipo es de quien entró al último, y se puede apagar", async () => {
    await prender(lu, equipo("mac"));
    await prender(ana, equipo("mac"));
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    expect(await recoger(eyder)).toEqual([]);
    await consultarComo(db, ana, "select public.olvidar_equipo($1)", [equipo("mac")]);
    expect((await db.query("select 1 from public.push_devices")).rows).toEqual([]);
  });

  it("solo direcciones de servicios conocidos, y a lo mucho 10 equipos", async () => {
    for (const mala of ["http://web.push.apple.com/x", "https://127.0.0.1/x", "https://malo.com/push.apple.com/", "https://fcm.googleapis.com.malo.com/x"])
      await expect(prender(lu, mala)).rejects.toThrow(/check constraint/);
    for (let i = 0; i < 12; i++) await prender(lu, `https://fcm.googleapis.com/fcm/send/${i}`);
    expect((await db.query("select 1 from public.push_devices")).rows).toHaveLength(10);
  });

  it("nadie lee las tablas, y sin sesión no se puede nada", async () => {
    await expect(consultarComo(db, lu, "select * from public.push_devices")).rejects.toThrow(/permission denied/);
    await expect(consultarComo(db, lu, "select * from public.push_queue")).rejects.toThrow(/permission denied/);
    await expect(prender(null, equipo("x"))).rejects.toThrow(/permission denied/);
    await expect(recoger(null)).rejects.toThrow(/permission denied/);
  });
});
