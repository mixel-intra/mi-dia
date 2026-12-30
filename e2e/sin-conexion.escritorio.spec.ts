// Sin conexión (docs/03, «Estados vacíos y avisos»).
// En /prueba el repositorio en memoria falla como el servidor cuando no hay red (decisión 107).
import { expect, test } from "@playwright/test";
import { abrirTablero, aviso, titulos } from "./ayudas";

test("sin red: el cambio se queda, espera y se guarda solo al volver; avisa antes de cerrar", async ({ page, context }) => {
  await abrirTablero(page, "?nuevo");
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
