// Fase 5: la campana (docs/04-notificaciones.md) en escritorio, contra /prueba (datos de Eyder).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

const campana = (page: Page) => page.locator(".btn-campana");
const lista = (page: Page) => page.locator(".menu.notif");
const items = (page: Page) => lista(page).locator(".notif-item:not(.is-read)");
const leidas = (page: Page) => lista(page).locator(".notif-item.is-read");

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
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await expect(campana(page).locator(".n")).toHaveText("3"); // quedan terminado, respuesta y nuevo
  await expect(campana(page).locator(".n")).not.toHaveClass(/hot/);
  await expect(ficha(page, "Aprobar el presupuesto").locator(".urge")).toBeVisible();
});

test("el terminado abre Enviados en «Hechos», con esa persona; abrir Enviados lo da por visto", async ({ page }) => {
  await abrirCampana(page);
  await items(page).nth(1).click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.getByLabel("Hechos")).toBeChecked();
  await expect(panel.locator(".sent-who-on .who-name")).toBeVisible();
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

// ── Paquete 1, punto 11: avisos con historial ──
test("lo nuevo lleva punto (rojo si es toque) y título en negrita; lo leído va abajo, sin punto, tenue y con su hora", async ({ page }) => {
  await abrirCampana(page);
  await expect(items(page)).toHaveCount(5);
  const color = (sel: string) => page.evaluate((s) => getComputedStyle(document.querySelector(s)!).backgroundColor, sel);
  const peligro = await page.evaluate(() => {
    const p = document.createElement("i");
    p.style.background = "var(--danger)";
    document.querySelector(".menu.notif")!.append(p);
    const c = getComputedStyle(p).backgroundColor;
    p.remove();
    return c;
  });
  expect(await color(".menu.notif .notif-item.urgent .nd")).toBe(peligro);
  expect(await color(".menu.notif .notif-item:not(.urgent):not(.is-read) .nd")).not.toBe(peligro);
  await expect(items(page).nth(2).locator("b")).toHaveCSS("font-weight", "600");
  // El rótulo separa; debajo, de la más reciente a la más vieja.
  await expect(lista(page).locator(".notif-sec")).toHaveText("Ya leídas");
  await expect(leidas(page)).toHaveCount(3);
  await expect(leidas(page).locator(".nd")).toHaveCount(0);
  await expect(leidas(page).nth(0).locator("b")).toHaveCSS("font-weight", "500");
  await expect(leidas(page).locator("b")).toHaveText([
    "Sofía pasó un pendiente tuyo a Por hacer",
    "Ana pasó un pendiente tuyo a Hoy",
    "Diego pasó un pendiente tuyo a En revisión",
  ]);
  await expect(leidas(page).nth(0).locator(".nw")).toHaveText(/^ayer \d{1,2}:\d{2}/);
});

test("con 5 avisos nuevos, «Marcar todo como leído»: la cuenta queda en 0 y los 5 aparecen bajo «Ya leídas»", async ({ page }) => {
  await abrirCampana(page);
  await lista(page).getByRole("button", { name: "Marcar todo como leído" }).click();
  await expect(campana(page).locator(".n")).toHaveCount(0);
  await expect(items(page)).toHaveCount(0);
  await expect(lista(page).locator(".notif-empty")).toHaveText("Estás al día. Nada nuevo.");
  await expect(lista(page).getByRole("button", { name: "Marcar todo como leído" })).toHaveCount(0);
  await expect(leidas(page)).toHaveCount(8);
  // De la más reciente a la más vieja, cada una con su hora.
  await expect(leidas(page).nth(0).locator("b")).toHaveText("Diego te dio un toque: esto urge");
  await expect(leidas(page).nth(0).locator(".nw")).toHaveText("hoy 8:50 a.m.");
  await expect(leidas(page).nth(1).locator("b")).toHaveText('Ana respondió en "Enviar accesos del pixel al cliente nuevo"');
  await page.keyboard.press("Escape");
  await expect(lista(page)).toHaveCount(0);
});

test("abrir un aviso por error y cerrar: sigue estando en «Ya leídas»", async ({ page }) => {
  await abrirCampana(page);
  await items(page).locator("b", { hasText: "Ana te envió un pendiente" }).click();
  await expect(page.locator("dialog.hoja")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.hoja")).toBeHidden();
  await expect(campana(page).locator(".n")).toHaveText("4");
  await abrirCampana(page);
  await expect(items(page).locator("b", { hasText: "Ana te envió un pendiente" })).toHaveCount(0);
  await expect(leidas(page).locator("b", { hasText: "Ana te envió un pendiente" })).toHaveCount(1);
});

test("tocar una leída lleva al mismo lugar que cuando era nueva", async ({ page }) => {
  await abrirCampana(page);
  await leidas(page).locator("b", { hasText: "Ana pasó un pendiente tuyo a Hoy" }).click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.getByLabel("Abiertos")).toBeChecked();
  await expect(panel.locator(".sent-row", { hasText: "Enviar accesos del pixel" })).toBeVisible();
  // Y la de una ficha mía abre la ficha.
  await page.keyboard.press("Escape");
  await abrirCampana(page);
  await items(page).locator("b", { hasText: "Ana te envió un pendiente" }).click();
  await expect(page.locator("dialog.hoja")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.hoja")).toBeHidden();
  await abrirCampana(page);
  await leidas(page).locator("b", { hasText: "Ana te envió un pendiente" }).click();
  await expect(page.locator("dialog.hoja")).toBeVisible();
  await expect(page.locator("dialog.hoja")).toContainText("Ana");
});

test("si el pendiente ya no existe: «Ese pendiente ya no está en tu tablero.»", async ({ page }) => {
  await abrirCampana(page);
  await items(page).locator("b", { hasText: "Ana te envió un pendiente" }).click();
  await page.locator("dialog.hoja summary").click();
  await page.locator("dialog.hoja").getByRole("button", { name: "Eliminar pendiente" }).click();
  await abrirCampana(page);
  await leidas(page).locator("b", { hasText: "Ana te envió un pendiente" }).click();
  await expect(page.locator(".toast.show")).toContainText("Ese pendiente ya no está en tu tablero.");
});

test("en concentración no hay historial: solo el toque", async ({ page }) => {
  await page.locator("#stDay").click();
  await expect(campana(page).locator(".n")).toHaveText("1");
  await abrirCampana(page);
  await expect(items(page)).toHaveCount(1);
  await expect(leidas(page)).toHaveCount(0);
  await expect(lista(page).locator(".notif-sec")).toHaveCount(0);
});
