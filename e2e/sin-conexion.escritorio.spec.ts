// Fase 8: sin conexión y estados vacíos (docs/10, D; docs/03, «Estados vacíos y avisos»).
// En /prueba el repositorio en memoria falla como el servidor cuando no hay red (decisión 107).
import { expect, test } from "@playwright/test";
import { abrirTablero, aviso, columna, titulos } from "./ayudas";

test("sin red: el cambio se queda, espera y se guarda solo al volver; avisa antes de cerrar", async ({ page, context }) => {
  await abrirTablero(page);
  await context.setOffline(true);
  const banda = page.locator(".sin-red");
  await expect(banda).toHaveText("Sin conexión. Lo que cambies se guarda en cuanto vuelva.");

  // Mover con teclado mientras no hay red.
  await page.locator(".card", { hasText: "Armar caso de éxito" }).focus();
  await page.keyboard.press("Shift+ArrowRight");
  expect(await titulos(page, "doing")).toContain("Armar caso de éxito para la propuesta");
  await expect(banda).toHaveText("Sin conexión. Tus cambios se guardan en cuanto vuelva.");
  await expect(page.getByText("No se pudo guardar")).toHaveCount(0);

  // Con algo sin guardar, cerrar la página pide confirmación.
  let pregunto = false;
  page.once("dialog", async (d) => {
    pregunto = d.type() === "beforeunload";
    await d.dismiss();
  });
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => pregunto).toBe(true);
  expect(page.isClosed()).toBe(false);

  // Vuelve la red: se guarda lo pendiente y la banda se va.
  await context.setOffline(false);
  await expect(aviso(page)).toContainText("Volvió la conexión. Ya se guardó lo pendiente.");
  await expect(banda).toHaveCount(0);
  expect(await titulos(page, "doing")).toContain("Armar caso de éxito para la propuesta");
});

test("tablero vacío: textos de cada columna, pie «Sin pendientes», sin abrir «Empezar mi día»", async ({ page }) => {
  await abrirTablero(page, "?vacio");
  for (const col of ["todo", "doing", "review"] as const) await expect(columna(page, col).locator(".empty")).toHaveText("Sin pendientes.");
  await expect(columna(page, "done").locator(".empty")).toHaveText("Lo que termines aparece aquí.");
  await expect(columna(page, "inbox")).toBeHidden(); // Recibidos se oculta vacío
  await expect(page.locator(".foot .dp-done")).toHaveText("Sin pendientes");
  await page.waitForTimeout(900);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.locator("#stDay b")).toHaveText("0");
  await expect(page.locator("#stStreak b")).toHaveText("0 días");
  await expect(page.locator("#stSent b")).toHaveText("0/0");
  await page.locator("#stSent").click();
  await expect(page.locator("dialog.drawer .sent-empty")).toContainText("Aún no envías nada.");
  await page.keyboard.press("Escape");
  await page.locator(".btn-campana").click();
  await expect(page.locator(".menu.notif .notif-empty")).toHaveText("Estás al día. Nada nuevo.");
});

test("con filtro que no deja nada: «Nada con este filtro.»", async ({ page }) => {
  await abrirTablero(page);
  await page.getByRole("searchbox", { name: "Buscar pendientes" }).fill("zzzz");
  await expect(columna(page, "todo").locator(".empty")).toHaveText("Nada con este filtro.");
});
