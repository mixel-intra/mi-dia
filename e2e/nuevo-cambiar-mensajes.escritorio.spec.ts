// La plática abierta al final, y editar o eliminar lo que escribí (docs/02, sección 46), contra /prueba?nuevo.
import { expect, test, type Locator, type Page } from "@playwright/test";

const panel = (page: Page) => page.locator(".n-panel");
const burbuja = (page: Page, texto: string) => panel(page).locator(".n-g", { hasText: texto });

async function conAna(page: Page) {
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  await expect(panel(page)).toBeVisible();
}
async function escribe(page: Page, texto: string) {
  const campo = panel(page).locator(".n-pie input[type=text]");
  await campo.fill(texto);
  await campo.press("Enter");
  // Ya confirmado: antes no se puede cambiar.
  await expect(burbuja(page, texto).locator(".n-acs")).toHaveCount(1);
}
async function menuDe(page: Page, texto: string) {
  await burbuja(page, texto).hover();
  await burbuja(page, texto).getByRole("button", { name: "Más del mensaje" }).click();
}

test("la ficha abre con los detalles recogidos y la plática abierta al final", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-card", { hasText: "Aprobar el presupuesto" }).first().click();
  const p = panel(page);
  const platica = p.getByRole("button", { name: /^Plática/ });
  const detalles = p.getByRole("button", { name: /^Detalles/ });
  await expect(platica).toHaveAttribute("aria-expanded", "true");
  await expect(detalles).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(600);
  const y = async (b: typeof platica) => (await b.boundingBox())!.y;
  expect(await y(detalles)).toBeLessThan(await y(platica));
  await expect(p.locator('.n-pie input[type="text"]')).toBeInViewport();
  await detalles.click();
  await expect(p.getByText("Lo pidió", { exact: true })).toBeInViewport();
});

test("lo que envié va igual: Detalles, Movimientos y, abierta, la plática", async ({ page }) => {
  await conAna(page);
  await burbuja(page, "¿Cómo vas con esto?").first().click();
  const p = panel(page);
  const botones = p.locator(".n-ac > button");
  await expect(botones).toHaveText([/^Detalles/, /^Movimientos/, /^Plática/]);
  expect(await botones.evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-expanded")))).toEqual(["false", "false", "true"]);
});

test("una ficha mía, sin plática, abre con sus detalles", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-card", { hasText: "Cotizar licencias" }).first().click();
  await expect(panel(page).getByRole("button", { name: /^Detalles/ })).toHaveAttribute("aria-expanded", "true");
});

test("edito lo que acabo de mandar", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Nos vemos a las 4");
  const campo = panel(page).locator(".n-pie input[type=text]");
  await campo.fill("a medias");
  await menuDe(page, "Nos vemos a las 4");
  await page.getByRole("menuitem", { name: "Editar" }).click();
  const editar = page.getByRole("textbox", { name: "Editar mensaje" });
  await expect(editar).toBeFocused();
  await expect(editar).toHaveValue("Nos vemos a las 4");
  await editar.fill("Nos vemos a las 5");
  await editar.press("Enter");
  await expect(burbuja(page, "Nos vemos a las 5")).toHaveCount(1);
  await expect(burbuja(page, "Nos vemos a las 4")).toHaveCount(0);
  await expect(panel(page).getByText(/Editado/)).toBeVisible();
  // Lo que estaba escribiendo sigue ahí.
  await expect(campo).toHaveValue("a medias");
});

test("Esc deja de editar sin cerrar el chat", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Se queda igual");
  await menuDe(page, "Se queda igual");
  await page.getByRole("menuitem", { name: "Editar" }).click();
  await page.getByRole("textbox", { name: "Editar mensaje" }).fill("Otra cosa");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Editar mensaje" })).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await expect(burbuja(page, "Se queda igual")).toHaveCount(1);
});

test("elimino y puedo deshacer; si no, se va", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Mensaje equivocado");
  await menuDe(page, "Mensaje equivocado");
  await page.getByRole("menuitem", { name: "Eliminar" }).click();
  await expect(burbuja(page, "Mensaje equivocado")).toHaveCount(0);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(burbuja(page, "Mensaje equivocado")).toHaveCount(1);
  await menuDe(page, "Mensaje equivocado");
  await page.getByRole("menuitem", { name: "Eliminar" }).click();
  await page.waitForTimeout(5600);
  await page.evaluate(() => void window.dispatchEvent(new Event("prueba:cambio")));
  await page.waitForTimeout(800);
  await expect(burbuja(page, "Mensaje equivocado")).toHaveCount(0);
});

test("a los 15 minutos ya no se puede, y lo de la otra persona nunca", async ({ page }) => {
  await page.clock.install();
  await conAna(page);
  await page.clock.runFor(1000);
  await escribe(page, "Ya quedó dicho");
  const opciones = async (de: Locator) => {
    await de.hover();
    await de.getByRole("button", { name: "Más del mensaje" }).click();
    const texto = await page.getByRole("menuitem").allTextContents();
    await page.keyboard.press("Escape");
    await page.clock.runFor(1000);
    return texto;
  };
  expect(await opciones(burbuja(page, "Ya quedó dicho"))).toContain("Eliminar");
  await page.clock.fastForward(16 * 60_000);
  expect(await opciones(burbuja(page, "Ya quedó dicho"))).toEqual(["Destacar", "Hacer pendiente"]);
  expect(await opciones(panel(page).locator(".n-g:not(.yo)", { hasText: "¿Te mando la liga?" }))).toEqual(["Destacar", "Hacer pendiente"]);
});
