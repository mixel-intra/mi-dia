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
  await expect(panel(page)).toContainText("Esperando respuesta · 2");
  const abajo = panel(page).locator(".chat-row:not(.toca)", { hasText: "Aprobar el presupuesto de pauta" });
  await expect(abajo).toContainText("Tú: Sí, hoy te confirmo");
  // Baja ya recogida; se puede volver a abrir.
  await expect(abajo.locator(".chat-hilo")).toHaveCount(0);
  await abajo.locator(".chat-main").click();
  await expect(abajo.locator(".chat-hilo")).toBeVisible();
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

// ── docs/02, sección 31 ──
test("«Visto» bajo mi último mensaje cuando la otra persona ya lo vio", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  const fila = panel(page).locator(".chat-row", { hasText: "Probar el flujo de recuperación" });
  await expect(fila).toContainText("Tú: ¿Lo pruebas el jueves con dos leads reales?");
  await fila.locator(".chat-main").click();
  await expect(fila.locator(".msg.mine small")).toHaveText(/Tú · ayer .* · Visto$/);
  // Lo que escribo ahora todavía no lo ve nadie.
  await fila.getByPlaceholder(/Escríbele a Sofía/).fill("¿Va?");
  await page.keyboard.press("Enter");
  await expect(fila.locator(".msg.mine small").last()).not.toContainText("Visto");
  await expect(fila.locator(".msg.mine small").first()).not.toContainText("Visto");
});

test("«Te toca» también trae los vistos buenos que debo y abre esa fila en Enviados", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 3");
  await boton(page).click();
  await panel(page).locator(".chat-row", { hasText: "Ya lo cerró: falta tu visto bueno" }).locator(".chat-main").click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator("dialog.drawer .sent-row.is-open", { hasText: "Reporte de leads de la semana" })).toBeVisible();
});

test("«En espera»: lo que cerré y espera su visto bueno; tocarla abre la ficha", async ({ page }) => {
  await abrirTablero(page, "?muestra");
  await expect(ficha(page, "Cotización del evento de enero").locator(".wait")).toHaveText("En espera");
  await boton(page).click();
  await expect(panel(page).locator(".chat-sec.espera")).toHaveText("En espera · 1");
  await panel(page).locator(".chat-row", { hasText: "Ya lo cerraste: falta su visto bueno" }).locator(".chat-main").click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toContainText("En espera del visto bueno de Ana");
});

test("«Pedir visto bueno» desde la tarjeta, sin abrirla", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, "Aprobar el presupuesto de pauta");
  await expect(tarjeta.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await tarjeta.getByRole("button", { name: "Marcar como hecho" }).click();
  await tarjeta.getByRole("button", { name: "Pedir visto bueno" }).click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toHaveCount(0);
  await expect(tarjeta.locator(".wait")).toHaveText("En espera");
  await expect(tarjeta.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await boton(page).click();
  await expect(panel(page).locator(".chat-sec.espera")).toHaveText("En espera · 1");
});
