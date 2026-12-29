// Editar y eliminar lo que escribí (docs/02, sección 46) contra 20261229210000_cambiar_mensajes.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let lu: string;
let ficha: string;

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
  ficha = randomUUID();
  await escribirComo(
    db,
    ana,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, 'Video', public.hoy(), 'todo' from public.users where id = $2`,
    [ficha, ana],
  );
  await consultarComo(db, ana, "select public.enviar_ficha($1, $2, true)", [ficha, lu]);
});

const escribir = async (texto: string, tarea: string | null = null, responde: string | null = null) =>
  (await consultarComo<{ id: string }>(db, ana, "select id from public.escribirle($1, $2, $3, $4)", [lu, texto, tarea, responde]))[0].id;
const editar = (uid: string, id: string, texto: string) => consultarComo(db, uid, "select public.editar_mensaje($1, $2)", [id, texto]);
const eliminar = (uid: string, id: string) => consultarComo(db, uid, "select public.eliminar_mensaje($1)", [id]);
const leido = async (id: string) =>
  (await consultarComo<{ body: string; edited_at: string | null }>(db, lu, "select body, edited_at from public.comments where id = $1", [id]))[0];
const envejecer = (id: string, minutos: number) => db.query("update public.comments set created_at = now() - make_interval(mins => $2) where id = $1", [id, minutos]);

describe("46 · Editar y eliminar mensajes", () => {
  it("lo corrijo y la otra persona lee lo nuevo, marcado como editado", async () => {
    const id = await escribir("A las 4", ficha);
    await editar(ana, id, "  A las 5 ");
    expect(await leido(id)).toMatchObject({ body: "A las 5", edited_at: expect.anything() });
    expect((await db.query("select 1 from public.notifications where body = 'A las 4'")).rows).toHaveLength(0);
  });

  it("guardar lo mismo no lo marca", async () => {
    const id = await escribir("Igual");
    await editar(ana, id, "Igual");
    expect((await leido(id)).edited_at).toBeNull();
  });

  it("lo elimino y se va para los dos, sin copia en los avisos; la respuesta se queda", async () => {
    const id = await escribir("Me equivoqué", ficha);
    const r = await escribir("Respuesta", null, id);
    await eliminar(ana, id);
    expect(await leido(id)).toBeUndefined();
    expect((await leido(r)).body).toBe("Respuesta");
    expect((await db.query("select 1 from public.notifications where body = 'Me equivoqué'")).rows).toHaveLength(0);
  });

  it("nadie cambia lo de otra persona", async () => {
    const id = await escribir("Es mío");
    await expect(editar(lu, id, "Ya no")).rejects.toThrow("No existe ese mensaje");
    await expect(eliminar(lu, id)).rejects.toThrow("No existe ese mensaje");
    await expect(escribirComo(db, ana, "update public.comments set body = 'x' where id = $1", [id])).rejects.toThrow();
    expect((await leido(id)).body).toBe("Es mío");
  });

  it("pasado el plazo ya no se puede", async () => {
    const id = await escribir("Viejo");
    await envejecer(id, 15);
    await editar(ana, id, "Todavía");
    await envejecer(id, 17);
    await expect(editar(ana, id, "Tarde")).rejects.toThrow("Ya pasaron 15 minutos");
    await expect(eliminar(ana, id)).rejects.toThrow("Ya pasaron 15 minutos");
  });

  it("vacío no se guarda y una nota de voz no se edita, pero sí se elimina", async () => {
    const id = await escribir("Algo");
    await expect(editar(ana, id, "  ")).rejects.toThrow("Escribe algo");
    const [voz] = await consultarComo<{ id: string }>(db, ana, "select id from public.escribirle($1, null, null, null, 'AAAA', 'audio/webm', 3)", [lu]);
    await expect(editar(ana, voz.id, "Texto")).rejects.toThrow("nota de voz");
    await eliminar(ana, voz.id);
    expect((await db.query("select 1 from public.voice_notes where comment_id = $1", [voz.id])).rows).toHaveLength(0);
  });

  it("el porqué de «Le falta» se corrige pero no se elimina", async () => {
    const id = await escribir("Falta el logo", ficha);
    await db.query("update public.comments set returned = true where id = $1", [id]);
    await editar(ana, id, "Falta el logotipo");
    await expect(eliminar(ana, id)).rejects.toThrow("por qué regresó");
  });
});
