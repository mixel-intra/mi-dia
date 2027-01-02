// Notas de voz en la conversación (docs/02, sección 25; decisión 178). Contra /prueba, con un
// micrófono de mentira: un tono que la propia página genera. Nada se graba de verdad ni se pide
// permiso al sistema (el micrófono falso de Chrome se queda colgado sin pantalla en macOS).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso } from "./ayudas";

const MICRO = "Grabar nota de voz";

async function abrirChat(page: Page, conMicrofono = true) {
  await page.addInitScript((si) => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (!si) throw new DOMException("no", "NotAllowedError");
      const audio = new AudioContext();
      const tono = audio.createOscillator();
      const salida = audio.createMediaStreamDestination();
      tono.connect(salida);
      tono.start();
      return salida.stream;
    };
  }, conMicrofono);
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  const p = page.locator(".n-panel .n-pg:not([inert])");
  await expect(p.getByLabel("Escríbele a Ana")).toBeVisible();
  return p;
}

test("sin texto salen las rayitas; al escribir, la flecha de enviar", async ({ page }) => {
  const p = await abrirChat(page);
  await expect(p.getByRole("button", { name: MICRO })).toBeVisible();
  await p.getByLabel("Escríbele a Ana").fill("Va");
  await expect(p.getByRole("button", { name: "Enviar", exact: true })).toBeVisible();
  await expect(p.getByRole("button", { name: MICRO })).toHaveCount(0);
});

test("grabo, la mando y se puede oír; descartar no manda nada", async ({ page }) => {
  const p = await abrirChat(page);
  const notas = p.locator(".n-g.yo .n-voz button");
  await p.getByRole("button", { name: MICRO }).click();
  await expect(p.locator(".n-grab time")).toBeVisible();
  await page.waitForTimeout(900);
  await p.getByRole("button", { name: "Descartar nota de voz" }).click();
  await expect(p.getByRole("button", { name: MICRO })).toBeVisible();
  await expect(notas).toHaveCount(0);

  await p.getByRole("button", { name: MICRO }).click();
  await expect(p.locator(".n-grab time")).toHaveText("0:01", { timeout: 5000 });
  await page.waitForTimeout(700);
  await p.getByRole("button", { name: "Enviar nota de voz" }).click();
  await expect(notas).toHaveCount(1);
  await notas.click();
  await expect(notas).toHaveAccessibleName("Pausar");
});

test("sin permiso del micrófono lo dice y no cambia nada", async ({ page }) => {
  const p = await abrirChat(page, false);
  await p.getByRole("button", { name: MICRO }).click();
  await expect(aviso(page)).toContainText("No hay permiso para usar el micrófono");
  await expect(p.getByRole("button", { name: MICRO })).toBeVisible();
});

/** El navegador «entiende» lo que la prueba le diga con window.dicta(...). */
async function conOido(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    class Oido {
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        w.dicta = (...partes: string[]) => this.onresult?.({ results: partes.map((transcript) => [{ transcript }]) });
        w.falla = (error: string) => { this.onerror?.({ error }); this.onend?.(); };
      }
      abort() {}
    }
    w.SpeechRecognition = w.webkitSpeechRecognition = Oido;
  });
}
const dicta = (page: Page, ...partes: string[]) => page.evaluate((p) => (window as unknown as { dicta: (...x: string[]) => void }).dicta(...p), partes);

test("dicto después de lo escrito, lo detengo y lo mando", async ({ page }) => {
  await conOido(page);
  const p = await abrirChat(page);
  const campo = p.getByLabel("Escríbele a Ana");
  const micro = p.getByRole("button", { name: "Dictar" });
  await expect(p.getByRole("button", { name: MICRO })).toBeVisible();
  await campo.fill("Oye Ana,");
  await micro.click();
  await expect(micro).toHaveAttribute("aria-pressed", "true");
  await dicta(page, "ya quedó");
  await dicta(page, "ya quedó", " la propuesta");
  await expect(campo).toHaveValue("Oye Ana, ya quedó la propuesta");
  await micro.click();
  await expect(micro).toHaveAttribute("aria-pressed", "false");
  await dicta(page, "esto ya no");
  await expect(campo).toHaveValue("Oye Ana, ya quedó la propuesta");
  await micro.click();
  await p.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(p.locator(".n-g.yo").last()).toContainText("Oye Ana, ya quedó la propuesta");
  await expect(micro).toHaveAttribute("aria-pressed", "false");
  await expect(campo).toHaveValue("");
});

test("dictar sin permiso lo dice; Esc lo detiene sin cerrar el chat", async ({ page }) => {
  await conOido(page);
  const p = await abrirChat(page);
  const micro = p.getByRole("button", { name: "Dictar" });
  await micro.click();
  await page.evaluate(() => (window as unknown as { falla: (x: string) => void }).falla("not-allowed"));
  await expect(aviso(page)).toContainText("No hay permiso para usar el micrófono");
  await expect(micro).toHaveAttribute("aria-pressed", "false");
  await micro.click();
  await page.keyboard.press("Escape");
  await expect(micro).toHaveAttribute("aria-pressed", "false");
  await expect(p.getByLabel("Escríbele a Ana")).toBeVisible();
});
