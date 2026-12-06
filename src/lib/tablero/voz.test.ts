// Notas de voz (docs/02, sección 25): las reglas puras y el repositorio en memoria.
import { describe, expect, it } from "vitest";
import { enviosDePrueba, recibidasDePrueba } from "./datos-de-prueba";
import { duracionDeVoz, errorDeVoz, MAX_BYTES_DE_VOZ, segundosDeVoz, soloMensajes, TEXTO_DE_VOZ, tipoDeVoz } from "./delegar";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";

describe("02 · 25. Notas de voz", () => {
  it("el tipo de audio: se queda lo de antes del punto y coma; lo desconocido no pasa", () => {
    expect(tipoDeVoz("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(tipoDeVoz("audio/mp4")).toBe("audio/mp4");
    expect(tipoDeVoz("AUDIO/OGG; codecs=opus")).toBe("audio/ogg");
    expect(tipoDeVoz("video/mp4")).toBeNull();
    expect(tipoDeVoz("")).toBeNull();
  });

  it("los segundos que se guardan: enteros, de 1 a 120", () => {
    expect(segundosDeVoz(700)).toBe(1);
    expect(segundosDeVoz(7_400)).toBe(7);
    expect(segundosDeVoz(119_600)).toBe(120);
    expect(segundosDeVoz(125_000)).toBe(120);
  });

  it("la duración se lee «0:07», «1:45», «2:00»", () => {
    expect(duracionDeVoz(7)).toBe("0:07");
    expect(duracionDeVoz(105)).toBe("1:45");
    expect(duracionDeVoz(120)).toBe("2:00");
    expect(duracionDeVoz(3.9)).toBe("0:03");
  });

  it("no se manda una nota vacía, demasiado pesada o de un tipo que no se conoce", () => {
    expect(errorDeVoz({ bytes: 40_000, ms: 5_000, mime: "audio/webm;codecs=opus" })).toBeNull();
    expect(errorDeVoz({ bytes: 40_000, ms: 300, mime: "audio/webm" })).toMatch(/vacía/);
    expect(errorDeVoz({ bytes: 0, ms: 5_000, mime: "audio/webm" })).toMatch(/vacía/);
    expect(errorDeVoz({ bytes: MAX_BYTES_DE_VOZ + 1, ms: 90_000, mime: "audio/mp4" })).toMatch(/pesa demasiado/);
    expect(errorDeVoz({ bytes: 40_000, ms: 5_000, mime: "video/webm" })).toMatch(/no graba/);
  });

  it("en memoria: la nota queda como mensaje «Nota de voz» con su duración, cuenta como mensaje y se puede oír", async () => {
    const repo = repositorioDelegarEnMemoria("eyder", "America/Merida", enviosDePrueba("2026-12-01"), recibidasDePrueba("2026-12-01"));
    const [enviado] = await repo.enviados();
    const antes = soloMensajes(await repo.conversacion(enviado.id)).length;
    const nota = await repo.mandarVoz(enviado.id, { audio: "QUJD", mime: "audio/webm", segundos: 9 });
    expect(nota).toMatchObject({ autor: "eyder", tipo: "message", texto: TEXTO_DE_VOZ, voz: 9 });
    expect(soloMensajes(await repo.conversacion(enviado.id))).toHaveLength(antes + 1);
    expect(await repo.audioDeVoz(nota.id)).toEqual({ mime: "audio/webm", audio: "QUJD" });
    await expect(repo.audioDeVoz("no-existe")).rejects.toThrow(/No existe/);
    await expect(repo.mandarVoz("no-existe", { audio: "QUJD", mime: "audio/webm", segundos: 9 })).rejects.toThrow(/no tiene conversación/);
  });
});
