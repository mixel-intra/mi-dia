import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { cifrar, descifrar } from "./cifrado";
import { canjear, clienteGoogle, credenciales, ErrorDeGoogle, PERMISOS, SinPermiso, urlDePermiso } from "./google";
import { guardarIda, nuevaIda, verificadorDe } from "./ida-y-vuelta";
import { sincronizar, type Almacen } from "./sincronizar";
import { comoEvento, type Apartado, type EventoGoogle } from "./juntas";
import type { Cliente } from "./google";

const C = { id: "id", secreto: "secreto" };
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });
/** Google contesta esto, en orden; regresa lo que se le pidió. */
function google(...respuestas: Response[]) {
  const pedidos: { metodo: string; url: URL; cuerpo: string; pase: string | null }[] = [];
  vi.stubGlobal("fetch", async (url: URL | string, o: RequestInit) => {
    pedidos.push({ metodo: o.method ?? "GET", url: new URL(url), cuerpo: String(o.body ?? ""), pase: new Headers(o.headers).get("authorization") });
    return respuestas.shift() ?? json({}, 500);
  });
  return pedidos;
}
afterEach(() => vi.unstubAllGlobals());

describe("El permiso de Google", () => {
  it("sin id o sin secreto no se ofrece", () => {
    expect(credenciales("", "x")).toBeNull();
    expect(credenciales("x", undefined)).toBeNull();
    expect(credenciales(" x ", "y\n")).toEqual({ id: "x", secreto: "y" });
  });

  it("pide solo eventos y la lista de calendarios, con estado y PKCE, y que elija la cuenta", () => {
    const u = new URL(urlDePermiso(C, { regreso: "https://midia/api/calendario/google/regreso", estado: "e", verificador: "v" }));
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ client_id: "id", scope: PERMISOS.join(" "), state: "e", code_challenge_method: "S256", access_type: "offline", prompt: "select_account consent" });
    expect(u.search).not.toContain("secreto");
  });

  it("el regreso solo vale para la misma ida y la misma persona", () => {
    const ida = nuevaIda("yo");
    const g = guardarIda(ida);
    expect(verificadorDe(g, ida.estado, "yo")).toBe(ida.verificador);
    for (const [a, b, c] of [[g, "otro", "yo"], [g, ida.estado, "tu"], [undefined, ida.estado, "yo"], ["", "", ""], [g, null, "yo"]] as const) expect(verificadorDe(a, b, c)).toBeNull();
  });

  it("si no marcó todos los permisos, se devuelve lo que dio y no se conecta", async () => {
    const p = google(json({ access_token: "a", refresh_token: "r", expires_in: 3600, scope: PERMISOS[0] }), json({}));
    expect(await canjear(C, "codigo", "v", "https://x/")).toBeNull();
    expect(p[1].url.pathname).toBe("/revoke");
    google(json({ access_token: "a", refresh_token: "r", expires_in: 3600, scope: `${PERMISOS[1]} ${PERMISOS[0]}` }));
    expect(await canjear(C, "codigo", "v", "https://x/")).toEqual({ permiso: "r" });
  });

  it("se guarda cifrado: con otra llave, otro dueño o si lo cambian, no abre", () => {
    const g = cifrar("permiso", "yo", "s");
    expect(g).not.toContain("permiso");
    expect(cifrar("permiso", "yo", "s")).not.toBe(g);
    expect(descifrar(g, "yo", "s")).toBe("permiso");
    expect(descifrar(g, "tu", "s")).toBeNull();
    expect(descifrar(g, "yo", "otro")).toBeNull();
    expect(descifrar(`${g.slice(0, -2)}AA`, "yo", "s")).toBeNull();
    expect(descifrar("", "yo", "s")).toBeNull();
  });
});

describe("Pedirle cosas a Google", () => {
  it("usa el mismo pase mientras dura, y si deja de servir pide otro una sola vez", async () => {
    const p = google(json({ access_token: "uno", expires_in: 3600 }), json({ items: [{ id: "a", primary: true }], nextPageToken: "2" }), json({ items: [{ id: "b" }] }), json({}, 401), json({ access_token: "dos", expires_in: 3600 }), json({ items: [] }));
    const c = clienteGoogle(C, "permiso-1");
    expect((await c.calendarios()).map((x) => x.id)).toEqual(["a", "b"]);
    await c.eventos("ana+x@gmail.com", "2026-12-28", "2027-01-03");
    expect(p.map((x) => x.pase)).toEqual([null, "Bearer uno", "Bearer uno", "Bearer uno", null, "Bearer dos"]);
    expect(p[5].url.pathname).toBe("/calendar/v3/calendars/ana%2Bx%40gmail.com/events");
    expect(Object.fromEntries(p[5].url.searchParams)).toMatchObject({ singleEvents: "true", timeMin: "2026-12-27T00:00:00Z", timeMax: "2027-01-05T00:00:00Z" });
  });

  it("si quitó el permiso lo dice; si Google anda mal, no se confunde con eso", async () => {
    google(json({ error: "invalid_grant" }, 400));
    await expect(clienteGoogle(C, "permiso-2").calendarios()).rejects.toBeInstanceOf(SinPermiso);
    google(json({ access_token: "x", expires_in: 3600 }), json({ error: { errors: [{ reason: "rateLimitExceeded" }] } }, 403));
    await expect(clienteGoogle(C, "permiso-3").calendarios()).rejects.toBeInstanceOf(ErrorDeGoogle);
  });

  it("quitar algo que ya no está no es un error", async () => {
    google(json({ access_token: "x", expires_in: 3600 }), json({}, 410));
    await expect(clienteGoogle(C, "permiso-4").quitar("ev")).resolves.toBeUndefined();
  });
});

// Un Google y una base de mentiras, para probar los dos lados juntos.
const ZONA = "America/Merida";
const HOY = "2026-12-30";
function mundo(filas: Apartado[]) {
  const nube = new Map<string, EventoGoogle>();
  const falta = () => new ErrorDeGoogle(404, "notFound");
  const con = (id: string, e: object) => nube.set(id, { ...nube.get(id), ...e, id });
  const cliente: Cliente = {
    recientes: async () => [], calendarios: async () => [],
    eventos: async () => [],
    mios: async () => [...nube.values()].filter((e) => e.status !== "cancelled"),
    uno: async (id) => nube.get(id) ?? null,
    crear: async (id, e) => {
      if (nube.has(id)) throw new ErrorDeGoogle(409, "duplicate");
      con(id, e);
    },
    cambiar: async (id, e) => {
      if (!nube.has(id)) throw falta();
      con(id, e);
    },
    quitar: async (id) => void con(id, { status: "cancelled" }),
  };
  const base = new Map(filas.map((f) => [f.fichaId, f]));
  const cambia = (b: Apartado, c: Partial<Apartado>) => void base.set(b.fichaId, { ...base.get(b.fichaId)!, ...c });
  const almacen: Almacen = {
    reclamar: async (b, eventoId, cuentaId) => base.get(b.fichaId)?.cuentaId === null && (cambia(b, { eventoId, cuentaId }), true),
    confirmar: async (b) => cambia(b, { listo: true }),
    olvidar: async (b) => cambia(b, { eventoId: null, cuentaId: null, listo: false }),
    mover: async (b, a) => cambia(b, a),
    borrar: async (b) => void base.delete(b.fichaId),
    siguen: async (ids) => [...base.values()].filter((f) => f.eventoId && ids.includes(f.eventoId)).map((f) => `${f.cuentaId}/${f.eventoId}`),
  };
  const contexto = { uid: "yo", zona: ZONA, hoy: HOY, ahora: 680, clientes: new Map([["c", cliente]]), destino: "c" };
  const ir = () => sincronizar([...base.values()], contexto, almacen);
  const viva = () => [...nube.values()].filter((e) => e.status !== "cancelled");
  return { nube, base, cliente, almacen, contexto, ir, viva };
}
const nuevo = (c: Partial<Apartado> = {}): Apartado => ({ fichaId: "f", dia: HOY, de: 720, a: 780, eventoId: null, cuentaId: null, listo: false, titulo: "Propuesta", ...c });

describe("Mi día y Google quedan iguales", () => {
  it("aparto, muevo, muevo allá, termino y vuelvo a abrir el pendiente", async () => {
    const m = mundo([nuevo()]);
    await m.ir();
    expect(m.viva()).toMatchObject([{ summary: "Propuesta", start: { dateTime: "2026-12-30T12:00:00" } }]);
    expect(m.base.get("f")).toMatchObject({ listo: true, cuentaId: "c" });
    // Lo muevo en Mi día.
    m.base.set("f", { ...m.base.get("f")!, de: 900, a: 960, listo: false });
    await m.ir();
    expect(m.viva()).toMatchObject([{ start: { dateTime: "2026-12-30T15:00:00" } }]);
    // Lo muevo en Google: contesta con su diferencia de horas.
    const id = m.base.get("f")!.eventoId!;
    m.nube.set(id, { ...m.nube.get(id)!, start: { dateTime: "2026-12-31T09:00:00-06:00" }, end: { dateTime: "2026-12-31T10:30:00-06:00" } });
    await m.ir();
    expect(m.base.get("f")).toMatchObject({ dia: "2026-12-31", de: 540, a: 630 });
    // Termino el pendiente: se quita de allá. Lo regreso: vuelve, con otro evento.
    m.base.set("f", { ...m.base.get("f")!, titulo: null });
    await m.ir();
    expect(m.viva()).toEqual([]);
    m.base.set("f", { ...m.base.get("f")!, titulo: "Propuesta" });
    await m.ir();
    expect(m.viva()).toHaveLength(1);
    expect(m.base.get("f")!.eventoId).not.toBe(id);
  });

  it("si lo borro en Google se quita de Mi día; si lo quito aquí, de Google", async () => {
    const m = mundo([nuevo(), nuevo({ fichaId: "g", de: 840, a: 900 })]);
    await m.ir();
    await m.cliente.quitar(m.base.get("f")!.eventoId!);
    m.base.delete("g");
    await m.ir();
    expect(m.base.size).toBe(0);
    expect(m.viva()).toEqual([]);
  });

  it("desde dos equipos a la vez no se duplica, y lo recién apartado no se borra por sobrar", async () => {
    const m = mundo([nuevo()]);
    await Promise.all([m.ir(), m.ir()]);
    expect(m.viva()).toHaveLength(1);
    // Se leyó la base antes de apartar: el evento parece sobrar, pero ya tiene dueño.
    await sincronizar([], m.contexto, m.almacen);
    expect(m.viva()).toHaveLength(1);
  });

  it("sin permiso en la cuenta donde se guarda, espera; y si algo falla, lo demás sigue", async () => {
    const m = mundo([nuevo()]);
    await sincronizar([...m.base.values()], { ...m.contexto, clientes: new Map(), destino: null }, m.almacen);
    expect(m.base.get("f")).toMatchObject({ eventoId: null, listo: false });
    const queja = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mala = mundo([nuevo(), nuevo({ fichaId: "g", titulo: "Mala", de: 840, a: 900 })]);
    const { crear } = mala.cliente;
    mala.cliente.crear = async (id, e) => {
      if ((e as ReturnType<typeof comoEvento>).summary === "Mala") throw new ErrorDeGoogle(400, "invalid");
      return crear(id, e);
    };
    await mala.ir();
    expect(mala.viva()).toHaveLength(1);
    expect(mala.base.get("g")).toMatchObject({ eventoId: null, cuentaId: null, listo: false });
    expect(queja).toHaveBeenCalledOnce();
    queja.mockRestore();
  });
});
