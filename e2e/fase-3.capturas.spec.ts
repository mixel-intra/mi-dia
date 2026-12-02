// Capturas de la Fase 3 contra el prototipo, a la misma hora simulada y el mismo ancho
// (1280 px en «escritorio», 390 px en «telefono»). Se guardan en docs/capturas/fase-3/.
// Solo corren con `pnpm capturas` (CAPTURAS=1); va aparte de capturas.spec.ts para no chocar
// con la Fase 7.
//
// Estados: tablero en vista expandida y compacta, un filtro activo (Etiqueta: Ventas), la hoja
// de una ficha con estatus e historial, y la de una ficha con avance.

import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { AHORA, abrirTablero, ficha } from "./ayudas";

test.skip(!process.env.CAPTURAS, "Solo con `pnpm capturas`");

const CARPETA = resolve(__dirname, "../docs/capturas/fase-3");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;

type Lado = "prototipo" | "tablero";

async function abrirPrototipo(page: Page) {
  await page.clock.setFixedTime(AHORA);
  await page.goto(PROTOTIPO);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1200); // el plan del día se abre solo a los 650 ms
  if (await page.locator("dialog#plan[open]").count()) await page.keyboard.press("Escape");
  await page.waitForTimeout(1800); // el sol termina de recorrer el arco
}

async function abrirNuestro(page: Page, consulta = "") {
  await abrirTablero(page, consulta);
  await expect(page.locator(".card").first()).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }); // botón de desarrollo de Next
  await page.waitForTimeout(500);
}

async function foto(page: Page, nombre: string, proyecto: string, lado: Lado) {
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}-${lado}.png`, animations: "disabled" });
}

const telefono = (proyecto: string) => proyecto === "telefono";

for (const tema of ["light", "dark"] as const) {
  test(`expandida (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrirPrototipo(page);
    if (telefono(info.project.name)) await page.locator("#segments [data-col='doing']").click();
    await foto(page, `expandida-${tema}`, info.project.name, "prototipo");

    await abrirNuestro(page);
    if (telefono(info.project.name)) await page.locator("nav.segments button", { hasText: "Hoy" }).click();
    await foto(page, `expandida-${tema}`, info.project.name, "tablero");
  });
}

test("compacta", async ({ page }, info) => {
  await abrirPrototipo(page);
  if (telefono(info.project.name)) {
    await page.locator("#menuBtn").click();
    await page.locator("#viewItem").click();
    await page.locator("#segments [data-col='doing']").click();
  } else {
    await page.locator("#viewBtn").click();
  }
  await foto(page, "compacta", info.project.name, "prototipo");

  await abrirNuestro(page);
  if (telefono(info.project.name)) {
    await page.getByRole("button", { name: "Más opciones" }).click();
    await page.getByRole("menuitem", { name: "Cambiar a vista compacta" }).click();
    await page.locator("nav.segments button", { hasText: "Hoy" }).click();
  } else {
    await page.locator(".btn-vista").click();
  }
  await foto(page, "compacta", info.project.name, "tablero");
});

test("filtro Ventas", async ({ page }, info) => {
  await abrirPrototipo(page);
  await page.locator(telefono(info.project.name) ? "#filterBtn" : "#fltOpen").click();
  await foto(page, "hoja-filtros", info.project.name, "prototipo");
  await page.locator("#fsGroups label.chip", { hasText: "Ventas" }).click();
  await page.locator("#fsShow").click();
  await foto(page, "filtro-ventas", info.project.name, "prototipo");

  await abrirNuestro(page);
  await page.getByRole("button", { name: "Filtros", exact: true }).filter({ visible: true }).click();
  await foto(page, "hoja-filtros", info.project.name, "tablero");
  await page.locator(".hoja-filtros label.chip", { hasText: "Ventas" }).click();
  await page.locator(".hoja-filtros .btn-wide").click();
  await foto(page, "filtro-ventas", info.project.name, "tablero");
});

test("hoja con estatus e historial", async ({ page }, info) => {
  const titulo = "Recibir el pago de la factura de noviembre";
  await abrirPrototipo(page);
  if (telefono(info.project.name)) await page.locator("#segments [data-col='doing']").click();
  await page.locator(".card", { hasText: titulo }).click();
  await page.locator("#fMore > summary").click();
  await page.locator("#fHist > summary").click();
  await foto(page, "hoja-estatus", info.project.name, "prototipo");

  await abrirNuestro(page);
  if (telefono(info.project.name)) await page.locator("nav.segments button", { hasText: "Hoy" }).click();
  await ficha(page, titulo).click();
  await page.locator("dialog.hoja .more > summary").click();
  await page.locator("dialog.hoja .hist > summary").click();
  await foto(page, "hoja-estatus", info.project.name, "tablero");
});

test("hoja con avance", async ({ page }, info) => {
  const titulo = "Creativos de la campaña de diciembre";
  await abrirPrototipo(page);
  if (telefono(info.project.name)) await page.locator("#segments [data-col='doing']").click();
  await page.locator(".card", { hasText: titulo }).click();
  await foto(page, "hoja-avance", info.project.name, "prototipo");

  await abrirNuestro(page);
  if (telefono(info.project.name)) await page.locator("nav.segments button", { hasText: "Hoy" }).click();
  await ficha(page, titulo).click();
  await foto(page, "hoja-avance", info.project.name, "tablero");
});
