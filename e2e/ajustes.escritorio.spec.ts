// Ajustes del 6 de diciembre en escritorio (docs/02, sección 24; decisiones 172 a 177).
// Contra /prueba; «hoy» es el martes 1 de diciembre de 2026.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const panel = (page: Page) => page.locator("dialog.drawer[open]");

const HORAS = [
  ["07:50", "manana", "light"],
  ["15:00", "tarde", "light"],
  ["21:00", "noche", null],
] as const;

for (const sistema of ["dark", "light"] as const) {
  test(`la foto y la paleta van con la hora, no con el sistema (sistema ${sistema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: sistema });
    for (const [hora, parte, tema] of HORAS) {
      await page.clock.setFixedTime(new Date(`2026-12-01T${hora}:00-06:00`));
      await page.goto("/prueba?home");
      await expect(page.locator(".vista .sc").first(), hora).toHaveCSS("background-image", new RegExp(`fondos/silla-${parte}\\.jpg`));
      const raiz = page.locator("html");
      if (tema) {
        await expect(raiz, hora).toHaveAttribute("data-theme", tema);
        await expect(raiz, hora).not.toHaveAttribute("data-night");
      } else {
        await expect(raiz, hora).not.toHaveAttribute("data-theme");
        await expect(raiz, hora).toHaveAttribute("data-night", "");
      }
      // La tinta: oscura de día y clara de noche, con cualquier tema del sistema.
      const tinta = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--ink").trim());
      expect(tinta, hora).toBe(tema ? "#1b1a22" : "#f6f5fa");
    }
  });
}

test("«Listo» es una palomita con su nombre: en la ficha y en Enviados; el toque es ámbar", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  const listo = page.locator("dialog.hoja.ficha[open]").getByRole("button", { name: "Listo", exact: true });
  await expect(listo).toHaveText("");
  await expect(listo.locator("svg")).toBeVisible();
  await listo.click();

  await page.locator(".btn-enviados").click();
  const cerrar = panel(page).getByRole("button", { name: "Listo", exact: true });
  await expect(cerrar).toHaveText("");
  await expect(cerrar.locator("svg")).toBeVisible();

  // El toque es ámbar; eliminar sigue en rojo.
  await panel(page).locator(".sx-row").first().click();
  const colores = await panel(page).evaluate((p) => ({
    toque: getComputedStyle(p.querySelector(".s-act.s-urge")!).color,
    basurero: getComputedStyle(p.querySelector(".s-act.s-trash")!).color,
  }));
  expect(colores.toque).not.toBe(colores.basurero);
  await cerrar.click();
  await expect(panel(page)).toHaveCount(0);
});
