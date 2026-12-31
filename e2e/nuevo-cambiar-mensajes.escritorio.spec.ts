// La plática abierta al final, y editar o eliminar lo que escribí (docs/02, sección 46), contra /prueba?nuevo.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel");
const burbuja = (page: Page, texto: string) => panel(page).locator(".n-g", { hasText: texto });

async function conAna(page: Page) {
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  await expect(panel(page)).toBeVisible();
}
async function escribe(page: Page, texto: string) {
  const campo = panel(page).locator(".n-pie textarea");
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
  await expect(p.locator('.n-pie textarea')).toBeInViewport();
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
  const campo = panel(page).locator(".n-pie textarea");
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
  expect(await opciones(burbuja(page, "Ya quedó dicho"))).toEqual(["Destacar", "Hacer pendiente", "Seleccionar"]);
  expect(await opciones(panel(page).locator(".n-g:not(.yo)", { hasText: "¿Te mando la liga?" }))).toEqual(["Destacar", "Hacer pendiente", "Seleccionar"]);
});

test("un mensaje largo se edita en su lugar y conserva sus renglones", async ({ page }) => {
  await conAna(page);
  const campo = panel(page).locator(".n-pie textarea");
  await campo.fill(`Hola, Ana. ${"Ya está la campaña nueva, revísala pero no la prendas. ".repeat(8)}`);
  await campo.press("Enter");
  await menuDe(page, "Hola, Ana.");
  await page.getByRole("menuitem", { name: "Editar" }).click();
  const editar = burbuja(page, "Cancelar").getByRole("textbox", { name: "Editar mensaje" });
  await expect(editar).toBeFocused();
  // Se ve completo: no hay que recorrerlo.
  expect(await editar.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "Guardar" })).toBeInViewport();
  await editar.fill("Hola, Ana.\n\nPor qué:");
  await editar.press("Shift+Enter");
  await editar.pressSequentially("- No daba resultados");
  await editar.press("Enter");
  const b = burbuja(page, "Hola, Ana.");
  await expect(b).toHaveCount(1);
  expect(await b.innerText()).toContain("Hola, Ana.\n\nPor qué:\n- No daba resultados");
});

test("en un chat escribo con renglones: Mayús+Enter baja y Enter manda", async ({ page }) => {
  await conAna(page);
  const campo = panel(page).locator(".n-pie textarea");
  await campo.pressSequentially("Uno");
  await campo.press("Shift+Enter");
  await campo.pressSequentially("Dos");
  await campo.press("Enter");
  await expect(campo).toHaveValue("");
  expect(await burbuja(page, "Uno").innerText()).toContain("Uno\nDos");
});

test("selecciono dos mensajes y hago un solo pendiente con la plática en las notas", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Ya quedó la campaña");
  await escribe(page, "La puedes dar de alta");
  await menuDe(page, "Ya quedó la campaña");
  await page.getByRole("menuitem", { name: "Seleccionar" }).click();
  await burbuja(page, "La puedes dar de alta").click();
  const barra = panel(page).getByRole("toolbar", { name: "Lo seleccionado" });
  await expect(barra).toContainText("2 mensajes");
  await barra.getByRole("button", { name: "Hacer pendiente" }).click();
  const crear = page.getByRole("dialog", { name: "Nuevo pendiente" });
  await expect(crear.getByRole("textbox", { name: "Notas" })).toHaveValue(/^\S+: Ya quedó la campaña\n\n\S+: La puedes dar de alta$/);
  await page.keyboard.press("Escape");
  await expect(barra).toHaveCount(0);
});

test("Esc suelta lo elegido sin cerrar el chat", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Para elegir");
  await menuDe(page, "Para elegir");
  await page.getByRole("menuitem", { name: "Seleccionar" }).click();
  await page.keyboard.press("Escape");
  await expect(panel(page).getByRole("toolbar", { name: "Lo seleccionado" })).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
});

test("reacciono y destaco varios de una vez", async ({ page }) => {
  await conAna(page);
  await escribe(page, "Primero");
  await escribe(page, "Segundo");
  const barra = panel(page).getByRole("toolbar", { name: "Lo seleccionado" });
  const elegir = async () => {
    await menuDe(page, "Primero");
    await page.getByRole("menuitem", { name: "Seleccionar" }).click();
    await burbuja(page, "Segundo").click();
    await barra.getByRole("button", { name: "Más de lo seleccionado" }).click();
  };
  await elegir();
  await page.getByRole("menuitem", { name: "Destacar" }).click();
  await expect(barra).toHaveCount(0);
  await elegir();
  await expect(page.getByRole("menuitem", { name: "Quitar de destacados" })).toBeVisible();
  await page.getByRole("group", { name: "Reaccionar" }).getByRole("button").first().click();
  await expect(barra).toHaveCount(0);
  await expect(panel(page).locator(".n-g.reac.yo")).toHaveCount(2);
});

test("lo escrito en un pendiente nuevo no se tira sin preguntar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const crear = page.getByRole("dialog", { name: "Nuevo pendiente" });
  const titulo = crear.getByRole("textbox", { name: "Título" });
  await page.keyboard.press("n");
  await titulo.fill("A medias");
  await page.keyboard.press("Escape");
  await expect(crear.getByRole("group", { name: "¿Descartar?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(titulo).toBeFocused();
  await expect(titulo).toHaveValue("A medias");
  await page.keyboard.press("Escape");
  await crear.getByRole("button", { name: "Descartar" }).click();
  await expect(page.locator("dialog.n-crear")).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(titulo).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.n-crear")).toHaveCount(0);
});
