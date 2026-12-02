// «Hoy» en la base: public.dia_local() pasa los mismos casos que src/lib/tiempo, y
// public.hoy() usa la zona de quien consulta (la suya o la del equipo).
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { CASOS_DIA_LOCAL } from "@/lib/tiempo/casos";
import { hoy as hoyEnLaApp } from "@/lib/tiempo/tiempo";
import { comoUsuario, consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let enMerida: string;
let enTokio: string;

beforeAll(async () => {
  db = await crearBase();
  enMerida = await crearCuenta(db, { correo: "merida@intralabs.ai", nombre: "En Mérida" });
  enTokio = await crearCuenta(db, { correo: "tokio@intralabs.ai", nombre: "De viaje" });
  // La zona propia la pone una migración o el panel, no la app.
  await db.query("update public.users set timezone = 'Asia/Tokyo' where id = $1", [enTokio]);
});

// Para no fallar si la prueba cruza la medianoche: vale el día de antes o el de después.
async function hoyDe(uid: string): Promise<{ zona: string; hoy: string; posibles: string[] }> {
  const zonaAntes = (await consultarComo<{ zona: string }>(db, uid, "select public.zona_horaria() as zona"))[0].zona;
  const antes = hoyEnLaApp(zonaAntes);
  const [fila] = await consultarComo<{ zona: string; hoy: string }>(
    db,
    uid,
    "select public.zona_horaria() as zona, public.hoy()::text as hoy",
  );
  return { ...fila, posibles: [antes, hoyEnLaApp(fila.zona)] };
}

describe("dia_local(): la misma regla que la app (02 §0)", () => {
  it.each(CASOS_DIA_LOCAL)("$caso", async ({ zona, instante, dia }) => {
    const [fila] = await consultarComo<{ dia: string }>(db, enMerida, "select public.dia_local($1, $2)::text as dia", [
      zona,
      instante,
    ]);
    expect(fila.dia).toBe(dia);
  });
});

describe("hoy() es el de quien consulta", () => {
  it("sin zona propia, la del equipo: Mérida", async () => {
    const { zona, hoy, posibles } = await hoyDe(enMerida);
    expect(zona).toBe("America/Merida");
    expect(posibles).toContain(hoy);
  });

  it("con zona propia, la suya", async () => {
    const { zona, hoy, posibles } = await hoyDe(enTokio);
    expect(zona).toBe("Asia/Tokyo");
    expect(posibles).toContain(hoy);
  });

  it("las fechas que guarda el servidor salen de hoy(), no de lo que mande el navegador", async () => {
    const { posibles } = await hoyDe(enTokio);
    const [fila] = await comoUsuario(db, enTokio, async (tx) => {
      const { rows: equipo } = await tx.query<{ id: string }>("select id from public.workspaces");
      return (
        await tx.query<{ since_on: string }>(
          `insert into public.tasks (workspace_id, owner_id, position, title, created_by)
           values ($1, $2, 1, 'Sin fecha del navegador', $2) returning since_on::text`,
          [equipo[0].id, enTokio],
        )
      ).rows;
    });
    expect(posibles).toContain(fila.since_on);
  });
});
