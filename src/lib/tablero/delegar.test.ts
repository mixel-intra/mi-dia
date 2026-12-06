// Casos de docs/02, secciones 3, 4 y 5, en las reglas puras y en el repositorio en memoria.
import { describe, expect, it } from "vitest";
import { enviosDePrueba, recibidasDePrueba } from "./datos-de-prueba";
import {
  avanceDeEnviados,
  lineaDeEnviado,
  meToca,
  resumenDePersona,
  agruparEnviados,
  etiquetasDeEnviados,
  aplicarPendiente,
  esperaVistoBueno,
  motivoDeRegreso,
  contarNoLeidos,
  estadoEnviado,
  novedadesEnviados,
  puedoDarToque,
  regresarRetirada,
  resumenEnviados,
  textoEnviado,
  type Enviado,
  type Mensaje,
} from "./delegar";
import { relojDe } from "./fechas";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";
import type { Ficha } from "./tipos";

const HOY = "2026-12-01";
const ZONA = "America/Merida";
const enviados = () => enviosDePrueba(HOY).map((e) => e.enviado);
const por = (titulo: string) => enviados().find((e) => e.title.startsWith(titulo))!;

describe("02 · 3. Enviados (el remitente)", () => {
  it("en Recibidos: «Recibido», «aún sin acomodar» con menos de 2 días, «sigue sin acomodar» (resaltado) con 2 o más", () => {
    expect(estadoEnviado(por("Fotos del equipo"), HOY, ZONA)).toEqual({ texto: "Recibido", rezagado: false, nota: "aún sin acomodar" });
    expect(estadoEnviado(por("Agendar llamada"), HOY, ZONA)).toEqual({ texto: "Recibido", rezagado: true, nota: "sigue sin acomodar" });
    expect(textoEnviado(por("Agendar llamada"), HOY, ZONA)).toBe("Enviado hace 3 días");
  });

  it("en otra columna: el nombre de la columna y «ahí desde…»; en Hecho: «hecho ayer»", () => {
    expect(estadoEnviado(por("Enviar accesos"), HOY, ZONA)).toEqual({ texto: "Hoy", rezagado: false, nota: "ahí desde ayer" });
    expect(estadoEnviado(por("Probar el flujo"), HOY, ZONA)).toEqual({ texto: "Por hacer", rezagado: false, nota: "ahí desde hoy" });
    expect(estadoEnviado(por("Reporte de leads"), HOY, ZONA)).toEqual({ texto: "Hecho", rezagado: false, nota: "hecho ayer" });
  });

  it("encabezado: «6 enviados · 1 hecho · 2 sin acomodar»", () => {
    expect(resumenEnviados(enviados())).toBe("6 enviados · 1 hecho · 2 sin acomodar");
    expect(resumenEnviados([])).toBe("");
  });

  it("por persona; por defecto «Abiertos», luego «Hechos» y «Todos»; varias personas a la vez", () => {
    const personas = ["ana", "diego", "sofia", "luis"];
    const abiertos = agruparEnviados(enviados(), personas, { personas: [], estado: "open" });
    expect(abiertos.map((g) => g.persona)).toEqual(["ana", "diego", "sofia", "luis"]);
    expect(abiertos.find((g) => g.persona === "diego")).toMatchObject({ total: 2, hechos: 1 });
    expect(abiertos.flatMap((g) => g.filas).some((e) => e.col === "done")).toBe(false);
    // dentro de cada persona, en el orden de las columnas
    expect(abiertos[0].filas.map((e) => e.col)).toEqual(["inbox", "doing"]);
    expect(agruparEnviados(enviados(), personas, { personas: [], estado: "done" }).map((g) => g.persona)).toEqual(["diego"]);
    expect(agruparEnviados(enviados(), personas, { personas: ["ana", "luis"], estado: "all" }).map((g) => g.persona)).toEqual(["ana", "luis"]);
  });

  it("novedades: lo que cambió de columna desde la última vez y los mensajes sin leer", () => {
    // «Reporte de leads» pasó de En revisión a Hecho; «Enviar accesos» tiene 1 sin leer
    expect(novedadesEnviados(enviados())).toBe(2);
  });
});

describe("02 · 4. Conversación", () => {
  const m = (autor: string, at: string, tipo: Mensaje["tipo"] = "message"): Mensaje => ({ id: at, autor, tipo, texto: "x", at });
  it("Ana escribe → 1 sin leer → al abrir, 0; los propios y los toques nunca cuentan", () => {
    const hilo = [m("eyder", "2026-12-01T10:00:00Z"), m("ana", "2026-12-01T11:00:00Z"), m("ana", "2026-12-01T12:00:00Z", "nudge")];
    expect(contarNoLeidos(hilo, "eyder", null)).toBe(1);
    expect(contarNoLeidos(hilo, "eyder", "2026-12-01T11:30:00Z")).toBe(0);
    expect(contarNoLeidos(hilo, "ana", null)).toBe(1);
  });
});

describe("02 · 5. El toque", () => {
  const e = (o: Partial<Enviado>): Enviado => ({ ...por("Enviar accesos"), ...o });
  it("uno por pendiente por día; otro día sí; nunca en Hecho", () => {
    expect(puedoDarToque(e({ toqueDia: null }), HOY)).toBe(true);
    expect(puedoDarToque(e({ toqueDia: HOY }), HOY)).toBe(false);
    expect(puedoDarToque(e({ toqueDia: "2026-11-30" }), HOY)).toBe(true);
    expect(puedoDarToque(e({ col: "done" }), HOY)).toBe(false);
  });
});

describe("Retirar", () => {
  it("regresa arriba de mi Por hacer, sin remitente", () => {
    const mia = (id: string, position: number): Ficha => ({ ...enviosDePrueba(HOY)[0].ficha, id, col: "todo", position, sentBy: null, sentAt: null, isNew: false });
    const retirada = { ...enviosDePrueba(HOY)[0].ficha };
    const tablero = regresarRetirada([mia("a", 0), mia("b", 1)], retirada, { hoy: HOY, ahora: `${HOY}T16:00:00Z` });
    const r = tablero.find((f) => f.id === retirada.id)!;
    expect(r).toMatchObject({ col: "todo", sentBy: null, sentAt: null, isNew: false, sinceOn: HOY });
    expect(r.position).toBeLessThan(0);
  });
});

describe("Repositorio en memoria", () => {
  it("enviar, ver en Enviados, conversar, un toque por día y retirar solo en Recibidos", async () => {
    const repo = repositorioDelegarEnMemoria("eyder", ZONA, [], recibidasDePrueba(HOY));
    const ficha = { ...enviosDePrueba(HOY)[0].ficha, id: "nueva", sentBy: null, sentAt: null, col: "todo" as const };
    await repo.enviar(ficha, "ana");
    let [enviado] = await repo.enviados();
    expect(enviado).toMatchObject({ id: "nueva", para: "ana", col: "inbox", vistoCol: "inbox", mensajes: 0 });

    await repo.comentar("nueva", "  ¿Te   late?  ");
    expect((await repo.conversacion("nueva")).map((x) => x.texto)).toEqual(["¿Te late?"]);

    await repo.toque("nueva");
    await expect(repo.toque("nueva")).rejects.toThrow(/Ya diste un toque hoy/);
    [enviado] = await repo.enviados();
    expect(enviado).toMatchObject({ mensajes: 1, toqueActivo: true });
    expect((await repo.conversacion("nueva")).filter((x) => x.tipo === "nudge")).toHaveLength(1);

    const [regresa] = await repo.retirar("nueva");
    expect(regresa).toMatchObject({ col: "todo", sentBy: null });
    expect(await repo.enviados()).toEqual([]);
    await expect(repo.enviar({ ...ficha, sentBy: "diego" }, "ana")).rejects.toThrow(/reenviar/);
  });

  it("la recibida con toque: «Urge» y 1 sin leer; al abrirla queda vista y al leerla 0", async () => {
    const repo = repositorioDelegarEnMemoria("eyder", ZONA, [], recibidasDePrueba(HOY));
    const id = Object.keys(recibidasDePrueba(HOY))[0];
    expect((await repo.conversaciones([id]))[id]).toEqual({ total: 1, noLeidos: 1, urgePor: "diego", urgeSinVer: true });
    await repo.abrir(id);
    await repo.leer(id);
    expect((await repo.conversaciones([id]))[id]).toEqual({ total: 1, noLeidos: 0, urgePor: "diego", urgeSinVer: false });
  });
});

describe("Paquete 1 · 7. Visto bueno", () => {
  const conVisto = () => enviosDePrueba(HOY, true);
  const repo = () => repositorioDelegarEnMemoria("eyder", ZONA, conVisto(), {}, []);
  const leads = async (r: ReturnType<typeof repo>) => (await r.enviados()).find((e) => e.title.startsWith("Reporte de leads"))!;

  it("espera mi respuesta solo si lo pedí, ya la cerraron y no he respondido", () => {
    expect(esperaVistoBueno({ pideOk: true, col: "done", okAt: null })).toBe(true);
    expect(esperaVistoBueno({ pideOk: false, col: "done", okAt: null })).toBe(false);
    expect(esperaVistoBueno({ pideOk: true, col: "review", okAt: null })).toBe(false);
    expect(esperaVistoBueno({ pideOk: true, col: "done", okAt: "2026-12-01T16:00:00.000Z" })).toBe(false);
  });

  it("enviar con «Pedir mi visto bueno» lo deja pedido; sin marcarlo, no", async () => {
    const r = repositorioDelegarEnMemoria("eyder", ZONA);
    const ficha = conVisto()[0].ficha;
    await r.enviar({ ...ficha, id: "a", sentBy: null, sentAt: null }, "ana", true);
    await r.enviar({ ...ficha, id: "b", sentBy: null, sentAt: null }, "ana");
    const lista = await r.enviados();
    expect(lista.find((e) => e.id === "a")?.pideOk).toBe(true);
    expect(lista.find((e) => e.id === "b")?.pideOk).toBe(false);
  });

  it("el aviso se queda hasta que responda: ni «Marcar todo como visto» ni abrir Enviados lo quitan", async () => {
    const r = repo();
    const e = await leads(r);
    expect((await r.avisos()).filter((a) => a.fichaId === e.id)).toMatchObject([{ tipo: "done", actor: "diego", faltaOk: true }]);
    await r.marcarTodoVisto();
    await r.marcarVistos([{ id: e.id, col: e.col }]);
    expect((await r.avisos()).filter((a) => a.fichaId === e.id)).toMatchObject([{ tipo: "done", faltaOk: true }]);
  });

  it("«Sí, quedó»: se marca y el aviso se va", async () => {
    const r = repo();
    const e = await leads(r);
    await r.vistoBueno(e.id);
    expect((await leads(r)).okAt).not.toBeNull();
    expect(esperaVistoBueno(await leads(r))).toBe(false);
    expect((await r.avisos()).filter((a) => a.fichaId === e.id)).toEqual([]);
    await expect(r.vistoBueno(e.id)).rejects.toThrow("no espera tu visto bueno");
  });

  it("«Regresarlo»: vuelve a Hoy de la otra persona con el porqué como comentario; sin porqué no se puede", async () => {
    const r = repo();
    const e = await leads(r);
    await r.regresar(e.id, "  Falta el   anexo. ");
    const despues = await leads(r);
    // «Desde» es el día de hoy de quien la regresa (el reloj real de la zona).
    expect(despues).toMatchObject({ col: "doing", sinceOn: relojDe(ZONA).hoy, doneOn: null, pideOk: true, okAt: null, noLeidos: 0 });
    expect((await r.conversacion(e.id)).at(-1)).toMatchObject({ autor: "eyder", tipo: "message", texto: "Falta el anexo." });
    expect(motivoDeRegreso("   ")).toBe("");
    await expect(r.regresar(e.id, "  ")).rejects.toThrow();
    expect((await r.avisos()).filter((a) => a.fichaId === e.id)).toEqual([]);
  });

  it("sin pedirlo no hay nada que responder", async () => {
    const r = repositorioDelegarEnMemoria("eyder", ZONA, enviosDePrueba(HOY), {}, []);
    const e = await leads(r);
    await expect(r.vistoBueno(e.id)).rejects.toThrow("no espera tu visto bueno");
    await expect(r.regresar(e.id, "Falta algo")).rejects.toThrow("no espera tu visto bueno");
  });

  it("mientras el aviso se puede deshacer, la lista ya se ve con la respuesta aplicada", () => {
    const lista = conVisto().map((x) => x.enviado);
    const e = lista.find((x) => x.title.startsWith("Reporte de leads"))!;
    const ahora = "2026-12-01T16:00:00.000Z";
    expect(aplicarPendiente(lista, null, HOY, ahora)).toEqual(lista);
    expect(aplicarPendiente(lista, { id: e.id, tipo: "ok" }, HOY, ahora).find((x) => x.id === e.id)?.okAt).toBe(ahora);
    expect(aplicarPendiente(lista, { id: e.id, tipo: "regresar" }, HOY, ahora).find((x) => x.id === e.id)).toMatchObject({ col: "doing", sinceOn: HOY, doneOn: null });
    expect(aplicarPendiente(lista, { id: e.id, tipo: "eliminar" }, HOY, ahora).map((x) => x.id)).not.toContain(e.id);
  });
});

describe("Paquete 1 · 8. Eliminar una enviada", () => {
  it("desaparece de Enviados con sus avisos, esté en la columna que esté", async () => {
    const r = repositorioDelegarEnMemoria("eyder", ZONA, enviosDePrueba(HOY), {}, [
      { id: "a1", tipo: "reply", fichaId: "enviado-2", actor: "ana", texto: "Hoy queda.", aCol: null, at: "2026-12-01T13:40:00.000Z", titulo: "Enviar accesos" },
    ]);
    await r.eliminarEnviada("enviado-2");
    expect((await r.enviados()).map((e) => e.id)).not.toContain("enviado-2");
    expect(await r.avisos()).toEqual([]);
    await expect(r.eliminarEnviada("enviado-2")).rejects.toThrow("No existe esa ficha");
  });
});

describe("Paquete 2 · 6. Enviados rediseñado", () => {
  it("encabezado: «1 de 6 resueltos» y la barra se llena en proporción", () => {
    expect(avanceDeEnviados(enviados())).toEqual({ texto: "1 de 6 resueltos", fraccion: 1 / 6 });
    expect(avanceDeEnviados([{ col: "done" }])).toEqual({ texto: "1 de 1 resuelto", fraccion: 1 });
    expect(avanceDeEnviados([])).toEqual({ texto: "0 de 0 resueltos", fraccion: 0 });
  });

  it("la segunda línea de cada fila: en qué va y cuándo se envió; atorada con 2 días o más en Recibidos", () => {
    expect(lineaDeEnviado(por("Agendar llamada"), HOY, ZONA)).toEqual({ texto: "Sin acomodar · enviado hace 3 días", atorada: true });
    expect(lineaDeEnviado(por("Fotos del equipo"), HOY, ZONA).atorada).toBe(false);
    expect(lineaDeEnviado(por("Fotos del equipo"), HOY, ZONA).texto).toMatch(/^Enviado (hoy|ayer)$/);
    expect(lineaDeEnviado(por("Enviar accesos"), HOY, ZONA)).toEqual({ texto: "Hoy · enviado hace 3 días", atorada: false });
    expect(lineaDeEnviado(por("Reporte de leads"), HOY, ZONA)).toEqual({ texto: "Hecho ayer", atorada: false });
  });

  it("si pedí visto bueno y ya la cerraron, la línea lo dice", () => {
    const cerrada = { ...por("Reporte de leads"), pideOk: true, okAt: null };
    expect(lineaDeEnviado(cerrada, HOY, ZONA).texto).toBe("Ya lo cerró: falta tu visto bueno");
    expect(lineaDeEnviado({ ...cerrada, okAt: "2026-12-01T10:00:00Z" }, HOY, ZONA).texto).toBe("Hecho ayer");
  });

  it("«Te toca»: lo que espera mi visto bueno y lo que trae respuestas sin leer", () => {
    expect(meToca(por("Enviar accesos"))).toBe(true); // 1 sin leer
    expect(meToca(por("Agendar llamada"))).toBe(false);
    expect(meToca({ ...por("Reporte de leads"), pideOk: true, okAt: null, noLeidos: 0 })).toBe(true);
    expect(meToca({ ...por("Reporte de leads"), pideOk: true, okAt: "2026-12-01T10:00:00Z", noLeidos: 0 })).toBe(false);
  });

  it("bajo el nombre de la persona: atoradas primero, luego recién enviadas, en marcha o hechas", () => {
    const atorada = por("Agendar llamada");
    const reciente = por("Fotos del equipo");
    const enMarcha = por("Enviar accesos");
    const hecha = por("Reporte de leads");
    expect(resumenDePersona([atorada, reciente, enMarcha], HOY, ZONA)).toEqual({ texto: "1 sin acomodar", atorada: true });
    expect(resumenDePersona([reciente, enMarcha], HOY, ZONA)).toEqual({ texto: "1 recién enviado", atorada: false });
    expect(resumenDePersona([reciente, reciente], HOY, ZONA).texto).toBe("2 recién enviados");
    expect(resumenDePersona([enMarcha, hecha], HOY, ZONA)).toEqual({ texto: "1 en marcha", atorada: false });
    expect(resumenDePersona([hecha], HOY, ZONA)).toEqual({ texto: "1 hecho", atorada: false });
    expect(resumenDePersona([hecha, hecha], HOY, ZONA).texto).toBe("2 hechos");
  });
});

describe("02 · 27. Filtrar Enviados por mi etiqueta", () => {
  const nombres: Record<string, string> = { a: "Ventas", b: "Marketing" };
  const nombre = (id: string) => nombres[id] ?? "";
  it("una vez cada etiqueta, por nombre", () => {
    expect(etiquetasDeEnviados([{ tagId: "a" }, { tagId: "b" }, { tagId: "a" }, { tagId: null }], nombre)).toEqual([
      { id: "b", nombre: "Marketing" },
      { id: "a", nombre: "Ventas" },
    ]);
  });
  it("sin etiquetas, o con una que ya no existe, no hay nada que filtrar", () => {
    expect(etiquetasDeEnviados([{ tagId: null }, {}], nombre)).toEqual([]);
    expect(etiquetasDeEnviados([{ tagId: "borrada" }], nombre)).toEqual([]);
    expect(etiquetasDeEnviados([{ tagId: "a" }])).toEqual([]);
  });
});
