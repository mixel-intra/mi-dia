// Fase 5: la campana (docs/04-notificaciones.md) en escritorio, contra /prueba (datos de Eyder).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

const campana = (page: Page) => page.locator(".btn-campana");
const lista = (page: Page) => page.locator(".menu.notif");
const items = (page: Page) => lista(page).locator(".notif-item");

async function abrirCampana(page: Page) {
  await campana(page).click();
  await expect(lista(page)).toBeVisible();
}

test("globo rojo con 5; el toque primero, el terminado (verde) segundo, luego lo demás", async ({ page }) => {
  await expect(campana(page).locator(".n")).toHaveText("5");
  await expect(campana(page).locator(".n")).toHaveClass(/hot/);
  await abrirCampana(page);
  await expect(items(page).nth(0)).toHaveClass(/urgent/);
  await expect(items(page).nth(0).locator("b")).toHaveText("Diego te dio un toque: esto urge");
  await expect(items(page).nth(1)).toHaveClass(/good/);
  await expect(items(page).nth(1).locator("b")).toHaveText("Diego terminó un pendiente tuyo");
  await expect(items(page).locator("b")).toContainText([
    "Diego te dio un toque: esto urge",
    "Diego terminó un pendiente tuyo",
    'Ana respondió en "Enviar accesos del pixel al cliente nuevo"',
    'Diego comentó en "Aprobar el presupuesto de pauta de diciembre"',
    "Ana te envió un pendiente",
  ]);
  await expect(items(page).nth(2).locator(".nx")).toHaveText("Hoy queda. Me faltaba el acceso al Business Manager.");
});

test("el toque abre la ficha: se ven el toque y el comentario; «Urge» sigue", async ({ page }) => {
  await abrirCampana(page);
  await items(page).nth(0).click();
  await expect(page.locator("dialog.hoja .urge-note")).toBeVisible();
  await page.locator("dialog.hoja").getByRole("button", { name: "Listo" }).click();
  await expect(campana(page).locator(".n")).toHaveText("3"); // quedan terminado, respuesta y nuevo
  await expect(campana(page).locator(".n")).not.toHaveClass(/hot/);
  await expect(ficha(page, "Aprobar el presupuesto").locator(".urge")).toBeVisible();
});

test("el terminado abre Enviados en «Hechos», con esa persona; abrir Enviados lo da por visto", async ({ page }) => {
  await abrirCampana(page);
  await items(page).nth(1).click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.getByLabel("Hechos")).toBeChecked();
  await expect(panel.locator(".chip input:checked")).toHaveCount(1);
  await expect(panel.locator(".sent-row", { hasText: "Reporte de leads" })).toBeVisible();
  await expect(campana(page).locator(".n")).toHaveText("4");
});

test("la respuesta abre Enviados con esa persona y la conversación a la vista", async ({ page }) => {
  await abrirCampana(page);
  await items(page).nth(2).click();
  const fila = page.locator("dialog.drawer .sent-row", { hasText: "Enviar accesos del pixel" });
  await expect(fila.locator(".chat-bar")).toContainText("Conversación con Ana");
  await expect(campana(page).locator(".n")).not.toHaveText("5");
});

test("mover «te envió un pendiente» de Recibidos lo da por visto", async ({ page }) => {
  await ficha(page, "Revisar la propuesta del hotel").focus();
  await page.keyboard.press("Shift+ArrowRight");
  expect(await titulos(page, "todo")).toContain("Revisar la propuesta del hotel boutique antes de mandarla");
  await expect(campana(page).locator(".n")).toHaveText("4");
  await abrirCampana(page);
  await expect(items(page).locator("b", { hasText: "Ana te envió un pendiente" })).toHaveCount(0);
});

test("«Marcar todo como visto» deja la campana en cero: «Estás al día. Nada nuevo.»", async ({ page }) => {
  await abrirCampana(page);
  await lista(page).getByRole("button", { name: "Marcar todo como visto" }).click();
  await expect(campana(page).locator(".n")).toHaveCount(0);
  await expect(lista(page).locator(".notif-empty")).toHaveText("Estás al día. Nada nuevo.");
  await page.keyboard.press("Escape");
  await expect(lista(page)).toHaveCount(0);
});
