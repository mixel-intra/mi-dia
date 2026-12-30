// Lo de todos los días solo con teclado, sin ratón (docs/02 §1 y docs/03).
import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirTablero, aviso, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page, "?nuevo");
});

/** Tab hasta que el foco llegue ahí. */
async function tabHasta(page: Page, donde: Locator, n = 60) {
  for (let i = 0; i < n; i++) {
    if (await donde.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("El foco nunca llegó");
}

test("la ficha: Enter la abre, Esc la cierra y el foco vuelve; Mayús + → la mueve", async ({ page }) => {
  const f = ficha(page, "Armar caso de éxito");
  const panel = page.locator(".n-panel .n-pg:not([inert])");
  await tabHasta(page, f);
  await page.keyboard.press("Enter");
  await expect(panel.getByLabel("Título")).toHaveValue(/Armar caso de éxito/);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(f).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(aviso(page)).toContainText("Movido a Hoy");
  expect(await titulos(page, "doing")).toContain("Armar caso de éxito para la propuesta");
  await expect(f).toBeFocused();
});

test("la palomita y «Deshacer»", async ({ page }) => {
  await tabHasta(page, ficha(page, "Flujo de WhatsApp").locator(".check"));
  await page.keyboard.press("Enter");
  await expect(aviso(page)).toContainText("Marcado como hecho");
  expect(await titulos(page, "done")).toContain("Flujo de WhatsApp para recuperar leads fríos");
  await aviso(page).getByRole("button", { name: "Deshacer" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => titulos(page, "doing")).toContain("Flujo de WhatsApp para recuperar leads fríos");
});

test("N crea, Enter lo agrega y Esc cierra sin agregar", async ({ page }) => {
  const d = page.locator("dialog.n-crear");
  await page.keyboard.press("n");
  await expect(d.getByLabel("Título")).toBeFocused();
  await page.keyboard.type("Llamar al banco");
  await page.keyboard.press("Enter");
  await expect(d).toHaveCount(0);
  expect((await titulos(page, "todo"))[0]).toBe("Llamar al banco");
  await page.keyboard.press("n");
  await page.keyboard.press("Escape");
  await expect(d).toHaveCount(0);
  expect(await titulos(page, "todo")).toHaveLength(5);
});
