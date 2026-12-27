// Prototipo del tablero limpio (solo /prueba?limpio): menos a la vista, sin perder nada.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("sin anillos, reloj, vista ni barra de búsqueda; todo lo demás se alcanza", async ({ page }) => {
  await abrirTablero(page, "?limpio&chat=persona");
  for (const x of [".btn-enviados", ".dock", ".daypill", ".btn-vista", ".filters"]) await expect(page.locator(x)).toHaveCount(0);

  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  // Buscar y filtrar, por la misma lupa. Con algo filtrado, la barra sale y se puede limpiar.
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.locator("dialog.find").getByRole("button", { name: "Filtros" }).click();
  await expect(page.locator("dialog.find")).toHaveCount(0);
  const filtros = page.locator("dialog[open]");
  await filtros.locator("label.chip", { hasText: "Ventas" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".filters .f-clear")).toBeVisible();
  await page.locator(".filters .f-clear").click();
  await expect(page.locator(".filters")).toHaveCount(0);

  // La vista compacta vive en Configuración.
  await page.locator(".btn-perfil").click();
  const config = page.locator("dialog.settings[open]");
  await config.getByRole("button", { name: "Mi día" }).click();
  await config.locator(".seg label", { hasText: "Compacta" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#board")).toHaveClass(/compact/);

  // El «+» de la columna aparece al acercarse; Enviados se abre desde el chat.
  const mas = page.getByRole("button", { name: "Nuevo pendiente en Hoy" });
  await expect(mas).toHaveCSS("opacity", "0");
  await page.locator("#col-doing").hover();
  await expect(mas).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: /^Chat/ }).click();
  await page.getByRole("button", { name: "Todo lo que envié" }).click();
  await expect(page.locator("dialog.drawer[open]")).toBeVisible();
});

test("al cierre del día, el pie sí sale: hay algo que hacer en él", async ({ page }) => {
  await abrirTablero(page, "?limpio&dia=cerrado");
  await expect(page.locator(".foot")).toContainText("Día cerrado");
});
