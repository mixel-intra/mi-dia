import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ArchivoSubido } from "@/lib/tablero/adjuntos";
import { MOVIMIENTO_VACIO, type Movimiento } from "@/lib/tablero/chats";
import type { Enviado, Mensaje } from "@/lib/tablero/delegar";
import { colocar } from "@/lib/tablero/reglas";
import type { EntradaHistorial, Etiqueta, Ficha, Reloj } from "@/lib/tablero/tipos";
import { buscarIntegrante, crearServidorMcp } from "./herramientas";
import type { Integrante, Puertos } from "./puertos";

// El conector de punta a punta con el cliente MCP real, contra un tablero en memoria que se
// comporta como el núcleo (mismas reglas de reglas.ts).

const HOY = "2026-12-02";
const RELOJ: Reloj = { hoy: HOY, ahora: "2026-12-02T16:00:00.000Z" };

const YO = "11111111-1111-4111-8111-111111111111";
const LARRY = "22222222-2222-4222-8222-222222222222";
const DAVID = "33333333-3333-4333-8333-333333333333";
const EQUIPO: Integrante[] = [
  { id: YO, nombre: "Mixel Ortiz", correo: "mixel@intralabs.ai" },
  { id: LARRY, nombre: "Larry", correo: "larry@intralabs.ai" },
  { id: DAVID, nombre: "David", correo: "david@intralabs.ai" },
];
const ETIQUETAS: Etiqueta[] = [{ id: "44444444-4444-4444-8444-444444444444", name: "Clientes", color: "#0a84ff" }];

function ficha(id: string, col: Ficha["col"], position: number, title: string, extra: Partial<Ficha> = {}): Ficha {
  return {
    id,
    col,
    position,
    title,
    notes: "",
    tagId: null,
    recId: null,
    dueOn: null,
    prevCol: null,
    doneAt: col === "done" ? RELOJ.ahora : null,
    doneOn: col === "done" ? HOY : null,
    sinceOn: "2026-12-01",
    sentBy: null,
    sentAt: null,
    isNew: false,
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
    ...extra,
  };
}

const F1 = "aaaaaaaa-0000-4000-8000-000000000001";
const F2 = "aaaaaaaa-0000-4000-8000-000000000002";
const F3 = "aaaaaaaa-0000-4000-8000-000000000003";

const VENTAS = "66666666-6666-4666-8666-666666666666";
const DISENO = "77777777-7777-4777-8777-777777777777";
const ROBOT = "88888888-8888-4888-8888-888888888888";
const dicho = (id: string, otro: string, autor: string, texto: string, at: string, extra: Partial<Movimiento> = {}): Movimiento => ({ ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro, autor, texto, at, ...extra });

const CLAVE = `${YO}/55555555-5555-4555-8555-555555555555`;

class TableroEnMemoria implements Puertos {
  yo = { id: YO, correo: "mixel@intralabs.ai" };
  fichas: Ficha[] = [
    ficha(F1, "todo", 0, "Revisar la landing de CEFEMEX", { dueOn: "2026-12-05" }),
    ficha(F2, "doing", 0, "Llamar a Kenia", { statusText: "Esperando respuesta", progress: 40 }),
    ficha(F3, "inbox", 0, "Rooftop 107", { sentBy: LARRY, sentAt: RELOJ.ahora, isNew: true }),
  ];
  enviadas: { id: string; para: string; vistoBueno?: boolean }[] = [];
  borradas: string[] = [];
  mensajes: Mensaje[] = [];
  toques: string[] = [];
  misEnviados: Enviado[] = [];
  vistos: string[] = [];
  regresadas: { id: string; motivo: string }[] = [];

  async equipo() {
    return EQUIPO;
  }
  async etiquetas() {
    return ETIQUETAS;
  }
  async reloj() {
    return RELOJ;
  }
  async tablero() {
    return [...this.fichas].sort((a, b) => a.position - b.position);
  }
  async crear(f: Ficha) {
    this.fichas.push(f);
    return [f];
  }
  async mover(id: string, col: Ficha["col"], position: number, reacomodo: { id: string; position: number }[]) {
    const actual = this.fichas.find((f) => f.id === id)!;
    const movida = colocar(actual, col, position, RELOJ);
    this.fichas = this.fichas.map((f) => (f.id === id ? movida : f));
    for (const r of reacomodo) this.fichas = this.fichas.map((f) => (f.id === r.id ? { ...f, position: r.position } : f));
    return [movida];
  }
  async editar(id: string, cambios: Partial<Ficha>) {
    this.fichas = this.fichas.map((f) => (f.id === id ? { ...f, ...cambios } : f));
    return [this.fichas.find((f) => f.id === id)!];
  }
  async eliminar(id: string) {
    this.borradas.push(id);
    this.fichas = this.fichas.filter((f) => f.id !== id);
  }
  async estatus(id: string, texto: string) {
    return this.editar(id, { statusText: texto });
  }
  async avance(id: string, valor: number | null) {
    return this.editar(id, { progress: valor });
  }
  async historial(): Promise<EntradaHistorial[]> {
    return [];
  }
  async vistoBueno(id: string) {
    this.vistos.push(id);
  }
  async regresar(id: string, motivo: string) {
    this.regresadas.push({ id, motivo });
  }
  async enviar(id: string, para: string, vistoBueno?: boolean) {
    this.enviadas.push({ id, para, ...(vistoBueno ? { vistoBueno } : {}) });
    this.fichas = this.fichas.filter((f) => f.id !== id);
  }
  async retirar(id: string) {
    return [ficha(id, "todo", -1, "Regresada")];
  }
  async enviados(): Promise<Enviado[]> {
    return this.misEnviados;
  }
  subidos: string[] = [];
  pegados: { a: string; nombre: string; mime: string; ruta: string }[] = [];
  async prepararSubida() {
    return { ruta: CLAVE, url: "https://base.supabase.co/storage/v1/object/upload/sign/adjuntos/x?token=t" };
  }
  async subirTexto(contenido: string) {
    this.subidos.push(contenido);
    return CLAVE;
  }
  async adjuntar(a: string, { nombre, mime, ruta }: ArchivoSubido) {
    this.pegados.push({ a, nombre, mime, ruta });
  }
  async mandarArchivo(a: string, archivo: ArchivoSubido) {
    await this.adjuntar(a, archivo);
  }
  async archivos(id: string) {
    return this.pegados
      .filter((x) => x.a === id)
      .map((x) => ({ id: x.ruta, nombre: x.nombre, mime: x.mime, bytes: 48_000, ancho: null, alto: null, url: "", chica: null }));
  }
  async conversacion() {
    return this.mensajes;
  }
  async comentar(id: string, texto: string) {
    const m: Mensaje = { id: "m1", autor: YO, tipo: "message", texto, at: RELOJ.ahora };
    this.mensajes.push(m);
    return m;
  }
  directos: { persona: string; texto: string }[] = [];
  async escribirle(persona: string, texto: string) {
    this.directos.push({ persona, texto });
  }
  enGrupo: { grupo: string; texto: string }[] = [];
  misGrupos = [
    { id: VENTAS, nombre: "Ventas", miembros: [YO, LARRY, DAVID] },
    { id: DISENO, nombre: "Diseño", miembros: [YO, LARRY] },
  ];
  platicas: Movimiento[] = [];
  async grupos() {
    return { grupos: this.misGrupos, callados: [DISENO] };
  }
  async chat() {
    return this.platicas;
  }
  async robots() {
    return [{ id: ROBOT, nombre: "Leads" }];
  }
  async zona() {
    return "America/Mexico_City";
  }
  async escribirEnGrupo(grupo: string, texto: string) {
    this.enGrupo.push({ grupo, texto });
  }
  async mandarArchivoAGrupo(a: string, archivo: ArchivoSubido) {
    await this.adjuntar(a, archivo);
  }
  async toque(id: string) {
    this.toques.push(id);
  }
  async avisos() {
    return [];
  }
}

let tablero: TableroEnMemoria;
let cliente: Client;

beforeEach(async () => {
  tablero = new TableroEnMemoria();
  const servidor = crearServidorMcp(tablero);
  const [delCliente, delServidor] = InMemoryTransport.createLinkedPair();
  await servidor.connect(delServidor);
  cliente = new Client({ name: "prueba", version: "1.0.0" });
  await cliente.connect(delCliente);
});

afterEach(async () => {
  await cliente.close();
});

async function llamar(name: string, args: Record<string, unknown> = {}) {
  const r = await cliente.callTool({ name, arguments: args });
  const texto = (r.content as { type: string; text: string }[]).map((c) => c.text).join("\n");
  return { texto, error: Boolean(r.isError) };
}

describe("Conector de Claude: herramientas", () => {
  it("publica las herramientas del tablero, y solo borrar se marca como destructiva", async () => {
    const { tools } = await cliente.listTools();
    const nombres = tools.map((t) => t.name).sort();
    expect(nombres).toEqual(
      [
        "cambiar_avance",
        "cambiar_estatus",
        "comentar",
        "crear_ficha",
        "dar_toque",
        "dar_visto_bueno",
        "regresar_ficha",
        "editar_ficha",
        "eliminar_ficha",
        "enviar_ficha",
        "escribir_mensaje",
        "adjuntar_archivo",
        "preparar_archivo",
        "mover_ficha",
        "retirar_ficha",
        "ver_avisos",
        "ver_chat",
        "ver_chats",
        "ver_enviados",
        "ver_equipo",
        "ver_ficha",
        "ver_tablero",
      ].sort(),
    );
    const destructivas = tools.filter((t) => t.annotations?.destructiveHint).map((t) => t.name);
    expect(destructivas).toEqual(["eliminar_ficha"]);
    const soloLectura = tools.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name).sort();
    expect(soloLectura).toEqual(["ver_avisos", "ver_chat", "ver_chats", "ver_enviados", "ver_equipo", "ver_ficha", "ver_tablero"]);
  });

  it("escribir_mensaje va al chat con esa persona; a mí o a quien no existe, no", async () => {
    const { texto, error } = await llamar("escribir_mensaje", { para: "larry", texto: "¿Comemos hoy?" });
    expect(error).toBe(false);
    expect(texto).toContain("Larry");
    expect(tablero.directos).toEqual([{ persona: LARRY, texto: "¿Comemos hoy?" }]);
    expect((await llamar("escribir_mensaje", { para: "Mixel", texto: "Hola" })).error).toBe(true);
    expect((await llamar("escribir_mensaje", { para: "Nadie", texto: "Hola" })).error).toBe(true);
    expect(tablero.directos).toHaveLength(1);
  });

  it("escribir_mensaje en un grupo: por su nombre completo o su id, y dice a quién etiquetó", async () => {
    const r = await llamar("escribir_mensaje", { grupo: "diseno", texto: "Ya quedó, @Larry" });
    expect(r).toMatchObject({ error: false, texto: expect.stringContaining("«Diseño»") });
    expect(r.texto).toContain("Etiqueté a Larry.");
    expect((await llamar("escribir_mensaje", { grupo: VENTAS, texto: "Hola @Pedro" })).texto).toContain("No etiqueté a nadie.");
    expect(tablero.enGrupo).toEqual([{ grupo: DISENO, texto: "Ya quedó, @Larry" }, { grupo: VENTAS, texto: "Hola @Pedro" }]);
    for (const mal of [{ grupo: "Vent" }, { grupo: "Otro" }, {}, { grupo: "Ventas", para: "larry" }]) expect((await llamar("escribir_mensaje", { ...mal, texto: "Hola" })).error, JSON.stringify(mal)).toBe(true);
    tablero.misGrupos.push({ id: ROBOT, nombre: "ventas", miembros: [YO] });
    expect((await llamar("escribir_mensaje", { grupo: "Ventas", texto: "Hola" })).texto).toContain("Hay varios grupos");
    expect(tablero.enGrupo).toHaveLength(2);
    expect(tablero.directos).toEqual([]);
  });

  it("un archivo también va a un grupo", async () => {
    expect((await llamar("adjuntar_archivo", { grupo: "Ventas", nombre: "Notas.md", contenido: "# Notas" })).texto).toContain("al grupo «Ventas»");
    expect(tablero.pegados).toEqual([{ a: VENTAS, nombre: "Notas.md", mime: "text/markdown", ruta: CLAVE }]);
  });

  it("ver_chats: mis grupos con su gente, las personas, lo último y lo que falta por leer", async () => {
    tablero.platicas = [
      dicho("1", VENTAS, LARRY, "Hola", "2026-12-01T18:00:00Z"),
      dicho("2", VENTAS, ROBOT, "Lead nuevo\nBoda", "2026-12-02T15:05:00Z", { sinLeer: true }),
      dicho("3", LARRY, YO, "¿Va?", "2026-12-01T18:00:00Z"),
      dicho("4", YO, YO, "Nota para mí", "2026-12-02T15:00:00Z"),
    ];
    const { texto } = await llamar("ver_chats");
    expect(texto.split("\n")).toEqual([
      "Grupos:",
      `- «Ventas» (id: ${VENTAS}) · con Larry, David · 1 sin leer · Hoy 9:05 · Leads: Lead nuevo Boda`,
      `- «Diseño» (id: ${DISENO}) · con Larry · en silencio`,
      "",
      "Personas:",
      "- Larry · Ayer 12:00 · Tú: ¿Va?",
    ]);
  });

  it("ver_chat: lo último en orden, con quién lo dijo, a qué responde y qué no he leído", async () => {
    tablero.platicas = [
      dicho("3", VENTAS, ROBOT, "Lead nuevo", "2026-12-02T15:05:00Z", { sinLeer: true }),
      dicho("1", VENTAS, LARRY, "¿Quién lo toma?", "2026-12-01T18:00:00Z"),
      dicho("2", VENTAS, YO, "Yo", "2026-12-01T18:01:00Z", { respondeA: "1" }),
      dicho("0", VENTAS, LARRY, "", "2026-11-30T18:00:00Z", { tipo: "grupo", hecho: { que: "creo" } }),
      dicho("5", LARRY, LARRY, "Nota de voz", "2026-12-02T15:05:00Z", { voz: 12 }),
      dicho("6", LARRY, LARRY, "Ahí va", "2026-12-02T15:06:00Z", { fichaId: F3, titulo: "Rooftop 107" }),
    ];
    expect((await llamar("ver_chat", { grupo: "Ventas" })).texto.split("\n")).toEqual([
      "Grupo «Ventas»",
      "- 30 nov 12:00 · Larry creó el grupo",
      "- Ayer 12:00 · Larry: ¿Quién lo toma?",
      "- Ayer 12:01 · Tú: Yo (responde a «¿Quién lo toma?»)",
      "- Hoy 9:05 · Leads: Lead nuevo (sin leer)",
    ]);
    expect((await llamar("ver_chat", { grupo: "Ventas", cuantos: 1 })).texto).toBe("Grupo «Ventas»: los últimos 1 de 4\n- Hoy 9:05 · Leads: Lead nuevo (sin leer)");
    expect((await llamar("ver_chat", { persona: "larry" })).texto).toContain("Larry: [nota de voz de 12 s]\n- Hoy 9:06 · Larry (sobre «Rooftop 107»): Ahí va");
    expect((await llamar("ver_chat", { persona: "David" })).texto).toContain("todavía no hay mensajes");
    for (const mal of [{}, { persona: "larry", grupo: "Ventas" }, { persona: "Mixel" }, { grupo: "Vent" }]) expect((await llamar("ver_chat", mal)).error).toBe(true);
  });

  it("un archivo que ya existe: da dónde subirlo y luego lo pone en la ficha, y ver_ficha lo enseña", async () => {
    const { texto } = await llamar("preparar_archivo");
    expect(texto).toContain(`Clave del archivo: ${CLAVE}`);
    expect(texto).toContain('--upload-file "RUTA_DEL_ARCHIVO" "https://base.supabase.co/');
    const r = await llamar("adjuntar_archivo", { ficha: F1, nombre: "Brief Nikché.pdf", clave: CLAVE });
    expect(r).toMatchObject({ error: false, texto: expect.stringContaining("Revisar la landing de CEFEMEX") });
    expect(tablero.pegados).toEqual([{ a: F1, nombre: "Brief Nikché.pdf", mime: "application/pdf", ruta: CLAVE }]);
    expect((await llamar("ver_ficha", { id: F1 })).texto).toContain("Archivos:\n- Brief Nikché.pdf (47 KB)");
  });

  it("un texto que escribió Claude se manda directo, también al chat de alguien", async () => {
    expect((await llamar("adjuntar_archivo", { para: "larry", nombre: "Notas.md", contenido: "# Notas" })).error).toBe(false);
    expect(tablero.subidos).toEqual(["# Notas"]);
    expect(tablero.pegados).toEqual([{ a: LARRY, nombre: "Notas.md", mime: "text/markdown", ruta: CLAVE }]);
  });

  it("si no se sabe a dónde va o qué es, no sube nada", async () => {
    const bien = { nombre: "a.md", contenido: "x" };
    for (const mal of [
      bien,
      { ...bien, ficha: F1, para: "larry" },
      { ...bien, grupo: "Ventas", para: "larry" },
      { ...bien, grupo: "No existe" },
      { ficha: F1, nombre: "a.md" },
      { ...bien, ficha: F1, clave: CLAVE },
      { ...bien, ficha: F1, nombre: "a.pdf" },
      { ...bien, ficha: "aaaaaaaa-0000-4000-8000-00000000000f" },
      { ...bien, para: "Mixel" },
      { ...bien, para: "Nadie" },
      { ficha: F1, nombre: "a.pdf", clave: "../../otra" },
    ])
      expect((await llamar("adjuntar_archivo", mal)).error, JSON.stringify(mal)).toBe(true);
    expect(tablero.subidos).toEqual([]);
    expect(tablero.pegados).toEqual([]);
  });

  it("ver_tablero muestra cada columna con sus fichas, ids y quién envió", async () => {
    const { texto, error } = await llamar("ver_tablero");
    expect(error).toBe(false);
    expect(texto).toContain("Tablero de Mixel Ortiz. Hoy es 2026-12-02.");
    expect(texto).toContain("Por hacer [por_hacer] (1)");
    expect(texto).toContain(`«Revisar la landing de CEFEMEX» (id: ${F1}) · vence 2026-12-05`);
    expect(texto).toContain("estatus: «Esperando respuesta» · avance 40%");
    expect(texto).toContain("te la envió Larry · nueva, sin abrir");
    expect(texto).toContain("Hecho [hecho] (0)\n- (vacía)");
  });

  it("ver_tablero con una columna muestra solo esa", async () => {
    const { texto } = await llamar("ver_tablero", { columna: "hoy" });
    expect(texto).toContain("Hoy [hoy] (1)");
    expect(texto).not.toContain("Por hacer");
  });

  it("crear_ficha la pone arriba de Por hacer, con su etiqueta", async () => {
    const { texto, error } = await llamar("crear_ficha", { titulo: "  Cotizar a GOES  ", etiqueta: "clientes" });
    expect(error).toBe(false);
    expect(texto).toMatch(/^Listo, creé «Cotizar a GOES» en Por hacer \(id: [0-9a-f-]{36}\)\.$/);
    const nueva = tablero.fichas.find((f) => f.title === "Cotizar a GOES")!;
    expect(nueva).toMatchObject({ col: "todo", tagId: ETIQUETAS[0].id, sinceOn: HOY });
    expect(nueva.position).toBeLessThan(tablero.fichas.find((f) => f.id === F1)!.position);
  });

  it("crear_ficha con una etiqueta que no existe dice cuáles hay", async () => {
    const { texto, error } = await llamar("crear_ficha", { titulo: "Algo", etiqueta: "Urgente" });
    expect(error).toBe(true);
    expect(texto).toBe("No existe la etiqueta «Urgente». Las que hay: Clientes.");
    expect(tablero.fichas).toHaveLength(3);
  });

  it("mover_ficha a hecho la termina hoy y recuerda de dónde venía", async () => {
    const { texto } = await llamar("mover_ficha", { id: F2, columna: "hecho" });
    expect(texto).toBe("Listo, «Llamar a Kenia» pasó de Hoy a Hecho.");
    expect(tablero.fichas.find((f) => f.id === F2)).toMatchObject({ col: "done", doneOn: HOY, prevCol: "doing", sinceOn: HOY });
  });

  it("no deja mover a Recibidos ni tocar fichas que no son tuyas", async () => {
    const aRecibidos = await llamar("mover_ficha", { id: F1, columna: "recibidos" });
    expect(aRecibidos.error).toBe(true);
    const ajena = await llamar("mover_ficha", { id: "bbbbbbbb-0000-4000-8000-000000000009", columna: "hoy" });
    expect(ajena).toEqual({ error: true, texto: "No encontré esa ficha en tu tablero. Usa ver_tablero para ver los ids." });
  });

  it("editar_ficha cambia solo lo que se pide y null quita el vencimiento", async () => {
    await llamar("editar_ficha", { id: F1, vence: null, notas: "Ver el formulario" });
    expect(tablero.fichas.find((f) => f.id === F1)).toMatchObject({ dueOn: null, notes: "Ver el formulario" });
    const nada = await llamar("editar_ficha", { id: F1 });
    expect(nada).toEqual({ error: true, texto: "No dijiste qué cambiar." });
  });

  it("cambiar_avance redondea de 5 en 5", async () => {
    const { texto } = await llamar("cambiar_avance", { id: F2, avance: 62 });
    expect(texto).toBe("Listo, «Llamar a Kenia» va en 60%.");
  });

  it("enviar_ficha encuentra a la persona por nombre o correo, sin acentos ni mayúsculas", async () => {
    const { texto } = await llamar("enviar_ficha", { id: F1, para: "larry" });
    expect(texto).toBe("Listo, le envié «Revisar la landing de CEFEMEX» a Larry.");
    expect(tablero.enviadas).toEqual([{ id: F1, para: LARRY }]);
  });

  it("enviar_ficha no deja enviarte a ti ni a alguien que no existe", async () => {
    expect(await llamar("enviar_ficha", { id: F2, para: "Mixel" })).toEqual({
      error: true,
      texto: "No puedes enviarte una ficha a ti.",
    });
    const nadie = await llamar("enviar_ficha", { id: F2, para: "Joss" });
    expect(nadie.error).toBe(true);
    expect(nadie.texto).toContain("El equipo: Mixel Ortiz, Larry, David.");
    expect(tablero.enviadas).toEqual([]);
  });

  it("eliminar_ficha borra solo fichas de tu tablero", async () => {
    expect((await llamar("eliminar_ficha", { id: F1 })).texto).toBe("Listo, eliminé «Revisar la landing de CEFEMEX».");
    expect(tablero.borradas).toEqual([F1]);
    const ajena = await llamar("eliminar_ficha", { id: "bbbbbbbb-0000-4000-8000-000000000009" });
    expect(ajena.error).toBe(true);
    expect(tablero.borradas).toEqual([F1]);
  });

  describe("visto bueno", () => {
    const E1 = "cccccccc-0000-4000-8000-000000000001";
    const enviado = (extra: Partial<Enviado> = {}): Enviado => ({
      id: E1,
      para: LARRY,
      title: "Factura de la tele",
      col: "done",
      sinceOn: HOY,
      doneOn: HOY,
      sentAt: RELOJ.ahora,
      statusText: "",
      statusAt: null,
      progress: null,
      mensajes: 0,
      noLeidos: 0,
      toqueDia: null,
      toqueActivo: false,
      vistoCol: "done",
      pideOk: true,
      okAt: null,
      progressFrom: null,
      progressFromOn: null,
      ...extra,
    });

    it("ver_enviados dice qué espera mi visto bueno; dar_visto_bueno lo aprueba", async () => {
      tablero.misEnviados = [enviado()];
      expect((await llamar("ver_enviados")).texto).toContain("falta tu visto bueno");
      expect((await llamar("dar_visto_bueno", { id: E1 })).texto).toBe("Listo, diste tu visto bueno a «Factura de la tele» de Larry.");
      expect(tablero.vistos).toEqual([E1]);
    });

    it("regresar_ficha pide el motivo y lo manda", async () => {
      tablero.misEnviados = [enviado()];
      expect((await llamar("regresar_ficha", { id: E1, motivo: "   " })).error).toBe(true);
      expect((await llamar("regresar_ficha", { id: E1, motivo: " Falta el  RFC " })).error).toBe(false);
      expect(tablero.regresadas).toEqual([{ id: E1, motivo: "Falta el RFC" }]);
    });

    it("si no espera mi visto bueno (o no la envié yo), no hace nada", async () => {
      tablero.misEnviados = [enviado({ col: "doing", doneOn: null })];
      expect((await llamar("dar_visto_bueno", { id: E1 })).texto).toContain("no está esperando tu visto bueno");
      expect((await llamar("regresar_ficha", { id: F1, motivo: "x" })).error).toBe(true);
      expect(tablero.vistos).toEqual([]);
      expect(tablero.regresadas).toEqual([]);
    });

    it("enviar_ficha puede pedir visto bueno; lo que cerré y espera el de otro dice «en espera»", async () => {
      await llamar("enviar_ficha", { id: F1, para: "Larry", pedir_visto_bueno: true });
      expect(tablero.enviadas).toEqual([{ id: F1, para: LARRY, vistoBueno: true }]);
      tablero.fichas.push(ficha("aaaaaaaa-0000-4000-8000-000000000009", "done", 0, "Artes", { sentBy: DAVID, pideOk: true, okAt: null }));
      expect((await llamar("ver_tablero", { columna: "hecho" })).texto).toContain("en espera del visto bueno de David");
    });
  });

  it("un id mal escrito se rechaza antes de tocar nada", async () => {
    const r = await llamar("eliminar_ficha", { id: "la-de-kenia" });
    expect(r.error).toBe(true);
    expect(tablero.borradas).toEqual([]);
  });

  it("ver_ficha de una recibida trae la conversación", async () => {
    tablero.mensajes.push({ id: "m0", autor: LARRY, tipo: "message", texto: "¿Cómo vas?", at: RELOJ.ahora });
    const { texto } = await llamar("ver_ficha", { id: F3 });
    expect(texto).toContain("En tu tablero, columna Recibidos [recibidos]:");
    expect(texto).toContain("Conversación:\n- 2026-12-02T16:00:00.000Z · Larry: ¿Cómo vas?");
  });
});

describe("Buscar a alguien del equipo", () => {
  it("por nombre completo, primer nombre o usuario del correo", () => {
    expect(buscarIntegrante(EQUIPO, "mixel ortiz").id).toBe(YO);
    expect(buscarIntegrante(EQUIPO, "MIXEL").id).toBe(YO);
    expect(buscarIntegrante(EQUIPO, "david@intralabs.ai").id).toBe(DAVID);
  });
  it("si varias personas coinciden, pregunta cuál", () => {
    const conDosDavid = [
      { id: DAVID, nombre: "David Lara", correo: "dlara@intralabs.ai" },
      { id: "55555555-5555-4555-8555-555555555555", nombre: "David Ruiz", correo: "druiz@intralabs.ai" },
    ];
    expect(() => buscarIntegrante(conDosDavid, "david")).toThrow("Hay varias personas que coinciden con «david»: David Lara, David Ruiz. ¿Cuál?");
    expect(buscarIntegrante(conDosDavid, "ruiz").nombre).toBe("David Ruiz");
  });
  it("nunca por las primeras letras: así no le llega a otra persona por error", () => {
    expect(() => buscarIntegrante(EQUIPO, "lar")).toThrow("No hay nadie en el equipo que se llame «lar»");
  });
});
