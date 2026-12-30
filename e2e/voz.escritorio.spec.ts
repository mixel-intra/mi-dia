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

test("sin texto sale el micrófono; al escribir, la flecha de enviar", async ({ page }) => {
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
