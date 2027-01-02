// El núcleo de los grupos (src/lib/tablero/nucleo-grupos.ts) contra la base en memoria: que lo que
// manda la app sea lo que la base espera. El cliente de Supabase se imita con lo mínimo que usa.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Sesion } from "../../src/lib/tablero/nucleo";
import { cargarChat, cargarGente, cargarVistos, editarMensaje, reaccionar } from "../../src/lib/tablero/nucleo-delegar";
import * as nucleo from "../../src/lib/tablero/nucleo-grupos";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

vi.mock("server-only", () => ({}));

let db: PGlite;
let ana: Sesion;
let luis: Sesion;
let diego: Sesion;

type Resultado = { data: unknown; error: { message: string } | null };
type Bien = (r: Resultado) => unknown;
type Mal = (e: unknown) => unknown;

function clienteDe(uid: string): Sesion {
  const correr = async (sql: string, valores: unknown[], una = false): Promise<Resultado> => {
    try {
      const filas = await consultarComo<Record<string, unknown>>(db, uid, sql, valores);
      // Como llegan por la red: las fechas en texto.
      const data = JSON.parse(JSON.stringify(filas));
      return { data: una ? (data[0] ?? null) : data, error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } };
    }
  };
  const esJson = (k: string, v: unknown) => v !== null && typeof v === "object" && (!Array.isArray(v) || k === "p_ratos");
  const rpc = (nombre: string, args: Record<string, unknown> = {}) => {
    const k = Object.keys(args);
    const pide = k.map((x, i) => x + " => $" + (i + 1)).join(", ");
    const pedir = async (una: boolean) => {
      const r = await correr("select * from public." + nombre + "(" + pide + ")", k.map((x) => (esJson(x, args[x]) ? JSON.stringify(args[x]) : args[x])), una);
      const f = Array.isArray(r.data) ? (r.data[0] as Record<string, unknown> | undefined) : undefined;
      // Una función que da un solo valor regresa el valor.
      return !una && f && Object.keys(f).length === 1 && nombre in f ? { ...r, data: f[nombre] } : r;
    };
    return { single: () => pedir(true), then: (a: Bien, b: Mal) => pedir(false).then(a, b) };
  };
  const from = (tabla: string) => {
    let campos = "*";
    let una = false;
    let nueva: Record<string, unknown> | null = null;
    const orden: string[] = [];
    const donde: string[] = [];
    const valores: unknown[] = [];
    const leer = () => {
      const filtro = donde.length ? " where " + donde.join(" and ") : "";
      return correr("select " + campos + " from public." + tabla + filtro + (orden.length ? " order by " + orden.join(", ") : ""), valores, una);
    };
    const guardar = (f: Record<string, unknown>) => {
      const k = Object.keys(f);
      const pone = k.map((x) => x + " = excluded." + x).join(", ");
      return correr("insert into public." + tabla + " (" + k.join(", ") + ") values (" + k.map((_, i) => "$" + (i + 1)).join(", ") + ") on conflict (user_id) do update set " + pone, Object.values(f));
    };
    const q: Record<string, unknown> = {
      select: (c: string) => {
        campos = c.replace("users(name)", "(select json_build_object('name', u.name) from public.users u where u.id = user_id) as users");
        return q;
      },
      eq: (c: string, v: unknown) => {
        donde.push(c + " = $" + valores.push(v));
        return q;
      },
      not: (c: string) => {
        donde.push(c + " is not null");
        return q;
      },
      or: () => {
        donde.push("(by_claude or edited_at is not null or reactions is not null)");
        return q;
      },
      order: (c: string) => {
        orden.push(c);
        return q;
      },
      limit: () => q,
      returns: () => q,
      maybeSingle: () => {
        una = true;
        return q;
      },
      upsert: (f: Record<string, unknown>) => {
        nueva = f;
        return q;
      },
      then: (a: Bien, b: Mal) => (nueva ? guardar(nueva) : leer()).then(a, b),
    };
    return q;
  };
  return { supabase: { rpc, from } as unknown as Sesion["supabase"], uid };
}

beforeAll(async () => {
  db = await crearBase();
  ana = clienteDe(await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" }));
  luis = clienteDe(await crearCuenta(db, { correo: "luis@intralabs.ai", nombre: "Luis Peña" }));
  diego = clienteDe(await crearCuenta(db, { correo: "diego@intralabs.ai", nombre: "Diego Lara" }));
});

describe("El núcleo de los grupos", () => {
  it("crear, escribir, etiquetar, leer y salir", async () => {
    const g = randomUUID();
    await nucleo.crearGrupo(ana, { id: g, nombre: " Diseño  web ", miembros: [ana.uid, luis.uid, diego.uid] });
    const suyo = (await nucleo.misGrupos(luis)).grupos[0];
    expect({ ...suyo, miembros: [...suyo.miembros].sort() }).toEqual({ id: g, nombre: "Diseño web", foto: null, miembros: [ana.uid, luis.uid, diego.uid].sort() });

    // El reloj de PGlite va por milisegundos: que escribir no caiga en el mismo que entrar.
    await new Promise((r) => setTimeout(r, 3));
    const { id } = await nucleo.escribirEnGrupo(ana, g, { texto: "@Luis ¿va así?\n  - uno" });
    expect((await db.query<{ mentions: string[] }>("select mentions from public.comments where id = $1", [id])).rows[0].mentions).toEqual([luis.uid]);
    await nucleo.escribirEnGrupo(luis, g, { texto: "Va", respondeA: id });
    await nucleo.escribirEnGrupo(diego, g, { nota: { audio: "AAAA", mime: "audio/webm", segundos: 4 } });
    await reaccionar(luis, id, "👍");
    await editarMensaje(ana, id, "@Luis ¿va así?\n  - dos");

    const chat = (await cargarChat(luis)).filter((m) => m.otro === g);
    expect(chat.find((m) => m.id === id)).toMatchObject({ tipo: "mensaje", autor: ana.uid, texto: "@Luis ¿va así?\n  - dos", editado: true, sinLeer: true, reacciones: { [luis.uid]: "👍" }, fichaId: null });
    expect(chat.find((m) => m.tipo === "grupo")!.hecho).toEqual({ que: "creo" });
    expect(chat.find((m) => m.voz)).toMatchObject({ voz: 4, autor: diego.uid });
    await nucleo.leerGrupo(luis, g);
    expect((await cargarChat(luis)).some((m) => m.sinLeer)).toBe(false);
    // En el grupo, persona por persona y sin mí; quien no está no ve nada.
    const vistos = (await cargarVistos(ana)).filter((v) => v.otro === g);
    expect(vistos.map((v) => v.quien).sort()).toEqual([luis.uid, diego.uid].sort());
    const at = (q: string) => Date.parse(vistos.find((v) => v.quien === q)!.at);
    expect(at(luis.uid)).toBeGreaterThan(at(diego.uid));

    await nucleo.nombrarGrupo(luis, g, "Web");
    await nucleo.ponerFotoDeGrupo(luis, g, "data:image/jpeg;base64,AA");
    await nucleo.salirDelGrupo(luis, g);
    expect((await nucleo.misGrupos(luis)).grupos).toEqual([]);
    await nucleo.agregarAlGrupo(ana, g, [luis.uid]);
    expect((await nucleo.misGrupos(luis)).grupos[0]).toMatchObject({ nombre: "Web", foto: "data:image/jpeg;base64,AA" });
    await expect(nucleo.nombrarGrupo(ana, g, "   ")).rejects.toThrow("Dato inválido");
    await expect(nucleo.escribirEnGrupo(ana, g, { texto: "  " })).rejects.toThrow("Dato inválido");
  });

  it("lo mío y quién está ocupado", async () => {
    const calma = new Date(Date.now() + 3_600_000).toISOString();
    await nucleo.ponerLado(ana, { fijos: [luis.uid], callados: [diego.uid], calmaHasta: calma });
    const { lado } = await nucleo.misGrupos(ana);
    expect({ ...lado, calmaHasta: Date.parse(lado.calmaHasta!) }).toEqual({ fijos: [luis.uid], callados: [diego.uid], calmaHasta: Date.parse(calma) });
    expect((await nucleo.ocupados(luis))[ana.uid].que).toBe("calma");
    const { rows } = await db.query<{ hoy: string }>("select (now() at time zone privado.zona_de($1))::date::text as hoy", [luis.uid]);
    await nucleo.ponerOcupado(luis, rows[0].hoy, [{ que: "junta", de: 0, a: 1440 }]);
    expect((await nucleo.ocupados(ana))[luis.uid].que).toBe("junta");
    await db.query("update public.users set avatar = '1-2-3-4-5-6' where id = $1", [luis.uid]);
    const gente = await cargarGente(ana);
    expect([gente[luis.uid].monito, gente[ana.uid].monito]).toEqual(["1-2-3-4-5-6", undefined]);
  });
});
