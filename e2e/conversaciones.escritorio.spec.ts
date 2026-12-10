// Conversaciones (docs/02, sección 30): a quién le debo respuesta, responder ahí mismo, despachar
// sin responder, la marca «Te toca» en la tarjeta y «Pedir visto bueno» al cerrar algo recibido.
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const boton = (page: Page) => page.getByRole("button", { name: /^Conversaciones/ });
const panel = (page: Page) => page.getByRole("region", { name: "Conversaciones" });

test("la burbuja dice cuántas me tocan y el panel las lista con su último mensaje", async ({ page }) => {
  await abrirTablero(page);
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 2");
  await boton(page).click();
  await expect(panel(page).locator(".chat-row.toca")).toHaveCount(2);
  await expect(panel(page)).toContainText("Aprobar el presupuesto de pauta de diciembre");
  await expect(panel(page)).toContainText("¿Me confirmas hoy?");
  // La tarjeta de lo recibido lleva la misma marca.
  await expect(ficha(page, "Aprobar el presupuesto de pauta").locator(".toca")).toHaveText("Te toca");
});

test("verla no la quita; responder ahí mismo la pasa a «Esperando respuesta»", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  const fila = panel(page).locator(".chat-row", { hasText: "Aprobar el presupuesto de pauta" });
  await fila.locator(".chat-main").click();
  await expect(fila.locator(".chat-hilo")).toContainText("¿Me confirmas hoy?");
  // Abrirla la lee, pero sigue tocándome.
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 2");
  await fila.getByPlaceholder(/Escríbele a Diego/).fill("Sí, hoy te confirmo");
  await page.keyboard.press("Enter");
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te toca 1");
  await expect(panel(page)).toContainText("Esperando respuesta · 1");
  await expect(panel(page).locator(".chat-row:not(.toca)")).toContainText("Aprobar el presupuesto de pauta");
  await expect(ficha(page, "Aprobar el presupuesto de pauta").locator(".toca")).toHaveCount(0);
});

test("la palomita la despacha sin responder", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  await panel(page).getByRole("button", { name: /No necesita respuesta: Enviar accesos del pixel/ }).click();
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te toca 1");
  await expect(panel(page)).not.toContainText("Enviar accesos del pixel");
  await panel(page).getByRole("button", { name: /No necesita respuesta/ }).click();
  await expect(boton(page)).toHaveAccessibleName("Conversaciones");
  await expect(panel(page)).toContainText("Estás al día. Nadie espera respuesta tuya.");
});

test("Esc y tocar fuera cierran el panel", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await boton(page).click();
  await page.mouse.click(10, 400);
  await expect(panel(page)).toHaveCount(0);
});

test("cerré algo recibido que no pedía visto bueno: lo pido y queda «En espera»", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, "Aprobar el presupuesto de pauta");
  await tarjeta.getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(tarjeta.locator(".wait")).toHaveCount(0);
  await tarjeta.click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.getByRole("button", { name: "Pedir visto bueno" }).click();
  await expect(page.locator(".toast")).toContainText("Visto bueno pedido a Diego");
  await expect(hoja).toContainText("En espera del visto bueno de Diego");
  await expect(hoja.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await expect(tarjeta.locator(".wait")).toHaveText("En espera");
});

test("una ficha mía ya cerrada no ofrece pedir visto bueno", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Conciliar pagos").click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
});
