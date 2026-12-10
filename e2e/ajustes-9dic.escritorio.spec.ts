// Ajustes del 9 dic (docs/02, sección 29): las notas crecen con lo escrito y lo que cerré y
// espera el visto bueno de quien me lo envió dice «En espera» y no se archiva.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("las notas crecen hasta unas ocho líneas; de ahí se recorren y se abren completas", async ({ page }) => {
  await abrirTablero(page);
  await page.locator(".card", { hasText: "Armar caso de éxito" }).click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.locator("summary", { hasText: "Más detalles" }).click();
  const notas = hoja.locator("#fNotes");
  const alto = async () => (await notas.boundingBox())!.height;
  const corto = await alto();
  await expect(hoja.getByRole("button", { name: "Ver las notas completas" })).toHaveCount(0);
  await notas.fill(Array.from({ length: 6 }, (_, i) => `Línea ${i + 1} del detalle`).join("\n"));
  await expect.poll(alto).toBeGreaterThan(corto + 40);
  // Nada queda cortado todavía.
  expect(await notas.evaluate((t) => t.scrollHeight <= t.clientHeight + 2)).toBe(true);
  await notas.fill(Array.from({ length: 60 }, (_, i) => `Línea ${i + 1}`).join("\n"));
  await expect.poll(alto).toBeLessThanOrEqual(198);
  // Completas, a casi toda la pantalla; lo que se escribe ahí queda en la ficha.
  await hoja.getByRole("button", { name: "Ver las notas completas" }).click();
  const grande = page.locator("dialog.notas-dlg[open]");
  await expect(grande).toContainText("Armar caso de éxito");
  expect((await grande.boundingBox())!.height).toBeGreaterThan(600);
  await grande.locator("textarea").fill("Nota corta desde la vista completa");
  await page.keyboard.press("Escape");
  await expect(grande).toHaveCount(0);
  // La ficha sigue abierta, con lo escrito.
  await expect(hoja).toBeVisible();
  await expect(notas).toHaveValue("Nota corta desde la vista completa");
});

test("lo que cierro y pide visto bueno queda «En espera», sin tachar, y no se archiva", async ({ page }) => {
  await abrirTablero(page, "?espera");
  const ficha = page.locator(".card", { hasText: "Aprobar el presupuesto de pauta" });
  await ficha.getByRole("button", { name: "Marcar como hecho" }).click();
  const hecho = page.locator('[data-col="done"]');
  const espera = hecho.locator(".card.is-waiting", { hasText: "Aprobar el presupuesto de pauta" });
  await expect(espera.locator(".wait")).toHaveText("En espera");
  await expect(espera.locator(".title")).toHaveCSS("text-decoration-line", "none");
  await expect(espera).toHaveAttribute("aria-label", /En espera de su visto bueno/);
  // La caja de Hecho archiva lo demás; lo que espera se queda a la vista.
  await hecho.getByRole("button", { name: /Archivar/ }).click();
  await expect(espera).toBeVisible();
});

test("sin visto bueno pedido, lo que cierro queda hecho como siempre", async ({ page }) => {
  await abrirTablero(page);
  await page.locator(".card", { hasText: "Aprobar el presupuesto de pauta" }).getByRole("button", { name: "Marcar como hecho" }).click();
  const hecha = page.locator('[data-col="done"] .card', { hasText: "Aprobar el presupuesto de pauta" });
  await expect(hecha).toBeVisible();
  await expect(hecha.locator(".wait")).toHaveCount(0);
});
