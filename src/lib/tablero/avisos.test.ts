// Casos de docs/04-notificaciones.md en las reglas de la campana.
import { describe, expect, it } from "vitest";
import { destinoAviso, hayToque, marcarLeidos, MAX_LEIDOS, ordenarAvisos, segundaLinea, senalDe, separarAvisos, tituloAviso, type Aviso } from "./avisos";

const nombres: Record<string, string> = { diego: "Diego Lara", ana: "Ana Ríos" };
const nombre = (id: string) => nombres[id] ?? "";
const aviso = (tipo: Aviso["tipo"], at: string, o: Partial<Aviso> = {}): Aviso => ({
  id: `${tipo}-${at}`,
  tipo,
  fichaId: "f",
  actor: "diego",
  texto: null,
  aCol: null,
  at,
  titulo: "Aprobar el presupuesto",
  ...o,
});

describe("04 · Orden y globo", () => {
  it("toques primero (rojos), luego terminados (verdes), luego lo demás; lo más nuevo arriba", () => {
    const lista = [
      aviso("new", "2026-12-01T10:00:00Z"),
      aviso("done", "2026-12-01T09:00:00Z"),
      aviso("reply", "2026-12-01T11:00:00Z"),
      aviso("nudge", "2026-12-01T08:00:00Z"),
    ];
    expect(ordenarAvisos(lista).map((a) => a.tipo)).toEqual(["nudge", "done", "reply", "new"]);
  });
  it("el globo se pone rojo si hay al menos un toque", () => {
    expect(hayToque([aviso("new", "2026-12-01T10:00:00Z")])).toBe(false);
    expect(hayToque([aviso("nudge", "2026-12-01T10:00:00Z")])).toBe(true);
  });
});

describe("04 · Textos", () => {
  it("los seis tipos", () => {
    expect(tituloAviso(aviso("nudge", "x"), nombre)).toBe("Diego te dio un toque: esto urge");
    expect(tituloAviso(aviso("done", "x"), nombre)).toBe("Diego terminó un pendiente tuyo");
    expect(tituloAviso(aviso("new", "x", { actor: "ana" }), nombre)).toBe("Ana te envió un pendiente");
    expect(tituloAviso(aviso("comment", "x"), nombre)).toBe('Diego comentó en "Aprobar el presupuesto"');
    expect(tituloAviso(aviso("reply", "x", { actor: "ana" }), nombre)).toBe('Ana respondió en "Aprobar el presupuesto"');
    expect(tituloAviso(aviso("status", "x", { actor: "ana", aCol: "doing" }), nombre)).toBe("Ana pasó un pendiente tuyo a Hoy");
  });
  it("si mi lista del equipo no trae a esa persona, vale el nombre que manda la base; nunca queda en blanco", () => {
    const sinLista = () => "";
    expect(tituloAviso(aviso("done", "x", { actorNombre: "Lourdes Pérez" }), sinLista)).toBe("Lourdes terminó un pendiente tuyo");
    expect(tituloAviso(aviso("done", "x"), sinLista)).toBe("Alguien terminó un pendiente tuyo");
    expect(tituloAviso(aviso("done", "x", { actorNombre: "Otro" }), nombre)).toBe("Diego terminó un pendiente tuyo");
  });
  it("segunda línea: el mensaje en comment y reply; si no, el título", () => {
    expect(segundaLinea(aviso("reply", "x", { texto: "Hoy queda." }))).toBe("Hoy queda.");
    expect(segundaLinea(aviso("done", "x"))).toBe("Aprobar el presupuesto");
  });
});

describe("04 · A dónde lleva", () => {
  it("toque, nuevo y comentario abren la ficha; done abre Enviados en «Hechos»; status en «Abiertos»; reply con la conversación", () => {
    expect(destinoAviso(aviso("nudge", "x"))).toEqual({ tipo: "ficha" });
    expect(destinoAviso(aviso("new", "x"))).toEqual({ tipo: "ficha" });
    expect(destinoAviso(aviso("comment", "x"))).toEqual({ tipo: "ficha" });
    expect(destinoAviso(aviso("done", "x"))).toEqual({ tipo: "enviados", persona: "diego", estado: "done", conversacion: false, fila: false });
    expect(destinoAviso(aviso("status", "x", { actor: "ana" }))).toEqual({ tipo: "enviados", persona: "ana", estado: "open", conversacion: false, fila: false });
    expect(destinoAviso(aviso("reply", "x", { actor: "ana" }))).toEqual({ tipo: "enviados", persona: "ana", estado: "open", conversacion: true, fila: true });
  });
});

describe("Paquete 1 · 7. El aviso de «falta tu visto bueno»", () => {
  const falta = aviso("done", "x", { actor: "ana", faltaOk: true });
  it("dice «Ana cerró un pendiente tuyo: falta tu visto bueno» y va en verde con los terminados", () => {
    expect(tituloAviso(falta, nombre)).toBe("Ana cerró un pendiente tuyo: falta tu visto bueno");
    expect(segundaLinea(falta)).toBe("Aprobar el presupuesto");
    expect(ordenarAvisos([aviso("new", "2026-12-01T10:00:00Z"), falta]).map((a) => a.tipo)).toEqual(["done", "new"]);
  });
  it("al tocarlo abre Enviados en «Hechos» y en esa tarea, con la pregunta a la vista", () => {
    expect(destinoAviso(falta)).toEqual({ tipo: "enviados", persona: "ana", estado: "done", conversacion: false, fila: true });
  });
});

describe("Paquete 1 · 11. Avisos con historial", () => {
  const lista = [
    aviso("new", "2026-12-01T10:00:00Z"),
    aviso("status", "2026-11-29T10:00:00Z", { leido: true }),
    aviso("nudge", "2026-12-01T08:00:00Z"),
    aviso("comment", "2026-11-30T10:00:00Z", { leido: true }),
    aviso("done", "2026-12-01T09:00:00Z"),
  ];

  it("arriba los nuevos en su orden; abajo los leídos, de la más reciente a la más vieja", () => {
    const { nuevos, leidos } = separarAvisos(lista);
    expect(nuevos.map((a) => a.tipo)).toEqual(["nudge", "done", "new"]);
    expect(leidos.map((a) => a.tipo)).toEqual(["comment", "status"]);
  });

  it("la cuenta roja es solo de los nuevos, y el rojo también", () => {
    const { nuevos } = separarAvisos([aviso("nudge", "2026-12-01T08:00:00Z", { leido: true }), aviso("new", "2026-12-01T10:00:00Z")]);
    expect(nuevos).toHaveLength(1);
    expect(hayToque(nuevos)).toBe(false);
  });

  it("se muestran 20 leídos a lo mucho", () => {
    const muchos = Array.from({ length: 30 }, (_, i) => aviso("new", new Date(Date.UTC(2026, 10, 1 + i)).toISOString(), { leido: true }));
    const { leidos } = separarAvisos(muchos);
    expect(leidos).toHaveLength(MAX_LEIDOS);
    expect(leidos[0].at).toBe(muchos[29].at);
  });

  it("con 5 avisos nuevos, «Marcar todo como leído»: quedan 0 nuevos y los 5 aparecen bajo «Ya leídas»", () => {
    const cinco = (["nudge", "done", "new", "comment", "reply"] as const).map((t, i) => aviso(t, `2026-12-01T0${i}:00:00Z`));
    const { nuevos, leidos } = separarAvisos(marcarLeidos(cinco));
    expect(nuevos).toEqual([]);
    expect(leidos).toHaveLength(5);
  });

  it("«falta tu visto bueno» no baja a leídas hasta que respondo", () => {
    const { nuevos } = separarAvisos(marcarLeidos([aviso("done", "2026-12-01T09:00:00Z", { faltaOk: true }), aviso("new", "2026-12-01T10:00:00Z")]));
    expect(nuevos.map((a) => a.tipo)).toEqual(["done"]);
  });

  it("una leída lleva al mismo lugar que cuando era nueva", () => {
    const a = aviso("reply", "2026-12-01T09:00:00Z");
    expect(destinoAviso({ ...a, leido: true })).toEqual(destinoAviso(a));
  });
});

describe("46 · La señal de cada aviso", () => {
  it("verde si se hizo, ámbar si me toca responder, rojo si urge y sin color si solo se movió", () => {
    expect(senalDe(aviso("done", "x")).color).toBe("v");
    expect(senalDe(aviso("done", "x", { faltaOk: true })).color).toBe("a");
    expect(senalDe(aviso("status", "x", { texto: "Falta el logo" }))).toEqual({ icono: "regresa", color: "a" });
    expect(senalDe(aviso("nudge", "x")).color).toBe("r");
    expect(senalDe(aviso("status", "x", { aCol: "doing" })).color).toBe("");
    expect(senalDe(aviso("new", "x")).color).toBe("");
  });
});
