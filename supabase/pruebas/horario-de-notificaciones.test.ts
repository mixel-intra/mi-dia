// Horario de las notificaciones (docs/02, sección 43) contra *_horario_de_notificaciones.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let lu: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu Pech" });
});
beforeEach(async () => {
  await db.exec("delete from public.push_hours; delete from public.push_queue; delete from public.push_devices; update public.users set timezone = 'America/Merida'");
});

const poner = (uid: string, de: string, dias: string, desde: string, hasta: string) =>
  consultarComo(db, uid, "insert into public.push_hours (user_id, days, from_time, to_time) values ($1, $2::smallint[], $3, $4)", [de, dias, desde, hasta]);
const suena = async (cuando: string) =>
  (await db.query<{ si: boolean }>("select privado.en_su_horario($1, $2) as si", [lu, cuando])).rows[0].si;

describe("Horario de las notificaciones", () => {
  it("sin horario, a cualquier hora", async () => {
    expect(await suena("2026-12-27T03:00:00-06:00")).toBe(true);
  });

  it("lunes a viernes de 9 a 18, en la hora de la persona", async () => {
    await poner(lu, lu, "{1,2,3,4,5}", "09:00", "18:00");
    expect(await suena("2026-12-28T08:59:00-06:00")).toBe(false); // lunes
    expect(await suena("2026-12-28T09:00:00-06:00")).toBe(true);
    expect(await suena("2026-12-28T17:59:00-06:00")).toBe(true);
    expect(await suena("2026-12-28T18:00:00-06:00")).toBe(false);
    expect(await suena("2026-12-27T12:00:00-06:00")).toBe(false); // domingo
    await db.query("update public.users set timezone = 'Europe/Madrid' where id = $1", [lu]);
    expect(await suena("2026-12-28T09:00:00+01:00")).toBe(true);
    expect(await suena("2026-12-28T09:00:00-06:00")).toBe(true); // 16:00 allá
    expect(await suena("2026-12-28T12:00:00-06:00")).toBe(false); // 19:00 allá
  });

  it("si pasa la medianoche, la madrugada es del día en que empezó", async () => {
    await poner(lu, lu, "{5}", "22:00", "06:00");
    expect(await suena("2027-01-01T23:00:00-06:00")).toBe(true); // viernes
    expect(await suena("2027-01-02T05:00:00-06:00")).toBe(true); // sábado de madrugada
    expect(await suena("2027-01-02T23:00:00-06:00")).toBe(false);
    expect(await suena("2027-01-01T05:00:00-06:00")).toBe(false);
  });

  it("fuera de horario no se manda, ni después", async () => {
    await consultarComo(db, lu, "select public.recibir_notificaciones($1, $2, $3)", ["https://web.push.apple.com/lu", "B".repeat(87), "A".repeat(22)]);
    const hoy = (await db.query<{ d: number }>("select extract(dow from now() at time zone 'America/Merida')::int as d")).rows[0].d;
    await poner(lu, lu, `{${(hoy + 3) % 7}}`, "09:00", "18:00");
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    expect(await consultarComo(db, eyder, "select * from public.recoger_notificaciones()")).toEqual([]);
    await db.exec("delete from public.push_hours");
    expect(await consultarComo(db, eyder, "select * from public.recoger_notificaciones()")).toEqual([]);
    await consultarComo(db, eyder, "select public.escribirle($1, 'Hola')", [lu]);
    expect(await consultarComo(db, eyder, "select * from public.recoger_notificaciones()")).toHaveLength(1);
  });

  it("cada quien ve y cambia solo el suyo, y no se guarda uno imposible", async () => {
    await poner(lu, lu, "{1}", "09:00", "18:00");
    expect(await consultarComo(db, eyder, "select * from public.push_hours")).toEqual([]);
    await expect(poner(eyder, lu, "{1}", "09:00", "18:00")).rejects.toThrow(/row-level security/);
    await expect(poner(eyder, eyder, "{}", "09:00", "18:00")).rejects.toThrow(/check constraint/);
    await expect(poner(eyder, eyder, "{7}", "09:00", "18:00")).rejects.toThrow(/check constraint/);
    await expect(poner(eyder, eyder, "{1}", "09:00", "09:00")).rejects.toThrow(/check constraint/);
    await expect(consultarComo(db, null, "select * from public.push_hours")).rejects.toThrow(/permission denied/);
  });
});
