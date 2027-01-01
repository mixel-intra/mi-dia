// Robots en los grupos (docs/02, sección 61) contra 20261231233000_robots.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let ana: string, luis: string, diego: string, sofia: string;
beforeAll(async () => {
  db = await crearBase();
  [ana, luis, diego, sofia] = [
    await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" }),
    await crearCuenta(db, { correo: "luis@intralabs.ai", nombre: "Luis Peña" }),
    await crearCuenta(db, { correo: "diego@intralabs.ai", nombre: "Diego Lara" }),
    await crearCuenta(db, { correo: "sofia@intralabs.ai", nombre: "Sofía Méndez" }),
  ];
  await db.query("update public.users set makes_robots = true where id = any ($1)", [[ana, sofia]]);
});

interface R { id: string; nombre: string; de: string; grupos: string[]; secreto: string | null; borrado: boolean }
interface M { grupo_id: string; autor_id: string; texto: string; sin_leer: boolean; hecho: { que: string; nombre?: string } | null }
const rpc = (uid: string | null, sql: string, p: unknown[] = []) => consultarComo(db, uid, `select ${sql}`, p);
const grupo = async (de: string, gente: string[]) => {
  const g = randomUUID();
  await rpc(de, "public.crear_grupo($1, 'Ventas', $2)", [g, gente]);
  return g;
};
const nuevoSecreto = () => (randomUUID() + randomUUID()).replace(/-/g, "");
const robot = async (de = ana, nombre = "Leads") => {
  const [id, secreto] = [randomUUID(), nuevoSecreto()];
  await rpc(de, "public.crear_robot($1, $2, '0-1-0-1-1', $3)", [id, nombre, secreto]);
  return { id, secreto };
};
const dice = async (secreto: string, ...partes: string[]) => {
  await new Promise((r) => setTimeout(r, 3));
  return consultarComo<{ endpoint: string; quien: string; grupo: string; texto: string }>(db, null, "select * from public.robot_escribe($1, $2)", [secreto, partes]);
};
const suyos = (uid: string) => consultarComo<R>(db, uid, "select * from public.mis_robots()");
const chat = async (uid: string, g: string) => (await consultarComo<M>(db, uid, "select * from public.mis_grupos_chat()")).filter((m) => m.grupo_id === g);

describe("61 · Robots", () => {
  it("solo los crea quien puede, y nadie se da el permiso", async () => {
    await expect(robot(luis)).rejects.toThrow("No puedes crear robots");
    await expect(escribirComo(db, luis, "update public.users set makes_robots = true where id = $1", [luis])).rejects.toThrow(/permission denied/);
    expect(await rpc(ana, "public.hago_robots() as si")).toEqual([{ si: true }]);
    expect(await rpc(luis, "public.hago_robots() as si")).toEqual([{ si: false }]);
  });

  it("escribe en sus grupos, en orden; todos lo ven sin leer y con su autor", async () => {
    const [g, otro, r] = [await grupo(ana, [luis, diego]), await grupo(ana, [luis, diego]), await robot()];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    await dice(r.secreto, "Uno", "Dos");
    for (const quien of [ana, luis]) {
      const l = await chat(quien, g);
      expect(l.filter((m) => !m.hecho).map((m) => [m.texto, m.autor_id, m.sin_leer])).toEqual([["Dos", r.id, true], ["Uno", r.id, true]]);
      expect(l.find((m) => m.hecho?.que === "robot")?.hecho).toEqual({ que: "robot", nombre: "Leads" });
    }
    expect((await chat(ana, otro)).filter((m) => !m.hecho)).toEqual([]);
  });

  it("el secreto solo lo ve quien lo creó; los demás ven al robot de su grupo", async () => {
    const [g, r] = [await grupo(ana, [luis, diego]), await robot()];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    const de = async (uid: string) => (await suyos(uid)).find((x) => x.id === r.id);
    expect(await de(ana)).toMatchObject({ secreto: r.secreto, grupos: [g] });
    expect(await de(luis)).toMatchObject({ secreto: null, grupos: [g], de: ana });
    expect(await de(sofia)).toBeUndefined();
    for (const t of ["robots", "group_robots"]) await expect(consultarComo(db, ana, `select * from public.${t}`)).rejects.toThrow(/permission denied/);
  });

  it("solo su dueño lo mueve, y solo a un grupo suyo", async () => {
    const [g, ajeno, r] = [await grupo(ana, [luis, sofia]), await grupo(luis, [diego, sofia]), await robot()];
    await expect(rpc(sofia, "public.meter_robot($1, $2)", [r.id, g])).rejects.toThrow("No existe ese robot");
    await expect(rpc(ana, "public.meter_robot($1, $2)", [r.id, ajeno])).rejects.toThrow("No existe ese grupo");
    for (const f of ["cambiar_robot($1, 'Mío', '0-0-0-0-0')", "eliminar_robot($1, true)", `sacar_robot($1, '${g}')`])
      await expect(rpc(sofia, `public.${f}`, [r.id])).rejects.toThrow("No existe ese robot");
  });

  it("sin grupo, con otro secreto o sin texto no escribe", async () => {
    const r = await robot();
    await expect(dice(r.secreto, "Hola")).rejects.toThrow("no está en ningún grupo");
    await expect(dice(nuevoSecreto(), "Hola")).rejects.toThrow("No existe ese robot");
    await expect(dice(r.secreto)).rejects.toThrow("no se puede guardar");
    await expect(dice(r.secreto, "x".repeat(2001))).rejects.toThrow("no se puede guardar");
    for (const f of ["mis_robots()", "hago_robots()"]) await expect(rpc(null, `public.${f}`)).rejects.toThrow(/permission denied/);
  });

  it("eliminado ya no escribe, lo que dijo se queda, y se puede regresar", async () => {
    const [g, r] = [await grupo(ana, [luis, diego]), await robot()];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    await dice(r.secreto, "Hola");
    await rpc(ana, "public.eliminar_robot($1, true)", [r.id]);
    await expect(dice(r.secreto, "Otra")).rejects.toThrow("No existe ese robot");
    expect((await suyos(luis)).find((x) => x.id === r.id)).toMatchObject({ nombre: "Leads", borrado: true, secreto: null });
    await rpc(ana, "public.eliminar_robot($1, false)", [r.id]);
    await dice(r.secreto, "Regresé");
    expect((await chat(luis, g)).filter((m) => !m.hecho)).toHaveLength(2);
  });

  it("si su dueño sale del grupo, el robot también", async () => {
    const [g, r] = [await grupo(ana, [luis, diego]), await robot()];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    await rpc(ana, "public.salir_del_grupo($1)", [g]);
    await expect(dice(r.secreto, "Hola")).rejects.toThrow("no está en ningún grupo");
  });

  it("le avisa al teléfono de todos, menos a quien lo tiene en silencio", async () => {
    const [g, r] = [await grupo(ana, [luis, diego]), await robot(ana, "Pauta del día")];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    for (const [i, u] of [ana, luis].entries())
      await db.query("insert into public.push_devices (endpoint, user_id, p256dh, auth) values ($1, $2, $3, $4)", [`https://fcm.googleapis.com/${i}`, u, "a".repeat(87), "b".repeat(22)]);
    await escribirComo(db, luis, "insert into public.chat_prefs (user_id, muted) values ($1, $2)", [luis, [g]]);
    expect(await dice(r.secreto, "Hola", "Más")).toMatchObject([{ endpoint: "https://fcm.googleapis.com/0", quien: "Pauta\u00a0del\u00a0día", grupo: "Ventas", texto: "Hola" }]);
    expect((await db.query("select 1 from public.push_queue where actor_id = $1", [r.id])).rows).toEqual([]);
  });

  it("nadie edita ni borra lo que dijo un robot; sí se le reacciona", async () => {
    const [g, r] = [await grupo(ana, [luis, diego]), await robot()];
    await rpc(ana, "public.meter_robot($1, $2)", [r.id, g]);
    await dice(r.secreto, "Hola");
    const [{ id }] = await consultarComo<{ id: string }>(db, ana, "select id from public.comments where robot_id = $1", [r.id]);
    await expect(rpc(ana, "public.eliminar_mensaje($1)", [id])).rejects.toThrow("No existe ese mensaje");
    await rpc(luis, "public.reaccionar($1, '👍')", [id]);
  });
});
