// Notas de voz en la conversación (docs/02, sección 25) contra *_notas_de_voz.sql, en PGlite.
// Eyder envía una ficha a David; Lou no tiene nada que ver. Cada llamada corre con el rol
// `authenticated` y el auth.uid() de esa cuenta, como la API.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { crear } from "../../src/lib/tablero/reglas";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let david: string;
let lou: string;
let ficha: string;

const AUDIO = Buffer.from("esto no es audio de verdad, pero pesa lo mismo").toString("base64");

async function nuevaFicha(uid: string, titulo: string): Promise<string> {
  const f = crear([], { id: randomUUID(), col: "todo", title: titulo }, relojDe("America/Merida"))!.despues[0];
  const datos: Record<string, unknown> = { id: f.id, owner_id: uid, created_by: uid, ...filaEditable(f) };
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

const mandar = (uid: string, tarea: string, audio = AUDIO, mime = "audio/webm", segundos = 12) =>
  consultarComo<{ id: string; body: string; kind: string; author_id: string }>(
    db,
    uid,
    "select (m).id, (m).body, (m).kind::text, (m).author_id from (select public.mandar_nota_de_voz($1, $2, $3, $4) as m) x",
    [tarea, audio, mime, segundos],
  );
const oir = (uid: string, comentario: string) =>
  consultarComo<{ mime: string; audio: string }>(db, uid, "select * from public.nota_de_voz($1)", [comentario]);
const duraciones = (uid: string) =>
  consultarComo<{ comment_id: string; seconds: number }>(db, uid, "select comment_id, seconds from public.voice_notes");

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
  lou = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou" });
  ficha = await nuevaFicha(eyder, "Agendar llamada con el hotel");
  await consultarComo(db, eyder, "select public.enviar_ficha($1, $2)", [ficha, david]);
});

describe("02 · 25. Notas de voz", () => {
  it("el remitente manda una nota: queda como mensaje «Nota de voz» con su duración, y el destinatario la oye", async () => {
    const [mensaje] = await mandar(eyder, ficha);
    expect(mensaje).toMatchObject({ body: "Nota de voz", kind: "message", author_id: eyder });
    expect(await duraciones(david)).toEqual([{ comment_id: mensaje.id, seconds: 12 }]);
    expect(await oir(david, mensaje.id)).toEqual([{ mime: "audio/webm", audio: AUDIO }]);
    expect(await oir(eyder, mensaje.id)).toHaveLength(1);
  });

  it("el destinatario también manda, y al remitente le llega el aviso de respuesta", async () => {
    const [mensaje] = await mandar(david, ficha, AUDIO, "audio/mp4", 120);
    expect(mensaje.author_id).toBe(david);
    const avisos = await consultarComo<{ kind: string; body: string }>(
      db,
      eyder,
      "select kind::text, body from public.notifications where task_id = $1 and user_id = $2",
      [ficha, eyder],
    );
    expect(avisos).toContainEqual({ kind: "reply", body: "Nota de voz" });
  });

  it("quien no está en la conversación no manda, no ve duraciones y no oye nada", async () => {
    await expect(mandar(lou, ficha)).rejects.toThrow(/No existe esa ficha/);
    expect(await duraciones(lou)).toEqual([]);
    const [{ comment_id }] = await duraciones(eyder);
    expect(await oir(lou, comment_id)).toEqual([]);
  });

  it("una ficha que no se ha enviado no tiene conversación: no acepta notas", async () => {
    const mia = await nuevaFicha(eyder, "Solo mía");
    await expect(mandar(eyder, mia)).rejects.toThrow(/No existe esa ficha/);
  });

  it("límites: hasta 2 minutos, solo audio conocido y nunca vacío", async () => {
    await expect(mandar(eyder, ficha, AUDIO, "audio/webm", 121)).rejects.toThrow(/hasta 2 minutos/);
    await expect(mandar(eyder, ficha, AUDIO, "audio/webm", 0)).rejects.toThrow(/hasta 2 minutos/);
    await expect(mandar(eyder, ficha, AUDIO, "video/mp4", 5)).rejects.toThrow(/no se puede guardar/);
    await expect(mandar(eyder, ficha, "", "audio/webm", 5)).rejects.toThrow(/pesa demasiado/);
  });

  it("nadie escribe ni lee el audio directo de la tabla", async () => {
    const [{ comment_id }] = await duraciones(eyder);
    await expect(consultarComo(db, eyder, "select audio from public.voice_notes")).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, eyder, "update public.voice_notes set seconds = 1 where comment_id = $1", [comment_id])).rejects.toThrow(/permission denied/);
    await expect(
      escribirComo(db, eyder, "insert into public.voice_notes (comment_id, seconds, mime, audio) values ($1, 3, 'audio/webm', 'x')", [comment_id]),
    ).rejects.toThrow(/permission denied/);
  });

  it("al eliminar la ficha enviada se van sus notas", async () => {
    await consultarComo(db, eyder, "select public.eliminar_enviada($1)", [ficha]);
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from public.voice_notes");
    expect(rows[0].n).toBe(0);
  });
});
