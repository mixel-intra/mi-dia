import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso } from "./ayudas";

// Tu chat en teléfono (docs/02, sección 53).

const pagina = (page: Page) => page.locator(".n-pg:not([inert])");
const nota = (page: Page, texto: string) => pagina(page).locator(".n-nota", { hasText: texto });

async function abrirMio(page: Page) {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-abremenu").tap();
  await page.locator(".n-tres").tap();
  await page.locator(".n-tuyo .n-cv").tap();
  await expect.poll(async () => (await page.locator(".n-panel").boundingBox())?.x).toBe(0);
  await page.waitForTimeout(500);
}

test("toco un mensaje, le pongo tema y nada se sale de la pantalla", async ({ page }) => {
  await abrirMio(page);
  await nota(page, "Preguntar precio").locator(".n-g").tap();
  const barra = pagina(page).getByRole("toolbar", { name: "Lo seleccionado" });
  await expect(barra).toBeVisible();
  await page.waitForTimeout(400);
  for (const b of await barra.getByRole("button").all()) {
    const c = (await b.boundingBox())!;
    expect(c.height).toBeGreaterThanOrEqual(42);
    expect(c.x + c.width).toBeLessThanOrEqual(390);
  }
  await barra.getByRole("button", { name: "Más de lo seleccionado" }).tap();
  await page.getByRole("menuitem", { name: "Poner tema" }).tap();
  const temas = page.locator(".n-pop.temas");
  // El teclado no sale solo: taparía los temas.
  await expect(temas.getByRole("textbox")).not.toBeFocused();
  const c = (await temas.boundingBox())!;
  expect(c.x).toBeGreaterThanOrEqual(0);
  expect(c.y).toBeGreaterThanOrEqual(0);
  await temas.getByText("Ventas").tap();
  await expect(aviso(page)).toContainText("En Ventas");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("dejar presionada una foto da sus opciones; tocarla la abre", async ({ page }) => {
  await abrirMio(page);
  const foto = pagina(page).locator(".n-nota .n-img").last();
  await foto.scrollIntoViewIfNeeded();
  const c = (await foto.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x + 60, y: c.y + c.height / 2 }] });
  await page.waitForTimeout(650);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("menuitem", { name: "Responder" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Seleccionar" }).tap();
  await expect(pagina(page).getByRole("toolbar", { name: "Lo seleccionado" })).toBeVisible();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await pagina(page).getByRole("button", { name: "Dejar de seleccionar" }).tap();
  await foto.tap();
  await expect(page.locator("dialog[open]")).toBeVisible();
});

test("el nombre abre mis temas; con el dedo, Enter baja de renglón", async ({ page }) => {
  await abrirMio(page);
  await pagina(page).getByRole("button", { name: "Tú" }).tap();
  await page.locator(".n-pop.temas").getByText("Compras").tap();
  await expect(nota(page, "Focos cálidos")).toBeVisible();
  const campo = pagina(page).getByRole("textbox", { name: "Mándate algo de Compras" });
  await campo.tap();
  await campo.pressSequentially("Pan\nLeche");
  await expect(campo).toHaveValue("Pan\nLeche");
  await pagina(page).getByRole("button", { name: /^(Mandar|Enviar)/ }).tap();
  await expect(nota(page, "Pan").getByRole("checkbox")).toHaveCount(2);
});
