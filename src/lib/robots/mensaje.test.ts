import { describe, expect, it } from "vitest";
import { enPartes, leerMensaje, LARGO_DE_PARTE } from "./mensaje";

describe("lo que manda un robot", () => {
  it("el texto sale como viene, con sus renglones", () => {
    expect(leerMensaje({ text: "Lead nuevo\nBoda, 120 personas" })).toBe("Lead nuevo\nBoda, 120 personas");
    for (const nada of [null, "hola", [], {}, { text: 5 }, { text: "  \n " }]) expect(leerMensaje(nada)).toBe("");
  });
  it("el formato de Slack queda en texto simple", () => {
    expect(leerMensaje({ text: "*Lead nuevo* &amp; listo: <https://a.mx/x|Ver ficha> <https://b.mx> <mailto:a@b.mx|a@b.mx> <!channel>" })).toBe("Lead nuevo & listo: Ver ficha: https://a.mx/x https://b.mx a@b.mx");
    expect(leerMensaje({ text: "2 * 3 * 4" })).toBe("2 * 3 * 4");
  });
  it("entiende bloques y adjuntos", () => {
    const blocks = [
      { type: "header", text: { type: "plain_text", text: "Lead nuevo" } },
      { type: "section", fields: [{ type: "mrkdwn", text: "*Nombre:* Carla" }, { type: "mrkdwn", text: "*Tipo:* Boda" }] },
      { type: "divider" },
    ];
    expect(leerMensaje({ text: "aviso", blocks })).toBe("Lead nuevo\nNombre: Carla\nTipo: Boda");
    expect(leerMensaje({ text: "Lead", attachments: [{ title: "Carla", fields: [{ title: "Tipo", value: "Boda" }] }] })).toBe("Lead\nCarla\nTipo: Boda");
    expect(leerMensaje({ attachments: [{ fallback: "Solo esto" }] })).toBe("Solo esto");
  });
  it("lo largo sigue en otro mensaje sin cortar renglones", () => {
    const renglon = "a".repeat(150);
    const partes = enPartes(Array(30).fill(renglon).join("\n"));
    expect(partes.length).toBeGreaterThan(1);
    for (const p of partes) {
      expect(p.length).toBeLessThanOrEqual(LARGO_DE_PARTE);
      expect(p.split("\n").every((r) => r === renglon)).toBe(true);
    }
    expect(enPartes("x".repeat(5000)).join("")).toHaveLength(5000);
  });
});
