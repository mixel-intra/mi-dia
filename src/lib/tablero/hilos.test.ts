import { describe, expect, it } from "vitest";
import type { Mensaje } from "./delegar";
import { fichasQueMeTocan, lineaDeHilo, partirHilos, turnoDe, type Hilo } from "./hilos";

const AHORA = "2026-12-09T18:00:00Z";
const m = (autor: string, at: string, tipo: Mensaje["tipo"] = "message"): Mensaje => ({ id: `${autor}-${at}`, autor, tipo, texto: "hola", at });
const hilo = (fichaId: string, at: string, teToca: boolean): Hilo => ({ fichaId, titulo: fichaId, otro: "ana", enviada: true, autor: teToca ? "ana" : "yo", texto: "hola", at, teToca });

describe("30 · De quién es el turno", () => {
  it("me toca cuando el último mensaje es de la otra persona", () => {
    expect(turnoDe([m("yo", "2026-12-09T10:00:00Z"), m("ana", "2026-12-09T11:00:00Z")], "yo", null, null, AHORA)?.teToca).toBe(true);
  });
  it("si el último es mío, espero a la otra persona", () => {
    expect(turnoDe([m("ana", "2026-12-09T10:00:00Z"), m("yo", "2026-12-09T11:00:00Z")], "yo", null, null, AHORA)?.teToca).toBe(false);
  });
  it("leerlo no lo quita: solo responder o despachar", () => {
    const mensajes = [m("ana", "2026-12-09T11:00:00Z")];
    expect(turnoDe(mensajes, "yo", null, null, AHORA)?.teToca).toBe(true);
    expect(turnoDe(mensajes, "yo", "2026-12-09T12:00:00Z", null, AHORA)).toBeNull();
  });
  it("despachada, vuelve si escriben otra vez", () => {
    const mensajes = [m("ana", "2026-12-09T11:00:00Z"), m("ana", "2026-12-09T13:00:00Z")];
    expect(turnoDe(mensajes, "yo", "2026-12-09T12:00:00Z", null, AHORA)?.teToca).toBe(true);
  });
  it("si la otra persona despachó mi último mensaje, ya no la espero", () => {
    expect(turnoDe([m("yo", "2026-12-09T11:00:00Z")], "yo", null, "2026-12-09T12:00:00Z", AHORA)).toBeNull();
  });
  it("lo que espero deja de verse a los 30 días; lo que me toca, nunca", () => {
    expect(turnoDe([m("yo", "2026-11-01T11:00:00Z")], "yo", null, null, AHORA)).toBeNull();
    expect(turnoDe([m("ana", "2026-11-01T11:00:00Z")], "yo", null, null, AHORA)?.teToca).toBe(true);
  });
  it("los toques no cuentan como mensaje; sin mensajes no hay conversación", () => {
    expect(turnoDe([m("yo", "2026-12-09T10:00:00Z"), m("ana", "2026-12-09T11:00:00Z", "nudge")], "yo", null, null, AHORA)?.teToca).toBe(false);
    expect(turnoDe([m("ana", "2026-12-09T11:00:00Z", "nudge")], "yo", null, null, AHORA)).toBeNull();
  });
});

describe("30 · El panel", () => {
  it("arriba lo que me toca, lo que lleva más esperando primero; abajo lo que espero, lo más nuevo primero", () => {
    const { tocan, esperan } = partirHilos([hilo("a", "2026-12-09T10:00:00Z", true), hilo("b", "2026-12-07T10:00:00Z", true), hilo("c", "2026-12-08T10:00:00Z", false), hilo("d", "2026-12-09T09:00:00Z", false)]);
    expect(tocan.map((h) => h.fichaId)).toEqual(["b", "a"]);
    expect(esperan.map((h) => h.fichaId)).toEqual(["d", "c"]);
  });
  it("la línea dice «Tú:» si el último es mío y «Nota de voz» si es una", () => {
    expect(lineaDeHilo({ autor: "yo", texto: "Va", voz: undefined }, "yo")).toBe("Tú: Va");
    expect(lineaDeHilo({ autor: "ana", texto: "¿Va?", voz: undefined }, "yo")).toBe("¿Va?");
    expect(lineaDeHilo({ autor: "ana", texto: "Nota de voz", voz: 12 }, "yo")).toBe("Nota de voz");
  });
  it("las fichas que me tocan, para marcar la tarjeta", () => {
    expect([...fichasQueMeTocan([hilo("a", AHORA, true), hilo("c", AHORA, false)])]).toEqual(["a"]);
  });
});

import { marcarVistos, mensajeVisto } from "./delegar";
import { sinMensajes } from "./avisos";

describe("31 · «Visto» y la campana sin mensajes", () => {
  const m = (id: string, autor: string, at: string, tipo: "message" | "nudge" = "message") => ({ id, autor, tipo, texto: "x", at });
  it("mis mensajes hasta donde la otra persona leyó quedan vistos; los suyos y los toques, no", () => {
    const lista = marcarVistos([m("1", "yo", "2026-12-09T10:00:00Z"), m("2", "ana", "2026-12-09T10:05:00Z"), m("3", "yo", "2026-12-09T11:00:00Z")], "yo", "2026-12-09T10:30:00Z");
    expect(lista.map((x) => x.visto === true)).toEqual([true, false, false]);
    expect(marcarVistos([m("1", "yo", "2026-12-09T10:00:00Z")], "yo", null)[0].visto).toBeUndefined();
  });
  it("«Visto» va solo en el último mensaje, si es mío y ya lo vieron", () => {
    const visto = { ...m("2", "yo", "2026-12-09T10:00:00Z"), visto: true };
    expect(mensajeVisto([m("1", "ana", "2026-12-09T09:00:00Z"), visto], "yo")).toBe("2");
    expect(mensajeVisto([visto, m("3", "ana", "2026-12-09T11:00:00Z")], "yo")).toBeNull();
    expect(mensajeVisto([m("2", "yo", "2026-12-09T10:00:00Z")], "yo")).toBeNull();
    // Un toque después no le quita el «Visto».
    expect(mensajeVisto([visto, m("4", "yo", "2026-12-09T12:00:00Z", "nudge")], "yo")).toBe("2");
  });
  it("los mensajes no van en la campana; lo demás sí", () => {
    const tipos = ["nudge", "comment", "done", "reply", "new", "status"] as const;
    expect(sinMensajes(tipos.map((tipo) => ({ tipo }))).map((a) => a.tipo)).toEqual(["nudge", "done", "new", "status"]);
  });
});

import { enEspera, quienAprueba } from "./delegar";
import { tituloAviso } from "./avisos";

describe("33 · Pedir visto bueno en lo propio", () => {
  const f = { sentBy: null as string | null, col: "done" as const, pideOk: true, okAt: null as string | null };
  it("lo mío queda «En espera» cuando se lo pedí a alguien; sin pedirlo, no", () => {
    expect(enEspera({ ...f, okBy: "ana" })).toBe(true);
    expect(enEspera({ ...f, okBy: null })).toBe(false);
    expect(enEspera({ ...f, okBy: "ana", okAt: "2026-12-10T10:00:00Z" })).toBe(false);
    expect(quienAprueba({ sentBy: null, okBy: "ana" })).toBe("ana");
    expect(quienAprueba({ sentBy: "diego", okBy: null })).toBe("diego");
  });
  it("el aviso dice «pide tu visto bueno», y el regreso trae qué le falta", () => {
    const base = { id: "1", fichaId: "x", actor: "lu", aCol: null, at: "2026-12-10T10:00:00Z", titulo: "Propuesta" };
    const nombre = () => "Lu";
    expect(tituloAviso({ ...base, tipo: "done", texto: null, faltaOk: true, pedido: true }, nombre)).toBe("Lu pide tu visto bueno");
    expect(tituloAviso({ ...base, tipo: "done", texto: null, faltaOk: false, pedido: true }, nombre)).toBe("Lu pidió tu visto bueno");
    expect(tituloAviso({ ...base, tipo: "status", texto: "Falta el precio", aCol: "doing" }, nombre)).toBe("Lu te regresó un pendiente");
  });
});
