// Paquete 1, punto 5: «Mi etiqueta» contra la migración *_mi_etiqueta.sql, en PGlite.
// Cada llamada corre con el rol `authenticated` y el auth.uid() de esa cuenta, como la API.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let ana: string;

const SIN_PERMISO = /row-level security|permission denied/;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
});

async function nuevaFicha(uid: string, titulo = "Propuesta hotel boutique"): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on)
     select $1, workspace_id, id, id, 0, $2, public.hoy() from public.users where id = $3`,
    [id, titulo, uid],
  );
  return id;
}

async function nuevaEtiqueta(uid: string, nombre: string, color = "#0a84ff"): Promise<string> {
  const id = randomUUID();
  await escribirComo(db, uid, "insert into public.labels (id, owner_id, name, color) values ($1, $2, $3, $4)", [id, uid, nombre, color]);
  return id;
}

const poner = (uid: string, ficha: string, etiqueta: string) =>
  escribirComo(
    db,
    uid,
    `insert into public.task_labels (task_id, user_id, label_id) values ($1, $2, $3)
     on conflict (task_id, user_id) do update set task_id = excluded.task_id, user_id = excluded.user_id, label_id = excluded.label_id`,
    [ficha, uid, etiqueta],
  );
const miEtiquetaDe = async (uid: string, ficha: string) =>
  (await consultarComo<{ label_id: string }>(db, uid, "select label_id from public.task_labels where task_id = $1", [ficha])).map((f) => f.label_id);

describe("Paquete 1 · 5. Mi etiqueta en la base", () => {
  it("se empieza de cero: nadie tiene etiquetas ni fichas etiquetadas", async () => {
    expect(await consultarComo(db, eyder, "select * from public.labels")).toEqual([]);
    expect(await consultarComo(db, eyder, "select * from public.task_labels")).toEqual([]);
  });

  it("creo mis etiquetas y solo yo las veo; nadie crea una a nombre de otro", async () => {
    await nuevaEtiqueta(eyder, "Ventas");
    expect((await consultarComo<{ name: string }>(db, eyder, "select name from public.labels")).map((e) => e.name)).toEqual(["Ventas"]);
    expect(await consultarComo(db, ana, "select * from public.labels")).toEqual([]);
    await expect(
      escribirComo(db, ana, "insert into public.labels (owner_id, name, color) values ($1, 'Ajena', '#0a84ff')", [eyder]),
    ).rejects.toThrow(SIN_PERMISO);
  });

  it("no repito nombre (sin importar mayúsculas), pero otra persona sí puede tener el mismo", async () => {
    await expect(nuevaEtiqueta(eyder, "VENTAS")).rejects.toThrow(/labels_nombre_por_persona/);
    await nuevaEtiqueta(ana, "Ventas");
  });

  it("el nombre va de 1 a 24 letras sin espacios a los lados y el color en hex", async () => {
    await expect(nuevaEtiqueta(eyder, "   ")).rejects.toThrow(/labels_name_check/);
    await expect(nuevaEtiqueta(eyder, " Con espacios ")).rejects.toThrow(/labels_name_check/);
    await expect(nuevaEtiqueta(eyder, "x".repeat(25))).rejects.toThrow(/labels_name_check/);
    await expect(nuevaEtiqueta(eyder, "Rara", "azul")).rejects.toThrow(/labels_color_check/);
  });

  it("cambio el nombre, el color y el icono de la mía; la de otra persona no la toco ni la borro", async () => {
    const mia = await nuevaEtiqueta(eyder, "Producto");
    expect(await escribirComo(db, eyder, "update public.labels set name = 'Producto 2', color = '#34c759', icon = 'star' where id = $1", [mia])).toBe(1);
    expect(await escribirComo(db, ana, "update public.labels set name = 'Hackeada' where id = $1", [mia])).toBe(0);
    expect(await escribirComo(db, ana, "delete from public.labels where id = $1", [mia])).toBe(0);
    await expect(escribirComo(db, eyder, "update public.labels set owner_id = $2 where id = $1", [mia, ana])).rejects.toThrow(SIN_PERMISO);
  });

  it("pongo, cambio y quito mi etiqueta de mi ficha: una por persona y ficha", async () => {
    const ficha = await nuevaFicha(eyder);
    const a = await nuevaEtiqueta(eyder, "Finanzas");
    const b = await nuevaEtiqueta(eyder, "Operación");
    expect(await poner(eyder, ficha, a)).toBe(1);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([a]);
    expect(await poner(eyder, ficha, b)).toBe(1);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([b]);
    expect(await escribirComo(db, eyder, "delete from public.task_labels where task_id = $1 and user_id = $2", [ficha, eyder])).toBe(1);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([]);
  });

  it("no pongo una etiqueta ajena, ni la mía en una ficha ajena, ni a nombre de otra persona", async () => {
    const mia = await nuevaFicha(eyder);
    const deAna = await nuevaFicha(ana, "Ficha de Ana");
    const etiquetaMia = await nuevaEtiqueta(eyder, "Clientes");
    const etiquetaDeAna = await nuevaEtiqueta(ana, "Clientes");
    await expect(poner(eyder, mia, etiquetaDeAna)).rejects.toThrow(SIN_PERMISO);
    await expect(poner(eyder, deAna, etiquetaMia)).rejects.toThrow(SIN_PERMISO);
    await expect(
      escribirComo(db, eyder, "insert into public.task_labels (task_id, user_id, label_id) values ($1, $2, $3)", [mia, ana, etiquetaDeAna]),
    ).rejects.toThrow(SIN_PERMISO);
  });

  it("al enviar una ficha la etiqueta no viaja: yo conservo la mía, quien recibe pone la suya y ninguna ve la del otro", async () => {
    const ficha = await nuevaFicha(eyder, "Cotización para Ana");
    const mia = await nuevaEtiqueta(eyder, "Seguimiento");
    await poner(eyder, ficha, mia);
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2)", [ficha, ana]);

    expect(await miEtiquetaDe(ana, ficha)).toEqual([]); // le llega sin etiqueta
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([mia]); // la mía sigue, para Enviados

    const deAna = await nuevaEtiqueta(ana, "Por revisar");
    expect(await poner(ana, ficha, deAna)).toBe(1);
    expect(await miEtiquetaDe(ana, ficha)).toEqual([deAna]);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([mia]);

    // Como remitente puedo cambiar la mía en lo que envié.
    const otraMia = await nuevaEtiqueta(eyder, "Urgente del mes");
    expect(await poner(eyder, ficha, otraMia)).toBe(1);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([otraMia]);
  });

  it("borrar una etiqueta la quita de mis fichas; borrar la ficha se lleva su etiqueta", async () => {
    const ficha = await nuevaFicha(eyder, "Con etiqueta que se borra");
    const etiqueta = await nuevaEtiqueta(eyder, "Temporal");
    await poner(eyder, ficha, etiqueta);
    expect(await escribirComo(db, eyder, "delete from public.labels where id = $1", [etiqueta])).toBe(1);
    expect(await miEtiquetaDe(eyder, ficha)).toEqual([]);

    const otra = await nuevaEtiqueta(eyder, "Temporal");
    await poner(eyder, ficha, otra);
    expect(await escribirComo(db, eyder, "delete from public.tasks where id = $1", [ficha])).toBe(1);
    const { rows } = await db.query("select 1 from public.task_labels where task_id = $1", [ficha]);
    expect(rows).toEqual([]);
  });

  it("la prioridad y las etiquetas viejas no se borraron: siguen en la base, sin usarse (punto 15)", async () => {
    const { rows } = await db.query<{ column_name: string }>(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'tasks' and column_name in ('priority', 'tag_id') order by 1",
    );
    expect(rows.map((r) => r.column_name)).toEqual(["priority", "tag_id"]);
    const ficha = await nuevaFicha(eyder, "Sin decir prioridad");
    const [{ priority }] = await consultarComo<{ priority: string }>(db, eyder, "select priority::text from public.tasks where id = $1", [ficha]);
    expect(priority).toBe("media");
  });
});
