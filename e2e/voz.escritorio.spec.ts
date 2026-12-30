// Notas de voz en la conversación (docs/02, sección 25; decisión 178). Contra /prueba, con un
// micrófono de mentira: un tono que la propia página genera. Nada se graba de verdad ni se pide
// permiso al sistema (el micrófono falso de Chrome se queda colgado sin pantalla en macOS).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso } from "./ayudas";

const panel = (page: Page) => page.locator("dialog.drawer[open]");

async function abrirChat(page: Page, conMicrofono = true) {
  if (conMicrofono) {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const audio = new AudioContext();
        const tono = audio.createOscillator();
        const salida = audio.createMediaStreamDestination();
        tono.connect(salida);
        tono.start();
        return salida.stream;
      };
    });
  }
  await abrirTablero(page);
  await page.locator(".btn-enviados").click();
  await panel(page).locator(".sx-turn-h").click();
  const fila = panel(page).locator(".sent-row", { hasText: "Enviar accesos del pixel" }).first();
  await fila.locator(".s-top").click();
  await expect(fila.locator(".chat-bar")).toContainText("Conversación con Ana · 2");
  return fila;
}

test("sin texto el botón es el micrófono; al escribir vuelve la flecha de enviar", async ({ page }) => {
  const fila = await abrirChat(page);
  await expect(fila.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
  await expect(fila.getByRole("button", { name: "Enviar comentario" })).toHaveCount(0);
  await fila.getByPlaceholder("Escríbele a Ana…").fill("Va");
  await expect(fila.getByRole("button", { name: "Enviar comentario" })).toBeVisible();
  await expect(fila.getByRole("button", { name: "Grabar nota de voz" })).toHaveCount(0);
});

test("grabar y mandar: la nota queda en la conversación con su duración, cuenta como mensaje y se puede oír", async ({ page }) => {
  const fila = await abrirChat(page);
  await fila.getByRole("button", { name: "Grabar nota de voz" }).click();
  const reloj = fila.getByRole("timer");
  await expect(reloj).toContainText("0:01", { timeout: 5000 });
  await expect(reloj).toContainText("de 2:00");
  await expect(fila.getByPlaceholder("Escríbele a Ana…")).toHaveCount(0);
  await page.waitForTimeout(700);
  await fila.getByRole("button", { name: "Mandar nota de voz" }).click();

  const nota = fila.locator(".msg.mine.msg-voz");
  await expect(nota).toHaveCount(1);
  await expect(nota.locator(".voz-t")).toHaveText(/^0:0[1-5]$/); // en GitHub, que va más lento, la grabación sale de 3 s
  await expect(fila.locator(".chat-bar")).toContainText("Conversación con Ana · 3");
  await expect(fila.getByPlaceholder("Escríbele a Ana…")).toBeVisible();

  await nota.getByRole("button", { name: "Reproducir la nota de voz" }).click();
  await expect(nota.getByRole("button", { name: "Pausar la nota de voz" })).toBeVisible();
  await nota.getByRole("button", { name: "Pausar la nota de voz" }).click();
  await expect(nota.getByRole("button", { name: "Reproducir la nota de voz" })).toBeVisible();
});

test("cancelar tira lo grabado: no se manda nada", async ({ page }) => {
  const fila = await abrirChat(page);
  await fila.getByRole("button", { name: "Grabar nota de voz" }).click();
  await expect(fila.getByRole("timer")).toBeVisible();
  await page.waitForTimeout(900);
  await fila.getByRole("button", { name: "Cancelar la nota de voz" }).click();
  await expect(fila.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
  await expect(fila.locator(".msg-voz")).toHaveCount(0);
  await expect(fila.locator(".chat-bar")).toContainText("Conversación con Ana · 2");
  await expect(aviso(page)).toHaveCount(0);
});

test("sin permiso del micrófono: lo dice y no cambia nada", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  const fila = await abrirChat(page, false);
  await fila.getByRole("button", { name: "Grabar nota de voz" }).click();
  await expect(aviso(page)).toContainText("No hay permiso para usar el micrófono");
  await expect(fila.getByRole("button", { name: "Grabar nota de voz" })).toBeVisible();
});
