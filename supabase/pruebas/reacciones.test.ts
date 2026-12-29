// Reaccionar a un mensaje (docs/02, sección 48) contra 20261229230000_reacciones.sql.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let lu: string;
let otra: string;

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
  otra = await crearCuenta(db, { correo: "sofia@intralabs.ai", nombre: "Sofía" });
});

const escribir = async () => (await consultarComo<{ id: string }>(db, ana, "select id from public.escribirle($1, $2, null, null)", [lu, "Ya quedó"]))[0].id;
const reaccionar = (uid: string | null, id: string, r: string | null) => consultarComo(db, uid, "select public.reaccionar($1, $2)", [id, r]);
const hay = async (id: string) => (await consultarComo<{ reactions: Record<string, string> | null }>(db, ana, "select reactions from public.comments where id = $1", [id]))[0].reactions;

describe("48 · Reacciones", () => {
  it("una por persona, en lo suyo y en lo mío; otra la cambia y quitarla la borra", async () => {
    const id = await escribir();
    await reaccionar(lu, id, "👍");
    await reaccionar(ana, id, "🎉");
    expect(await hay(id)).toEqual({ [lu]: "👍", [ana]: "🎉" });
    await reaccionar(lu, id, "❤️");
    expect(await hay(id)).toEqual({ [lu]: "❤️", [ana]: "🎉" });
    await reaccionar(lu, id, "claude");
    expect((await hay(id))![lu]).toBe("claude");
    await reaccionar(lu, id, null);
    await reaccionar(ana, id, null);
    expect(await hay(id)).toBeNull();
  });

  it("no notifica ni marca el mensaje como editado", async () => {
    const id = await escribir();
    const antes = (await db.query("select 1 from public.notifications")).rows.length;
    await reaccionar(lu, id, "🙏");
    expect((await db.query("select 1 from public.notifications")).rows).toHaveLength(antes);
    expect((await db.query<{ e: string | null }>("select edited_at as e from public.comments where id = $1", [id])).rows[0].e).toBeNull();
  });

  it("solo las que hay, solo en mis conversaciones y con sesión", async () => {
    const id = await escribir();
    await expect(reaccionar(lu, id, "<b>")).rejects.toThrow("Esa reacción no existe");
    await expect(reaccionar(otra, id, "👍")).rejects.toThrow("No existe ese mensaje");
    await expect(reaccionar(null, id, "👍")).rejects.toThrow(/permission denied/);
  });
});
