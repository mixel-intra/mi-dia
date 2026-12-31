// Tu chat (docs/02, sección 53) contra 20261230200000_tu_chat.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let lu: string;

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
});

type Nota = { id: string; texto: string; tema_id: string | null; tarea_id: string | null; palomeados: number[]; segundos: number | null };
const escribir = async (de: string, para: string, texto: string) => (await consultarComo<{ id: string }>(db, de, "select id from public.escribirle($1, $2)", [para, texto]))[0].id;
const notas = (uid: string) => consultarComo<Nota>(db, uid, "select * from public.mis_notas()");
const nota = async (uid: string, id: string) => (await notas(uid)).find((n) => n.id === id);
const crearTema = async (uid: string, nombre: string) => {
  const id = randomUUID();
  await escribirComo(db, uid, "insert into public.topics (id, name) values ($1, $2)", [id, nombre]);
  return id;
};
const ponerTema = (uid: string, ids: string[], tema: string | null) => consultarComo(db, uid, "select public.poner_tema($1, $2)", [ids, tema]);
const crearFicha = async (uid: string) => {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, 'Plomero', public.hoy(), 'todo' from public.users where id = $2`,
    [id, uid],
  );
  return id;
};

describe("53 · Lo mío, con lo mismo que los demás chats", () => {
  const editar = (uid: string, id: string, texto: string) => consultarComo(db, uid, "select public.editar_mensaje($1, $2)", [id, texto]);
  const envejecer = (id: string) => db.query("update public.comments set created_at = now() - interval '40 days' where id = $1", [id]);

  it("lo edito cuando sea, con sus renglones; lo que le mandé a alguien, no", async () => {
    const mio = await escribir(ana, ana, "Pan\nLeche");
    const suyo = await escribir(ana, lu, "Hola");
    await envejecer(mio);
    await envejecer(suyo);
    await editar(ana, mio, "Pan\nLeche\nCafé");
    expect((await nota(ana, mio))!.texto).toBe("Pan\nLeche\nCafé");
    await expect(editar(ana, suyo, "Adiós")).rejects.toThrow("Ya pasaron 15 minutos");
    await expect(editar(lu, mio, "Ajeno")).rejects.toThrow("No existe ese mensaje");
  });

  it("lo respondo, lo destaco y le pongo una reacción", async () => {
    const id = await escribir(ana, ana, "Precio de la terraza");
    const [r] = await consultarComo<{ id: string }>(db, ana, "select id from public.escribirle($1, $2, null, $3)", [ana, "Ya pregunté", id]);
    await escribirComo(db, ana, "insert into public.message_stars (user_id, comment_id) values ($1, $2)", [ana, id]);
    await consultarComo(db, ana, "select public.reaccionar($1, '👍')", [id]);
    expect(await nota(ana, id)).toMatchObject({ destacado: true, responde_a: null });
    expect(await nota(ana, r.id)).toMatchObject({ destacado: false, responde_a: id });
    expect(await consultarComo(db, ana, "select reactions from public.comments where id = $1", [id])).toEqual([{ reactions: { [ana]: "👍" } }]);
    expect(await nota(lu, id)).toBeUndefined();
  });
});

describe("52 · Tu chat", () => {
  it("me escribo, solo lo leo yo y no aparece en el chat con nadie", async () => {
    const id = await escribir(ana, ana, "El plomero viene el viernes");
    expect(await nota(ana, id)).toMatchObject({ texto: "El plomero viene el viernes", tema_id: null, tarea_id: null, palomeados: [], segundos: null });
    expect(await notas(lu)).toEqual([]);
    expect(await consultarComo(db, lu, "select id from public.comments where id = $1", [id])).toEqual([]);
    expect(await consultarComo(db, ana, "select id from public.mi_chat() where id = $1", [id])).toEqual([]);
  });

  it("lo que le escribo a otra persona no está en el mío", async () => {
    const id = await escribir(ana, lu, "Hola");
    expect(await nota(ana, id)).toBeUndefined();
    expect(await consultarComo(db, ana, "select id from public.mi_chat() where id = $1", [id])).toHaveLength(1);
  });

  it("mi chat no es de una ficha, y no me manda notificación", async () => {
    const ficha = await crearFicha(ana);
    await expect(consultarComo(db, ana, "select public.escribirle($1, 'x', $2)", [ana, ficha])).rejects.toThrow();
    await db.query("insert into public.push_devices (user_id, endpoint, p256dh, auth) values ($1, 'https://fcm.googleapis.com/fcm/send/x', $2, $3)", [ana, "B".repeat(87), "a".repeat(22)]);
    await escribir(ana, ana, "Sin aviso");
    expect((await db.query("select 1 from public.push_queue where user_id = $1 and actor_id = $1", [ana])).rows).toEqual([]);
  });

  it("los temas son de cada quien y no se repiten", async () => {
    const casa = await crearTema(ana, "Casa");
    await expect(crearTema(ana, "casa")).rejects.toThrow();
    await crearTema(lu, "Casa");
    expect(await consultarComo(db, lu, "select id from public.topics where id = $1", [casa])).toEqual([]);
    await escribirComo(db, lu, "update public.topics set name = 'Mío' where id = $1", [casa]);
    await escribirComo(db, lu, "delete from public.topics where id = $1", [casa]);
    expect(await consultarComo(db, ana, "select name from public.topics where id = $1", [casa])).toEqual([{ name: "Casa" }]);
    await expect(crearTema(ana, "x".repeat(25))).rejects.toThrow();
    await expect(crearTema(ana, " ")).rejects.toThrow();
    await expect(consultarComo(db, null, "select * from public.topics")).rejects.toThrow();
  });

  it("pongo y quito el tema de varios; al eliminar el tema, los mensajes se quedan", async () => {
    const [a, b] = [await escribir(ana, ana, "Uno"), await escribir(ana, ana, "Dos")];
    const tema = await crearTema(ana, "Ideas");
    await ponerTema(ana, [a, b], tema);
    expect((await nota(ana, b))?.tema_id).toBe(tema);
    await ponerTema(ana, [a], null);
    expect((await nota(ana, a))?.tema_id).toBeNull();
    await escribirComo(db, ana, "delete from public.topics where id = $1", [tema]);
    expect(await nota(ana, b)).toMatchObject({ texto: "Dos", tema_id: null });
  });

  it("no toco lo de otra persona, ni con un tema ajeno, ni un mensaje para alguien más", async () => {
    const mio = await escribir(ana, ana, "Mío");
    const suyo = await escribir(lu, lu, "Suyo");
    const paraLu = await escribir(ana, lu, "Para Lu");
    const ajeno = await crearTema(lu, "Trabajo");
    const propio = await crearTema(ana, "Compras");
    await expect(ponerTema(ana, [mio], ajeno)).rejects.toThrow("No existe ese tema");
    await expect(ponerTema(ana, [mio, suyo], propio)).rejects.toThrow("No existe ese mensaje");
    await expect(ponerTema(ana, [paraLu], propio)).rejects.toThrow("No existe ese mensaje");
    await expect(consultarComo(db, ana, "select public.eliminar_notas($1)", [[suyo]])).rejects.toThrow("No existe ese mensaje");
    await expect(consultarComo(db, ana, "select public.eliminar_notas($1)", [[]])).rejects.toThrow();
    expect((await nota(ana, mio))?.tema_id).toBeNull();
    await expect(escribirComo(db, ana, "update public.comments set topic_id = $2 where id = $1", [mio, propio])).rejects.toThrow();
  });

  it("palomeo renglones de una lista, y los que no existen no cuentan", async () => {
    const id = await escribir(ana, ana, "Focos\nCinta\nPilas");
    const palomear = (r: number[]) => consultarComo(db, ana, "select public.palomear_nota($1, $2)", [id, r]);
    await palomear([2, 0, 2, 9, -1]);
    expect((await nota(ana, id))?.palomeados).toEqual([0, 2]);
    await palomear([]);
    expect((await nota(ana, id))?.palomeados).toEqual([]);
  });

  it("varios se vuelven un pendiente con su foto; al borrarlo, el mensaje se queda con la suya", async () => {
    const [texto, foto] = [await escribir(ana, ana, "Vista para la portada"), await escribir(ana, ana, "Foto")];
    const ruta = `${ana}/${randomUUID()}`;
    await db.query("insert into public.attachments (comment_id, uploaded_by, name, mime, bytes, path) values ($1, $2, 'ciudad.jpg', 'image/jpeg', 10, $3)", [foto, ana, ruta]);
    const ficha = await crearFicha(ana);
    const hacer = (t: string) => consultarComo(db, ana, "select public.notas_a_pendiente($1, $2)", [[texto, foto], t]);
    await hacer(ficha);
    await hacer(ficha); // un reintento no la adjunta dos veces
    expect((await nota(ana, foto))?.tarea_id).toBe(ficha);
    expect(await consultarComo(db, ana, "select name from public.attachments where task_id = $1", [ficha])).toEqual([{ name: "ciudad.jpg" }]);
    await expect(hacer(await crearFicha(lu))).rejects.toThrow("No existe esa ficha");
    await escribirComo(db, ana, "delete from public.tasks where id = $1", [ficha]);
    expect(await nota(ana, foto)).toMatchObject({ tarea_id: null });
    expect(await consultarComo(db, ana, "select path from public.attachments where comment_id = $1", [foto])).toEqual([{ path: ruta }]);
  });

  it("elimino los míos aunque ya sean viejos", async () => {
    const id = await escribir(ana, ana, "Viejo");
    await db.query("update public.comments set created_at = now() - interval '30 days' where id = $1", [id]);
    await consultarComo(db, ana, "select public.eliminar_notas($1)", [[id]]);
    expect(await nota(ana, id)).toBeUndefined();
  });
});
