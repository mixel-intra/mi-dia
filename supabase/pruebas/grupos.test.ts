// Grupos, no molestar y ocupado (docs/02, sección 57) contra 20261231200000_grupos.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let luis: string;
let diego: string;
let sofia: string;

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
  luis = await crearCuenta(db, { correo: "luis@intralabs.ai", nombre: "Luis Peña" });
  diego = await crearCuenta(db, { correo: "diego@intralabs.ai", nombre: "Diego Lara" });
  sofia = await crearCuenta(db, { correo: "sofia@intralabs.ai", nombre: "Sofía Méndez" });
});

interface Fila { id: string; grupo_id: string; autor_id: string; texto: string; destacado: boolean; sin_leer: boolean; responde_a: string | null; segundos: number | null; hecho: Record<string, unknown> | null }
const rpc = <T = unknown>(uid: string | null, sql: string, p: unknown[] = []) => consultarComo<T>(db, uid, `select ${sql}`, p);
const crear = async (uid: string, gente: string[], nombre = "Diseño") => {
  const id = randomUUID();
  await rpc(uid, "public.crear_grupo($1, $2, $3)", [id, nombre, gente]);
  return id;
};
/** El reloj de PGlite va por milisegundos: sin esta espera, entrar o leer y escribir caen en el mismo y parece ya leído. */
const otroInstante = () => new Promise((r) => setTimeout(r, 3));
const escribir = async (uid: string, g: string, texto: string, etiqueta: string[] = [], responde: string | null = null) => {
  await otroInstante();
  const [{ id }] = await consultarComo<{ id: string }>(db, uid, "select id from public.escribir_en_grupo($1, $2, $3, $4)", [g, texto, responde, etiqueta]);
  await otroInstante();
  return id;
};
const chat = async (uid: string, g: string) => (await consultarComo<Fila>(db, uid, "select * from public.mis_grupos_chat()")).filter((f) => f.grupo_id === g);
const textos = async (uid: string, g: string) => (await chat(uid, g)).filter((f) => !f.hecho).map((f) => f.texto);
const gente = async (uid: string, g: string) => (await consultarComo<{ user_id: string }>(db, uid, "select user_id from public.group_members where group_id = $1", [g])).map((f) => f.user_id).sort();

describe("57 · El grupo", () => {
  it("se crea con dos personas o más; lo ven los suyos y nadie más", async () => {
    const g = await crear(ana, [luis, diego]);
    expect(await gente(luis, g)).toEqual([ana, luis, diego].sort());
    expect(await gente(sofia, g)).toEqual([]);
    expect(await consultarComo(db, sofia, "select 1 from public.groups where id = $1", [g])).toEqual([]);
    expect((await chat(diego, g)).map((f) => [f.autor_id, f.hecho, f.sin_leer])).toEqual([[ana, { que: "creo" }, false]]);
    await expect(crear(ana, [luis])).rejects.toThrow("Un grupo es de tres o más");
    await expect(crear(ana, [luis, luis, ana])).rejects.toThrow("Un grupo es de tres o más");
    await expect(crear(ana, [luis, randomUUID()])).rejects.toThrow("no es de tu equipo");
    await expect(rpc(null, "public.crear_grupo($1, 'X', $2)", [randomUUID(), [luis, diego]])).rejects.toThrow();
  });

  it("cualquiera cambia nombre y foto o agrega, y queda dicho; de fuera, no", async () => {
    const g = await crear(ana, [luis, diego]);
    await rpc(luis, "public.nombrar_grupo($1, '  Ventas ')", [g]);
    await rpc(luis, "public.nombrar_grupo($1, 'Ventas')", [g]);
    await rpc(diego, "public.poner_foto_de_grupo($1, 'data:image/jpeg;base64,AA')", [g]);
    await rpc(diego, "public.agregar_al_grupo($1, $2)", [g, [luis, sofia]]);
    await rpc(diego, "public.agregar_al_grupo($1, $2)", [g, [sofia]]);
    expect(await consultarComo(db, sofia, "select name, photo from public.groups where id = $1", [g])).toEqual([{ name: "Ventas", photo: "data:image/jpeg;base64,AA" }]);
    expect((await chat(ana, g)).map((f) => f.hecho!.que).sort()).toEqual(["agrego", "creo", "foto", "nombre"]);
    expect((await chat(ana, g)).find((f) => f.hecho!.que === "agrego")!.hecho!.a).toEqual([sofia]);
    await expect(rpc(ana, "public.poner_foto_de_grupo($1, 'https://malo.com/x.jpg')", [g])).rejects.toThrow();
    await expect(rpc(ana, "public.nombrar_grupo($1, '  ')", [g])).rejects.toThrow();
    const ajeno = await crear(ana, [luis, diego]);
    for (const f of ["nombrar_grupo($1, 'Mío')", "salir_del_grupo($1)", "leer_grupo($1)", "escribir_en_grupo($1, 'Hola')", `agregar_al_grupo($1, array['${sofia}']::uuid[])`])
      await expect(rpc(sofia, `public.${f}`, [ajeno])).rejects.toThrow("No existe ese grupo");
  });

  it("las tablas no se escriben a mano", async () => {
    const g = await crear(ana, [luis, diego]);
    await expect(escribirComo(db, sofia, "insert into public.group_members (group_id, user_id) values ($1, $2)", [g, sofia])).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, ana, "delete from public.group_members where group_id = $1 and user_id = $2", [g, luis])).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, ana, "insert into public.comments (group_id, author_id, kind, body) values ($1, $2, 'message', 'x')", [g, ana])).rejects.toThrow(/permission denied/);
    await expect(consultarComo(db, ana, "select * from public.busy_times")).rejects.toThrow(/permission denied/);
  });

  it("salirse: ya no se ve ni se escribe; el último se lleva el grupo", async () => {
    const g = await crear(ana, [luis, diego]);
    const mio = await escribir(luis, g, "Hola");
    await rpc(luis, "public.salir_del_grupo($1)", [g]);
    expect(await chat(luis, g)).toEqual([]);
    expect(await consultarComo(db, luis, "select 1 from public.comments where id = $1", [mio])).toEqual([]);
    await expect(rpc(luis, "public.eliminar_mensaje($1)", [mio])).rejects.toThrow("No existe ese mensaje");
    expect(await textos(ana, g)).toEqual(["Hola"]);
    expect((await chat(ana, g)).some((f) => f.autor_id === luis && f.hecho?.que === "salio")).toBe(true);
    await rpc(ana, "public.salir_del_grupo($1)", [g]);
    await rpc(diego, "public.salir_del_grupo($1)", [g]);
    expect((await db.query("select 1 from public.comments where id = $1", [mio])).rows).toEqual([]);
  });

  it("quien entra ve los últimos 30 días, ya leídos", async () => {
    const g = await crear(ana, [luis, diego]);
    const viejo = await escribir(ana, g, "De hace mucho");
    await db.query("update public.comments set created_at = now() - interval '31 days' where id = $1", [viejo]);
    const reciente = await escribir(ana, g, "De hace poco");
    await db.query("update public.comments set created_at = now() - interval '29 days' where id = $1", [reciente]);
    await rpc(ana, "public.agregar_al_grupo($1, $2)", [g, [sofia]]);
    expect(await textos(sofia, g)).toEqual(["De hace poco"]);
    expect((await chat(sofia, g)).every((f) => !f.sin_leer)).toBe(true);
    expect((await consultarComo<{ body: string }>(db, sofia, "select body from public.comments where group_id = $1", [g])).map((f) => f.body)).toEqual(["De hace poco"]);
    await expect(escribir(sofia, g, "¿Y esto?", [], viejo)).rejects.toThrow("No existe ese mensaje");
    await expect(rpc(sofia, "public.reaccionar($1, '👍')", [viejo])).rejects.toThrow("No existe ese mensaje");
  });
});

describe("57 · Los mensajes del grupo", () => {
  let g: string;
  beforeEach(async () => {
    g = await crear(ana, [luis, diego]);
  });

  it("no se cuelan al chat personal, y cada quien los lee por su cuenta", async () => {
    await escribir(ana, g, "Hola a todos");
    for (const uid of [ana, luis, sofia]) expect((await consultarComo<{ texto: string }>(db, uid, "select texto from public.mi_chat()")).some((f) => f.texto === "Hola a todos")).toBe(false);
    expect((await chat(luis, g)).filter((f) => f.sin_leer).length).toBe(1);
    expect((await chat(ana, g)).filter((f) => f.sin_leer).length).toBe(0);
    await rpc(luis, "public.leer_grupo($1)", [g]);
    expect((await chat(luis, g)).filter((f) => f.sin_leer).length).toBe(0);
    expect((await chat(diego, g)).filter((f) => f.sin_leer).length).toBe(1);
  });

  it("«Visto» es cuando ya lo leyeron todos", async () => {
    const id = await escribir(ana, g, "¿Va?");
    const visto = async () =>
      (await consultarComo<{ si: boolean }>(db, ana, "select v.hasta >= c.created_at as si from public.mis_vistos() v join public.comments c on c.id = $2 where v.otro_id = $1", [g, id]))[0].si;
    await rpc(luis, "public.leer_grupo($1)", [g]);
    expect(await visto()).toBe(false);
    await rpc(diego, "public.leer_grupo($1)", [g]);
    expect(await visto()).toBe(true);
  });

  it("se responde, se reacciona, se destaca, se edita y se elimina; lo ajeno no se cambia", async () => {
    const id = await escribir(ana, g, "Va el logo");
    const r = await escribir(luis, g, "Me gusta", [], id);
    await rpc(luis, "public.reaccionar($1, '🎉')", [id]);
    await escribirComo(db, luis, "insert into public.message_stars (user_id, comment_id) values ($1, $2)", [luis, id]);
    await rpc(ana, "public.editar_mensaje($1, 'Va el logo nuevo')", [id]);
    const filas = await chat(luis, g);
    expect(filas.find((f) => f.id === id)).toMatchObject({ texto: "Va el logo nuevo", destacado: true });
    expect(filas.find((f) => f.id === r)!.responde_a).toBe(id);
    expect((await chat(diego, g)).find((f) => f.id === id)!.destacado).toBe(false);
    await expect(rpc(sofia, "public.reaccionar($1, '👍')", [id])).rejects.toThrow("No existe ese mensaje");
    await expect(rpc(luis, "public.editar_mensaje($1, 'x')", [id])).rejects.toThrow("No existe ese mensaje");
    await rpc(ana, "public.eliminar_mensaje($1)", [id]);
    expect(await textos(luis, g)).toEqual(["Me gusta"]);
    const otro = await crear(ana, [luis, sofia]);
    await expect(escribir(ana, otro, "Cruzado", [], r)).rejects.toThrow("No existe ese mensaje");
  });

  it("los archivos y las notas de voz los abre el grupo y nadie más", async () => {
    const ruta = `${ana}/${randomUUID()}`;
    await escribirComo(db, ana, "insert into storage.objects (bucket_id, name, metadata) values ('adjuntos', $1, '{\"size\":10}')", [ruta]);
    await rpc(ana, "public.escribir_en_grupo($1, 'logo.png', p_archivo => $2)", [g, JSON.stringify({ ruta, nombre: "logo.png", mime: "image/png" })]);
    const ve = async (uid: string) => (await consultarComo(db, uid, "select 1 from storage.objects where name = $1", [ruta])).length + (await consultarComo(db, uid, "select 1 from public.attachments where path = $1", [ruta])).length;
    expect([await ve(luis), await ve(sofia)]).toEqual([2, 0]);
    const [{ id }] = await consultarComo<{ id: string }>(db, ana, "select id from public.escribir_en_grupo($1, p_audio => 'AAAA', p_mime => 'audio/webm', p_segundos => 3)", [g]);
    expect((await chat(diego, g)).find((f) => f.id === id)).toMatchObject({ texto: "Nota de voz", segundos: 3 });
    expect(await consultarComo(db, diego, "select * from public.nota_de_voz($1)", [id])).toEqual([{ mime: "audio/webm", audio: "AAAA" }]);
    expect(await consultarComo(db, sofia, "select * from public.nota_de_voz($1)", [id])).toEqual([]);
    await expect(rpc(ana, "public.escribir_en_grupo($1, p_audio => 'AAAA', p_mime => 'audio/webm', p_segundos => 500)", [g])).rejects.toThrow();
    await expect(rpc(ana, "public.escribir_en_grupo($1, p_audio => 'AAAA', p_mime => 'audio/webm')", [g])).rejects.toThrow();
  });

  it("una liga se guarda con su vista previa si está en el texto", async () => {
    const liga = JSON.stringify({ url: "https://we.tl/algo", titulo: "Fotos" });
    await rpc(ana, "public.escribir_en_grupo($1, 'Van en we.tl/algo', p_liga => $2)", [g, liga]);
    expect((await consultarComo<{ title: string }>(db, luis, "select title from public.link_previews")).map((f) => f.title)).toEqual(["Fotos"]);
    expect(await consultarComo(db, sofia, "select title from public.link_previews")).toEqual([]);
    await expect(rpc(ana, "public.escribir_en_grupo($1, 'Nada', p_liga => $2)", [g, liga])).rejects.toThrow("Esa liga no está");
  });
});

describe("57 · Notificaciones", () => {
  let g: string;
  const recoger = (uid: string) => consultarComo<{ endpoint: string; grupo: string | null; grupo_id: string | null; etiqueta: boolean; clase: string }>(db, uid, "select * from public.recoger_notificaciones()");
  const prefs = (uid: string, muted: string[], calma: string | null = null) =>
    escribirComo(db, uid, "insert into public.chat_prefs (user_id, muted, calm_until) values ($1, $2, now() + $3::interval) on conflict (user_id) do update set muted = excluded.muted, calm_until = excluded.calm_until", [uid, muted, calma]);
  beforeAll(async () => {
    g = await crear(ana, [luis, diego]);
    for (const [uid, n] of [[ana, "ana"], [luis, "luis"], [diego, "diego"]] as const)
      await rpc(uid, "public.recibir_notificaciones($1, $2, $3)", [`https://web.push.apple.com/${n}`, "B".repeat(87), "A".repeat(22)]);
  });
  beforeEach(async () => {
    await db.exec("delete from public.push_queue; delete from public.chat_prefs");
  });
  const quienes = (l: { endpoint: string }[]) => l.map((f) => f.endpoint.split("/").at(-1)).sort();

  it("un mensaje le llega a los demás del grupo, con su nombre", async () => {
    await escribir(ana, g, "Junta a las 4");
    const l = await recoger(ana);
    expect(quienes(l)).toEqual(["diego", "luis"]);
    expect(l[0]).toMatchObject({ clase: "mensaje", grupo: "Diseño", grupo_id: g, etiqueta: false });
  });

  it("silenciado no suena, salvo que me etiqueten", async () => {
    await prefs(luis, [g]);
    await escribir(ana, g, "Para todos");
    expect(quienes(await recoger(ana))).toEqual(["diego"]);
    await escribir(ana, g, "@Luis ¿lo ves?", [luis, sofia]);
    expect((await recoger(ana)).map((f) => [f.endpoint.split("/").at(-1), f.etiqueta]).sort()).toEqual([["diego", false], ["luis", true]]);
  });

  it("silenciar a una persona calla sus mensajes, no sus pendientes", async () => {
    await prefs(luis, [ana]);
    await rpc(ana, "public.escribirle($1, 'Hola')", [luis]);
    expect(await recoger(ana)).toEqual([]);
    const id = randomUUID();
    await escribirComo(db, ana, "insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col) select $1, workspace_id, id, id, 0, 'Logo', public.hoy(), 'todo' from public.users where id = $2", [id, ana]);
    await rpc(ana, "public.enviar_ficha($1, $2, false)", [id, luis]);
    expect((await recoger(ana)).map((f) => f.clase)).toEqual(["nuevo"]);
  });

  it("no molestar calla todo, también las etiquetas; al terminar, vuelve a sonar", async () => {
    await prefs(luis, [], "1 hour");
    await escribir(ana, g, "@Luis", [luis]);
    await rpc(ana, "public.escribirle($1, 'Hola')", [luis]);
    expect(quienes(await recoger(ana))).toEqual(["diego"]);
    await prefs(luis, [], "-1 minute");
    await rpc(ana, "public.escribirle($1, 'Hola')", [luis]);
    expect(quienes(await recoger(ana))).toEqual(["luis"]);
  });

  it("lo fijo y lo callado de alguien no lo ve ni lo cambia nadie más", async () => {
    await prefs(luis, [g]);
    expect(await consultarComo(db, ana, "select * from public.chat_prefs")).toEqual([]);
    await expect(prefs(ana, []).then(() => escribirComo(db, ana, "insert into public.chat_prefs (user_id) values ($1)", [diego]))).rejects.toThrow(/row-level security/);
  });
});

describe("57 · Ocupado", () => {
  const ocupados = async (uid: string) => Object.fromEntries((await consultarComo<{ persona_id: string; que: string }>(db, uid, "select * from public.ocupados()")).map((f) => [f.persona_id, f.que]));
  const ahora = async () => (await db.query<{ m: number }>("select (extract(hour from l) * 60 + extract(minute from l))::int as m from (select now() at time zone privado.zona_de($1) as l) x", [ana])).rows[0].m;
  const poner = (uid: string, ratos: object[]) => rpc(uid, "public.poner_ocupado(public.hoy(), $1)", [JSON.stringify(ratos)]);
  beforeEach(async () => {
    await db.exec("delete from public.chat_prefs; delete from public.busy_times");
  });

  it("dice qué y hasta cuándo; lo que ya pasó o falta, no", async () => {
    await poner(ana, [{ que: "junta", de: 0, a: 1440 }]);
    expect(await ocupados(luis)).toEqual({ [ana]: "junta" });
    expect(await ocupados(ana)).toEqual({});
    const m = await ahora();
    await poner(ana, [...(m > 1 ? [{ que: "junta", de: 0, a: m }] : []), ...(m < 1438 ? [{ que: "solo", de: m + 2, a: 1440 }] : [])]);
    expect(await ocupados(luis)).toEqual({});
  });

  it("la hora es la de mi zona", async () => {
    await poner(ana, [{ que: "junta", de: 600, a: 660 }]);
    const { rows } = await db.query<{ h: string }>("select to_char(from_at at time zone privado.zona_de(user_id), 'HH24:MI') as h from public.busy_times where user_id = $1", [ana]);
    expect(rows).toEqual([{ h: "10:00" }]);
  });

  it("la junta va antes que el no molestar, y ese antes que un rato apartado", async () => {
    await escribirComo(db, ana, "insert into public.chat_prefs (user_id, calm_until) values ($1, now() + interval '1 hour')", [ana]);
    expect(await ocupados(luis)).toEqual({ [ana]: "calma" });
    await poner(ana, [{ que: "solo", de: 0, a: 1440 }]);
    expect(await ocupados(luis)).toEqual({ [ana]: "calma" });
    await poner(ana, [{ que: "solo", de: 0, a: 1440 }, { que: "junta", de: 0, a: 1440 }]);
    expect(await ocupados(luis)).toEqual({ [ana]: "junta" });
  });

  it("nada raro entra", async () => {
    await expect(poner(ana, [{ que: "dentista", de: 0, a: 60 }])).rejects.toThrow();
    await expect(poner(ana, [{ que: "junta", de: 60, a: 60 }])).rejects.toThrow();
    await expect(rpc(ana, "public.poner_ocupado('2020-01-01', '[]')")).rejects.toThrow("no se pueden guardar");
    await expect(rpc(null, "public.poner_ocupado(public.hoy(), '[]')")).rejects.toThrow();
  });
});

describe("57 · El avatar", () => {
  it("lo cambio yo y lo ve mi equipo", async () => {
    await escribirComo(db, ana, "update public.users set avatar = '1-0-3-2-4-0' where id = $1", [ana]);
    await escribirComo(db, luis, "update public.users set avatar = '9-9-9-9-9-9' where id = $1", [ana]);
    expect(await consultarComo(db, luis, "select avatar from public.users where id = $1", [ana])).toEqual([{ avatar: "1-0-3-2-4-0" }]);
    await escribirComo(db, ana, "update public.users set avatar = '0-1-10-3-4-1-0-7-15-11-2-3-7-9-5' where id = $1", [ana]);
    await expect(escribirComo(db, ana, "update public.users set avatar = 'hola' where id = $1", [ana])).rejects.toThrow();
  });
});
