// Adjuntos y ligas (docs/02, sección 38) contra 20261227190000_adjuntos_y_ligas.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let lu: string;
let david: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
});

async function subir(uid: string, carpeta = uid, peso = 1000): Promise<string> {
  const ruta = `${carpeta}/${randomUUID()}`;
  await escribirComo(db, uid, "insert into storage.objects (bucket_id, name, metadata) values ('adjuntos', $1, $2)", [ruta, JSON.stringify({ size: peso })]);
  return ruta;
}
async function ficha(uid: string): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, 'Con archivos', public.hoy(), 'todo' from public.users where id = $2`,
    [id, uid],
  );
  return id;
}
const mandar = async (uid: string, otro: string, texto: string, archivo: object | null, liga: object | null = null) =>
  (await consultarComo<{ id: string }>(db, uid, "select id from public.escribirle_con_adjunto($1, $2, null, null, $3, $4)", [
    otro,
    texto,
    archivo && JSON.stringify(archivo),
    liga && JSON.stringify(liga),
  ]))[0].id;
const adjuntar = async (uid: string, tarea: string, ruta: string) =>
  (await consultarComo<{ id: string }>(db, uid, "select public.adjuntar_a_ficha($1, $2) as id", [tarea, JSON.stringify({ ruta, nombre: "brief.pdf", mime: "application/pdf" })]))[0].id;
const veArchivo = async (uid: string, ruta: string) => (await consultarComo(db, uid, "select 1 from storage.objects where name = $1", [ruta])).length === 1;
const veFila = async (uid: string, ruta: string) => (await consultarComo(db, uid, "select 1 from public.attachments where path = $1", [ruta])).length === 1;
const sueltos = async (uid: string) => (await consultarComo<{ n: string }>(db, uid, "select n from public.archivos_sueltos() n")).map((x) => x.n);

describe("38 · Adjuntos", () => {
  it("el espacio es privado y topa en 10 MB", async () => {
    const { rows } = await db.query("select public, file_size_limit::int as tope from storage.buckets where id = 'adjuntos'");
    expect(rows).toEqual([{ public: false, tope: 10 * 1024 * 1024 }]);
  });

  it("solo se sube a la carpeta propia", async () => {
    await expect(subir(eyder, lu)).rejects.toThrow(/row-level security/);
  });

  it("un archivo en un mensaje lo abren los dos y nadie más", async () => {
    const ruta = await subir(eyder);
    const miniatura = await subir(eyder);
    const id = await mandar(eyder, lu, "Foto", { ruta, miniatura, nombre: "IMG_1.jpg", mime: "image/jpeg", ancho: 1200, alto: 900 });
    for (const [uid, ve] of [[eyder, true], [lu, true], [david, false]] as const) {
      expect(await veFila(uid, ruta)).toBe(ve);
      expect(await veArchivo(uid, ruta)).toBe(ve);
      expect(await veArchivo(uid, miniatura)).toBe(ve);
    }
    const [f] = await consultarComo(db, lu, "select comment_id, name, bytes, width from public.attachments where path = $1", [ruta]);
    expect(f).toEqual({ comment_id: id, name: "IMG_1.jpg", bytes: 1000, width: 1200 });
  });

  it("no se puede mandar un archivo ajeno, uno que no se subió ni uno ya usado", async () => {
    const ajeno = await subir(lu);
    await expect(mandar(eyder, david, "x", { ruta: ajeno, nombre: "a" })).rejects.toThrow("no se subió");
    await expect(mandar(eyder, david, "x", { ruta: `${eyder}/no-existe`, nombre: "a" })).rejects.toThrow("no se subió");
    const mio = await subir(eyder);
    await mandar(eyder, lu, "x", { ruta: mio, nombre: "a" });
    await expect(mandar(eyder, david, "x", { ruta: mio, nombre: "a" })).rejects.toThrow("no se subió");
    // Y si el archivo falla, el mensaje tampoco queda.
    expect(await consultarComo(db, david, "select 1 from public.comments where to_user = $1", [david])).toEqual([]);
  });

  it("nadie escribe directo en las tablas", async () => {
    await expect(
      escribirComo(db, eyder, "insert into public.attachments (task_id, uploaded_by, name, mime, bytes, path) values ($1, $2, 'a', 'b', 1, 'c')", [await ficha(eyder), eyder]),
    ).rejects.toThrow(/permission denied/);
  });

  it("el archivo de una ficha viaja con ella al enviarla", async () => {
    const id = await ficha(eyder);
    const ruta = await subir(eyder);
    await adjuntar(eyder, id, ruta);
    expect(await veArchivo(lu, ruta)).toBe(false);
    await expect(adjuntar(lu, id, await subir(lu))).rejects.toThrow("No existe esa ficha");
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2, false)", [id, lu]);
    expect(await veArchivo(lu, ruta)).toBe(true);
    expect(await veArchivo(eyder, ruta)).toBe(true);
    expect(await veArchivo(david, ruta)).toBe(false);
  });

  it("quita un archivo quien lo subió o quien tiene la ficha", async () => {
    const id = await ficha(eyder);
    const archivo = await adjuntar(eyder, id, await subir(eyder));
    await expect(consultarComo(db, lu, "select public.quitar_archivo($1)", [archivo])).rejects.toThrow("No existe ese archivo");
    await consultarComo(db, eyder, "select public.quitar_archivo($1)", [archivo]);
    expect(await consultarComo(db, eyder, "select 1 from public.attachments where id = $1", [archivo])).toEqual([]);
  });

  it("al borrar la ficha su archivo queda suelto y solo lo limpia quien lo subió", async () => {
    const id = await ficha(eyder);
    const ruta = await subir(eyder);
    await adjuntar(eyder, id, ruta);
    const borrar = (uid: string) => escribirComo(db, uid, "delete from storage.objects where name = $1", [ruta]);
    // En uso no se puede borrar.
    await borrar(eyder);
    expect(await veArchivo(eyder, ruta)).toBe(true);
    await escribirComo(db, eyder, "delete from public.tasks where id = $1", [id]);
    expect(await sueltos(eyder)).not.toContain(ruta); // recién subido: una hora de gracia
    await db.query("update storage.objects set created_at = now() - interval '2 hours' where name = $1", [ruta]);
    expect(await sueltos(eyder)).toContain(ruta);
    expect(await sueltos(lu)).not.toContain(ruta);
    await borrar(lu);
    expect(await veArchivo(eyder, ruta)).toBe(true);
    await borrar(eyder);
    expect(await veArchivo(eyder, ruta)).toBe(false);
  });

  it("casi lleno, ya no deja subir", async () => {
    const ruta = await subir(eyder, eyder, 950_000_000);
    await expect(subir(lu)).rejects.toThrow(/row-level security/);
    await db.query("delete from storage.objects where name = $1", [ruta]);
    await subir(lu);
  });
});

describe("38 · Ligas", () => {
  it("la vista previa la ven los dos y su imagen también", async () => {
    const miniatura = await subir(eyder);
    const id = await mandar(eyder, lu, "Mira https://ejemplo.com/nota", null, { url: "https://ejemplo.com/nota", titulo: "Una nota", descripcion: "De qué va", miniatura });
    const lee = (uid: string) => consultarComo(db, uid, "select title, description from public.link_previews where comment_id = $1", [id]);
    expect(await lee(lu)).toEqual([{ title: "Una nota", description: "De qué va" }]);
    expect(await lee(david)).toEqual([]);
    expect(await veArchivo(lu, miniatura)).toBe(true);
    expect(await veArchivo(david, miniatura)).toBe(false);
  });

  it("no acepta la vista previa de otra liga", async () => {
    await expect(mandar(eyder, lu, "Mira https://ejemplo.com", null, { url: "https://otra.com", titulo: "Otra" })).rejects.toThrow("no está en el mensaje");
  });
});
