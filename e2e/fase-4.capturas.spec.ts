// Capturas de la Fase 4 contra el prototipo, a la misma hora simulada y el mismo ancho
// (1280 px en «escritorio», 390 px en «telefono»). Se guardan en docs/capturas/fase-4/.
// Solo corren con `pnpm capturas` (CAPTURAS=1).
//
// Estados: el panel de Enviados, una fila abierta con su conversación y la hoja de una ficha
// recibida con «Urge» y conversación.

import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { AHORA, abrirTablero, ficha } from "./ayudas";

test.skip(!process.env.CAPTURAS, "Solo con `pnpm capturas`");

const CARPETA = resolve(__dirname, "../docs/capturas/fase-4");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;

async function abrirPrototipo(page: Page) {
  await page.clock.setFixedTime(AHORA);
  await page.goto(PROTOTIPO);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1200); // el plan del día se abre solo a los 650 ms
  if (await page.locator("dialog#plan[open]").count()) await page.keyboard.press("Escape");
  await page.waitForTimeout(1800);
}

async function abrirNuestro(page: Page) {
  await abrirTablero(page);
  await expect(page.locator(".card").first()).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(500);
}

async function foto(page: Page, nombre: string, proyecto: string, lado: "prototipo" | "tablero") {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}-${lado}.png`, animations: "disabled" });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
});

test("panel de Enviados", async ({ page }, info) => {
  const tel = info.project.name === "telefono";
  await abrirPrototipo(page);
  await page.locator(tel ? "#stSent" : "#sentBtn").click();
  await foto(page, "enviados", info.project.name, "prototipo");

  await abrirNuestro(page);
  await page.getByRole("button", { name: "Enviados", exact: true }).click();
  await foto(page, "enviados", info.project.name, "tablero");
});

test("fila de Enviados abierta con su conversación", async ({ page }, info) => {
  const tel = info.project.name === "telefono";
  await abrirPrototipo(page);
  await page.locator(tel ? "#stSent" : "#sentBtn").click();
  await page.locator("#sentBody .s-top", { hasText: "Enviar accesos del pixel" }).click();
  await foto(page, "enviados-fila", info.project.name, "prototipo");

  await abrirNuestro(page);
  await page.getByRole("button", { name: "Enviados", exact: true }).click();
  await page.locator("dialog.drawer .s-top", { hasText: "Enviar accesos del pixel" }).click();
  await foto(page, "enviados-fila", info.project.name, "tablero");
});

test("hoja de una ficha recibida con «Urge» y conversación", async ({ page }, info) => {
  const tel = info.project.name === "telefono";
  await abrirPrototipo(page);
  if (tel) await page.locator("#segments [data-col='inbox']").click();
  await page.locator(".card", { hasText: "Aprobar el presupuesto" }).click();
  await foto(page, "hoja-recibida", info.project.name, "prototipo");

  await abrirNuestro(page);
  await ficha(page, "Aprobar el presupuesto").click();
  await foto(page, "hoja-recibida", info.project.name, "tablero");
});
