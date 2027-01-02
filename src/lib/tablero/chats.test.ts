import { describe, expect, it, vi } from "vitest";
import {
  archivosDelChat, buscarMensajes, citaDe, conReaccion, deADos, fotosJuntas, conPendiente, cuandoCorto, enOrden, loQueHace, MOVIMIENTO_VACIO, ordenDelEquipo, partesDelChat, porTemas,
  personasPorReciente, repartoDelEquipo, textoDeEvento, traerAlFrente, ultimaLinea, type Movimiento, type OpcionesEquipo,
  horaDe, preguntaAlgo, leidoPor, preguntasSinContestar, puedoCambiar, seEdita, textoVistoPor, ultimoVisto,
  limpiarMensaje } from "./chats";
import { enviosDePrueba, PERSONAS_DE_PRUEBA } from "./datos-de-prueba";

const HOY = "2026-12-28";
const ZONA = "America/Merida";
const yo = "eyder";
let n = 0;
const mov = (m: Partial<Movimiento> & { at: string }): Movimiento => ({ ...MOVIMIENTO_VACIO, id: `x${++n}`, tipo: "mensaje", otro: "ana", autor: "ana", texto: "hola", ...m });
const a = (hhmm: string, dia = HOY) => `${dia}T${hhmm}:00-06:00`;
const op = (lista: Partial<Parameters<typeof partesDelChat>[1]> = {}) => ({ yo, zona: ZONA, hoy: HOY, porRevisar: new Set<string>(), ...lista });
const equipo: OpcionesEquipo = { hoy: HOY, etiqueta: null, filtro: "", conMensaje: new Set() };

describe("un chat por persona", () => {
  it("con quien hablé al último va arriba; con quien nunca, abajo y por nombre", () => {
    const chat = [mov({ at: a("09:00"), otro: "ana" }), mov({ at: a("10:00"), otro: "luis" })];
    const otros = PERSONAS_DE_PRUEBA.filter((p) => p.id !== yo);
    expect(personasPorReciente(otros, chat).map((x) => x.persona.id)).toEqual(["luis", "ana", "diego", "sofia"]);
  });

  it("dice quién lo escribió o qué pasó", () => {
    expect(ultimaLinea(mov({ at: a("9:00"), autor: yo, texto: "Va" }), yo, "Ana Ríos")).toBe("Tú: Va");
    expect(ultimaLinea(mov({ at: a("9:00"), tipo: "fin", titulo: "Banner" }), yo, "Ana Ríos")).toBe("Ana lo terminó: Banner");
    expect(textoDeEvento(mov({ at: a("9:00"), tipo: "falta", autor: yo }), yo, "Ana")).toBe("Se lo regresaste");
    expect(textoDeEvento(mov({ at: a("9:00"), tipo: "falta" }), yo, "Ana")).toBe("Ana te lo regresó");
  });

  it("hoy dice la hora; antes, el día", () => {
    expect(cuandoCorto("2026-12-28T14:26:00Z", ZONA, HOY)).toBe("8:26");
    expect(cuandoCorto("2026-12-28T04:00:00Z", ZONA, HOY)).toBe("Ayer"); // 22:00 del 27 en Mérida
    expect(cuandoCorto("2026-12-23T18:00:00Z", ZONA, HOY)).toBe("23 dic");
  });

  it("los mensajes seguidos de la misma ficha van en una burbuja y la hora sale una vez", () => {
    const l = [
      mov({ at: a("09:00"), fichaId: "f1", titulo: "Banner" }),
      mov({ at: a("09:01"), fichaId: "f1", titulo: "Banner" }),
      mov({ at: a("09:02") }),
      mov({ at: a("09:03"), autor: yo, fichaId: "f1", titulo: "Banner" }),
    ];
    const p = partesDelChat(l, op());
    expect(p.map((x) => (x.tipo === "mensajes" ? x.mensajes.length : x.tipo))).toEqual(["dia", 2, 1, 1]);
    expect(p.map((x) => (x.tipo === "mensajes" ? x.hora : ""))).toEqual(["", null, "9:02", "9:03"]);
  });

  it("cada tema va en su recuadro, con los dos; lo suelto queda fuera", () => {
    const l = [
      mov({ at: a("09:00"), fichaId: "f1", titulo: "Banner" }),
      mov({ at: a("09:01"), fichaId: "f1", titulo: "Banner", autor: yo }),
      mov({ at: a("09:02"), autor: yo }),
      mov({ at: a("09:03"), autor: yo, fichaId: "f2", titulo: "Logo" }),
      mov({ at: a("09:04"), autor: yo, fichaId: "f1", titulo: "Banner" }),
    ];
    const p = porTemas(partesDelChat(l, op()), new Set());
    expect(p.map((x) => (x.tipo === "tema" ? `${x.titulo} ${x.partes.length}` : x.tipo))).toEqual(["dia", "Banner 2", "mensajes", "Logo 1", "Banner 1"]);
  });

  it("de más de 5 seguidos quedan 4; lo que no se ha leído nunca se esconde", () => {
    const l = Array.from({ length: 9 }, (_, i) => mov({ at: a(`09:0${i}`), autor: i % 3 ? "ana" : yo, fichaId: "f1" }));
    const ver = (n: number, nuevos: string[] = []) => {
      const tema = porTemas(partesDelChat(l.slice(0, n), op()), new Set(nuevos)).find((x) => x.tipo === "tema")!;
      return [tema.ocultos, tema.partes.flatMap((p) => p.mensajes).map((m) => m.id)];
    };
    const ids = (de: number, hasta: number) => l.slice(de, hasta).map((m) => m.id);
    expect(ver(5)).toEqual([0, ids(0, 5)]);
    expect(ver(6)).toEqual([2, ids(2, 6)]);
    expect(ver(9)).toEqual([5, ids(5, 9)]);
    expect(ver(9, [l[2].id, l[8].id])).toEqual([2, ids(2, 9)]);
    expect(ver(9, [l[7].id])).toEqual([5, ids(5, 9)]);
    expect(ver(9, [l[0].id])).toEqual([0, ids(0, 9)]);
  });

  it("lo terminado que espera mi respuesta trae sus botones; aprobado el mismo día, un solo renglón", () => {
    const fin = mov({ at: a("09:00"), tipo: "fin", fichaId: "f1" });
    const ok = mov({ at: a("09:30"), tipo: "ok", autor: yo, fichaId: "f1" });
    const tipos = (x: ReturnType<typeof partesDelChat>) => x.map((y) => (y.tipo === "evento" ? y.m.tipo : y.tipo));
    expect(tipos(partesDelChat([fin], op({ porRevisar: new Set(["f1"]) })))).toEqual(["dia", "revisar"]);
    expect(tipos(partesDelChat([fin], op()))).toEqual(["dia", "fin"]);
    expect(tipos(partesDelChat([fin, ok], op()))).toEqual(["dia", "ok"]);
    expect(tipos(partesDelChat([fin, ok], op({ recien: "f1" })))).toEqual(["dia", "revisar"]);
    // Se regresó y lo volvió a terminar: solo el último pregunta.
    const otra = mov({ at: a("11:00"), tipo: "fin", fichaId: "f1" });
    expect(tipos(partesDelChat([fin, otra], op({ porRevisar: new Set(["f1"]) })))).toEqual(["dia", "fin", "revisar"]);
  });

  it("al regresar algo, después del porqué dice «Se lo regresaste»", () => {
    const l = enOrden([mov({ at: a("10:00"), autor: yo, fichaId: "f1", texto: "Falta el logo", regreso: true }), mov({ at: a("09:00") })]);
    expect(l.map((m) => m.tipo)).toEqual(["mensaje", "mensaje", "falta"]);
  });

  it("cita a qué responde, salvo que sea justo el de arriba", () => {
    const uno = mov({ at: a("09:00") });
    const dos = mov({ at: a("09:01") });
    const tres = mov({ at: a("09:02"), autor: yo, respondeA: uno.id });
    const cuatro = mov({ at: a("09:03"), respondeA: tres.id });
    const l = [uno, dos, tres, cuatro];
    expect(citaDe(tres, l)?.id).toBe(uno.id);
    expect(citaDe(cuatro, l)).toBeNull();
  });

  it("busca mensajes sin acentos, del más nuevo al más viejo", () => {
    const l = [mov({ at: a("09:00"), texto: "Mandé la cotización" }), mov({ at: a("09:01"), texto: "COTIZACION lista" }), mov({ at: a("09:02"), texto: "Nota de voz", voz: 4 })];
    expect(buscarMensajes(l, "cotizacion").map((m) => m.id)).toEqual([l[1].id, l[0].id]);
    expect(buscarMensajes(l, " ")).toEqual([]);
  });

  it("mientras se puede deshacer, el chat ya lo enseña", () => {
    const e = enviosDePrueba(HOY, true).find((x) => x.enviado.id === "enviado-4")!.enviado;
    const chat = [mov({ at: a("09:00"), fichaId: "enviado-4" })];
    expect(conPendiente(chat, { id: e.id, tipo: "eliminar" }, e, yo, a("10:00"))).toEqual([]);
    expect(conPendiente(chat, { id: e.id, tipo: "ok" }, e, yo, a("10:00")).at(-1)?.tipo).toBe("ok");
    expect(conPendiente(chat, { id: e.id, tipo: "regresar", motivo: "Falta" }, e, yo, a("10:00")).at(-1)).toMatchObject({ texto: "Falta", regreso: true });
  });
});

describe("Equipo", () => {
  const enviados = enviosDePrueba(HOY, true).map((x) => x.enviado);
  const personas = PERSONAS_DE_PRUEBA.filter((p) => p.id !== yo);

  it("primero lo que me necesita: por revisar, mensaje sin leer, atrasado", () => {
    expect(ordenDelEquipo(personas, enviados, [], { ...equipo, conMensaje: new Set(["enviado-2"]) }).slice(0, 2)).toEqual(["diego", "ana"]);
    expect(loQueHace(enviados, "ana", { ...equipo, conMensaje: new Set(["enviado-2"]) })[0].id).toBe("enviado-2");
    const tarde = enviados.map((e) => (e.id === "enviado-6" ? { ...e, dueOn: "2026-12-20" } : e));
    expect(ordenDelEquipo(personas, tarde, [], equipo).slice(0, 2)).toEqual(["diego", "luis"]);
  });

  it("lo hecho sale solo mientras falte revisarlo; los filtros dejan a quien toca", () => {
    expect(loQueHace(enviados, "diego", equipo).map((e) => e.id)).toEqual(["enviado-4", "enviado-3"]);
    expect(loQueHace(enviosDePrueba(HOY).map((x) => x.enviado), "diego", equipo).map((e) => e.id)).toEqual(["enviado-3"]);
    expect(ordenDelEquipo(personas, enviados, [], { ...equipo, filtro: "revisar" })).toEqual(["diego"]);
    expect(ordenDelEquipo(personas, enviados, [], { ...equipo, etiqueta: "etq-producto" })).toEqual(["sofia"]);
  });

  it("si no caben todas, las demás van a «Más personas»", () => {
    expect(repartoDelEquipo(4, 1080, false)).toEqual({ visibles: 4, columna: 258 });
    expect(repartoDelEquipo(9, 1080, false).visibles).toBe(3);
    expect(repartoDelEquipo(2, 1080, false).columna).toBe(320);
    expect(repartoDelEquipo(9, 340, true).visibles).toBe(5);
    expect(repartoDelEquipo(1, 200, false)).toEqual({ visibles: 1, columna: 248 });
  });

  it("en un monitor grande las columnas llenan la mesa", () => {
    // 5 columnas de 553 y 4 espacios de 16 = 2829 de 2832.
    expect(repartoDelEquipo(5, 2832, false)).toEqual({ visibles: 5, columna: 553 });
    // Con dos personas, del ancho de una columna de Mi día: no se estiran a media pantalla.
    expect(repartoDelEquipo(2, 2832, false).columna).toBe(553);
    // 5 de 512, 5 espacios y «Más personas» de 190 = 2830.
    expect(repartoDelEquipo(9, 2832, false)).toEqual({ visibles: 5, columna: 512 });
  });

  it("traer a alguien lo cambia por el último a la vista", () => {
    expect(traerAlFrente(["a", "b", "c", "d"], "d", 2)).toEqual(["a", "d", "c", "b"]);
    expect(traerAlFrente(["a", "b"], "a", 1)).toEqual(["a", "b"]);
  });
});

describe("«Visto» (docs/02 §39)", () => {
  const de = (id: string, autor: string, min: number, extra: Partial<Movimiento> = {}): Movimiento => ({ ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro: "lu", autor, texto: id, at: `2026-12-28T17:${String(min).padStart(2, "0")}:00Z`, ...extra });
  const hasta = (min: number, fichaId: string | null = null) => ({ otro: "lu", fichaId, at: `2026-12-28T17:${min}:00Z` });

  it("va en el último mío que leyó, no en todos", () => {
    const lista = [de("a", "yo", 10), de("b", "yo", 20), de("c", "yo", 30)];
    expect(ultimoVisto(lista, "yo", [hasta(25)])).toBe("b");
    expect(ultimoVisto(lista, "yo", [hasta(40)])).toBe("c");
    expect(ultimoVisto(lista, "yo", [])).toBeNull();
  });

  it("si ya contestó no hace falta; lo que va en camino no cuenta", () => {
    expect(ultimoVisto([de("a", "yo", 10), de("b", "lu", 20)], "yo", [hasta(40)])).toBeNull();
    expect(ultimoVisto([de("a", "yo", 10), de("tmp-1", "yo", 20)], "yo", [hasta(40)])).toBe("a");
  });

  it("leer una ficha solo ve lo de esa ficha", () => {
    const lista = [de("a", "yo", 10, { fichaId: "f" }), de("b", "yo", 20)];
    expect(ultimoVisto(lista, "yo", [hasta(40, "f")])).toBe("a");
  });
});

describe("64 · Quién leyó en un grupo", () => {
  const de = (id: string, autor: string, min: number): Movimiento => ({ ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro: "g", autor, texto: id, at: `2027-01-01T17:${min}:00Z` });
  const v = (quien: string, min: number, desde = 10) => ({ otro: "g", fichaId: null, quien, at: `2027-01-01T17:${min}:00Z`, desde: `2027-01-01T17:${desde}:00Z` });

  it("dice quién lo leyó y a quién le falta, aunque ya haya contestado alguien", () => {
    const lista = [de("a", "yo", 20), de("b", "ana", 25)];
    expect(leidoPor(lista, "yo", [v("ana", 25), v("luis", 15)])).toEqual({ id: "a", leyeron: ["ana"], faltan: ["luis"] });
  });
  it("un robot no cuenta: ni falta por leer ni estorba lo que escribe", () => {
    const lista = [de("a", "yo", 20), de("r", "robot", 30)];
    expect(leidoPor(lista, "yo", [v("ana", 21), v("luis", 22)])).toEqual({ id: "a", leyeron: ["ana", "luis"], faltan: [] });
  });
  it("quien entró después no cuenta; sin lectores no dice nada", () => {
    expect(leidoPor([de("a", "yo", 20)], "yo", [v("ana", 21), v("luis", 40, 40)])).toEqual({ id: "a", leyeron: ["ana"], faltan: [] });
    expect(leidoPor([de("a", "yo", 20)], "yo", [v("ana", 15)])).toBeNull();
  });
  it("el texto", () => {
    expect(textoVistoPor(["Ana"], 2)).toBe("Visto por Ana");
    expect(textoVistoPor(["Ana", "Luis"], 1)).toBe("Visto por Ana y Luis");
    expect(textoVistoPor(["Ana", "Luis", "Diego"], 1)).toBe("Visto por Ana y 2 más");
    expect(textoVistoPor(["Ana", "Luis"], 0)).toBe("Visto por todos");
    expect(textoVistoPor(["Ana"], 0)).toBe("Visto por Ana");
  });
});

describe("46 · Editar y eliminar mensajes", () => {
  const ahora = Date.parse("2026-12-29T18:00:00Z");
  const m = (c: Partial<Movimiento>): Movimiento => ({ ...MOVIMIENTO_VACIO, id: "m1", tipo: "mensaje", otro: "lu", autor: "yo", texto: "Hola", at: "2026-12-29T17:50:00Z", ...c });

  it("solo lo mío, ya mandado y de hace menos de 15 minutos", () => {
    expect(puedoCambiar(m({}), "yo", ahora)).toBe(true);
    expect(puedoCambiar(m({ at: "2026-12-29T17:45:00Z" }), "yo", ahora)).toBe(false);
    expect(puedoCambiar(m({ autor: "lu" }), "yo", ahora)).toBe(false);
    expect(puedoCambiar(m({ id: "tmp-1" }), "yo", ahora)).toBe(false);
    expect(puedoCambiar(m({ tipo: "urge" }), "yo", ahora)).toBe(false);
  });

  it("una nota de voz o un archivo sin nada escrito no se editan", () => {
    const archivo = { id: "a", nombre: "plan.pdf", mime: "application/pdf", bytes: 1, ancho: null, alto: null, url: "", chica: null, de: "yo" };
    expect(seEdita(m({}))).toBe(true);
    expect(seEdita(m({ voz: 3 }))).toBe(false);
    expect(seEdita(m({ archivo, texto: "plan.pdf" }))).toBe(false);
    expect(seEdita(m({ archivo, texto: "Aquí va" }))).toBe(true);
  });
});

describe("47 · Fotos juntas", () => {
  const archivo = (id: string) => ({ id, nombre: `${id}.jpg`, mime: "image/jpeg", bytes: 1, ancho: 4, alto: 3, url: "u", chica: null });
  const foto = (id: string, c: Partial<Movimiento> = {}): Movimiento => ({ ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro: "ana", autor: "ana", texto: "Foto", at: "2026-12-29T17:50:00Z", archivo: archivo(id), ...c });
  const partes = (l: Movimiento[]) => partesDelChat(l, { yo: "yo", zona: "America/Mexico_City", hoy: "2026-12-29", porRevisar: new Set() }).flatMap((p) => (p.tipo === "mensajes" ? [p.mensajes.map((m) => m.id).join("")] : []));

  it("se juntan las seguidas de la misma persona; un texto o la otra persona las separa", () => {
    expect(partes([foto("a"), foto("b"), foto("c", { archivo: undefined, texto: "Mira" }), foto("d"), foto("e", { autor: "yo" })])).toEqual(["ab", "c", "d", "e"]);
  });
  it("una foto con algo escrito va sola", () => {
    expect(fotosJuntas([foto("a"), foto("b", { texto: "La buena" }), foto("c"), foto("d")]).map((g) => g.length)).toEqual([1, 1, 2]);
  });
  it("ningún renglón queda con una sola", () => {
    for (let n = 2; n < 20; n++) {
      const dos = deADos(n);
      expect(dos).toBeLessThanOrEqual(n);
      expect([dos % 2, (n - dos) % 3]).toEqual([0, 0]);
    }
  });
  it("lo que apenas sube no entra al visor", () => {
    expect(archivosDelChat([foto("a"), foto("b", { archivo: { ...archivo("b"), avance: 0.4 } })]).map((a) => a.id)).toEqual(["a"]);
  });
});

describe("48 · Reacciones", () => {
  const m: Movimiento = { ...MOVIMIENTO_VACIO, id: "r", tipo: "mensaje", otro: "ana", autor: "ana", texto: "Ya", at: "2026-12-29T17:50:00Z", reacciones: { ana: "👍" } };
  it("una por persona; quitarla deja la de la otra, y sin ninguna no queda nada", () => {
    const con = conReaccion(conReaccion(m, "yo", "🎉"), "yo", "claude");
    expect(con.reacciones).toEqual({ ana: "👍", yo: "claude" });
    expect(conReaccion(con, "yo", null).reacciones).toEqual({ ana: "👍" });
    expect(conReaccion(m, "ana", null).reacciones).toBeUndefined();
  });
});

describe("preguntas sin contestar", () => {
  const quienes = (...lista: Movimiento[]) => [...preguntasSinContestar(lista, yo)];

  it("reconoce una pregunta por cómo termina", () => {
    for (const si of ["¿Va?", "me lo mandas? ", "¿Ya quedó? 🙏", "¿Seguro??", "(¿lo ves?)"]) expect(preguntaAlgo(si), si).toBe(true);
    for (const no of ["¿Va? Yo digo que sí", "Va", "", "¿Qué tal? 10"]) expect(preguntaAlgo(no), no).toBe(false);
  });

  it("queda pendiente aunque ya la haya leído, y también si después escribió algo más", () => {
    expect(quienes(mov({ at: a("09:00"), texto: "¿Te sirve?" }))).toEqual(["ana"]);
    expect(quienes(mov({ at: a("09:00"), texto: "¿Te sirve?" }), mov({ at: a("09:01"), texto: "Es para hoy" }))).toEqual(["ana"]);
  });

  it("contestar la quita: con un mensaje mío o con una reacción a la pregunta", () => {
    const pregunta = mov({ at: a("09:00"), texto: "¿Te sirve?" });
    expect(quienes(pregunta, mov({ at: a("09:05"), autor: yo, texto: "Sí" }))).toEqual([]);
    expect(quienes(mov({ at: a("08:00"), autor: yo, texto: "Hola" }), pregunta)).toEqual(["ana"]);
    expect(quienes({ ...pregunta, reacciones: { [yo]: "👍" } })).toEqual([]);
    expect(quienes(pregunta, mov({ at: a("09:05"), otro: "luis", autor: yo, texto: "Sí" }))).toEqual(["ana"]);
  });

  it("lo que pregunto yo no me queda pendiente a mí", () => {
    expect(quienes(mov({ at: a("09:00"), autor: yo, texto: "¿Te sirve?" }))).toEqual([]);
  });
});

describe("La hora de un mensaje", () => {
  it("de 12 a 1 de la mañana conserva su cero, lo mande como lo mande el navegador", () => {
    expect(horaDe("2026-12-31T06:07:00Z", ZONA)).toBe("0:07");
    expect(horaDe("2026-12-31T15:15:00Z", ZONA)).toBe("9:15");
    // Safari escribe «0:07»; Chrome y Node, «00:07».
    const como = vi.spyOn(Date.prototype, "toLocaleTimeString");
    for (const [viene, queda] of [["0:07", "0:07"], ["00:07", "0:07"], ["9:15", "9:15"], ["09:15", "9:15"], ["10:05", "10:05"]]) {
      como.mockReturnValueOnce(viene);
      expect(horaDe("2026-12-31T06:07:00Z", ZONA)).toBe(queda);
    }
    como.mockRestore();
  });
});

describe("lo escrito conserva su forma", () => {
  it("renglones, sangría y un renglón vacío entre párrafos; sobran los espacios", () => {
    expect(limpiarMensaje("  Hola,   Ana \r\n\r\n\r\n\r\nPuntos:\n\t- Uno  \n    - Dos\n\n")).toBe("Hola, Ana\n\nPuntos:\n\t- Uno\n    - Dos");
    expect(limpiarMensaje(" \n \t ")).toBe("");
  });
});
