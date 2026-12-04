// Paquete 1, bloque 2 (4 dic 2026) en escritorio: Repetir.
// Casos de REQUERIMIENTOS-paquete-1.md, punto 6 (docs/02, sección 18). En /prueba «hoy» es el
// martes 1 de diciembre de 2026. Crear la ficha el día que toca se prueba en repetir.test.ts
// (cuándo toca) y en supabase/pruebas/repetir.test.ts (la base).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const hoja = (page: Page) => page.locator("dialog.hoja[open]");
const repetir = (page: Page) => hoja(page).locator("#fRec");
const frase = (page: Page) => hoja(page).locator("#fRecSum");
const personalizado = (page: Page) => hoja(page).locator("#fRecCustom");
const dia = (page: Page, nombre: string) => hoja(page).locator("#fRecDays").getByRole("button", { name: nombre, exact: true });
const opciones = (page: Page) => repetir(page).locator("option").allTextContents();

async function abrirDetalles(page: Page, titulo: string) {
  await ficha(page, titulo).click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await expect(repetir(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

test("Repetir va dentro de «Más detalles», después de Entrega deseada y Mi etiqueta y antes de Enviar a; por defecto «No se repite»", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  const orden = await hoja(page)
    .locator(".more-body")
    .evaluate((cuerpo) => [...cuerpo.querySelectorAll("#fNotes, #fDue, #fTagIn, #fRec, #fTo")].map((el) => el.id));
  expect(orden).toEqual(["fNotes", "fDue", "fTagIn", "fRec", "fTo"]);
  await expect(hoja(page).locator("label[for='fRec']")).toHaveText("Repetir");
  await expect(repetir(page)).toHaveValue("");
  await expect(frase(page)).toBeHidden();
  await expect(personalizado(page)).toHaveCount(0);
});

test("las opciones son «No se repite», Diario, Semanal y Mensual; los controles arrancan en el día de la Entrega deseada", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  expect(await opciones(page)).toEqual(["No se repite", "Diario", "Semanal", "Mensual"]);
  // Sin Entrega deseada: hoy, martes 1 de diciembre.
  await repetir(page).selectOption("week");
  await expect(dia(page, "martes")).toHaveAttribute("aria-pressed", "true");
  await repetir(page).selectOption("");
  await hoja(page).getByLabel("Entrega deseada").fill("2026-12-05");
  await repetir(page).selectOption("month");
  await expect(hoja(page).locator("#fRecDom")).toHaveValue("5");
  await expect(hoja(page).locator("#fRecNth option:checked")).toHaveText("primer");
  await expect(hoja(page).locator("#fRecDow option:checked")).toHaveText("sábado");
});

test("con regla, una frase la dice completa y cuándo toca la próxima", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  await repetir(page).selectOption("day");
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada día. Próxima: mañana.");
  await repetir(page).selectOption("week");
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada martes. Próxima: 8 dic.");
  await repetir(page).selectOption("");
  await expect(frase(page)).toBeHidden();
});

test("Semanal: cada 2 semanas, L y S", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  await hoja(page).getByLabel("Entrega deseada").fill("2026-12-05");
  await repetir(page).selectOption("week");
  await expect(personalizado(page)).toBeVisible();
  // Por defecto: cada 1 semana, el día de la fecha ancla.
  await expect(hoja(page).locator("#fRecN")).toHaveValue("1");
  await expect(hoja(page).locator("#fRecU")).toHaveText("semana");
  await expect(dia(page, "sábado")).toHaveAttribute("aria-pressed", "true");
  await expect(hoja(page).locator("#fRecDays button")).toHaveText(["L", "M", "M", "J", "V", "S", "D"]);
  // Siempre queda al menos un día marcado.
  await dia(page, "sábado").click();
  await expect(dia(page, "sábado")).toHaveAttribute("aria-pressed", "true");

  await hoja(page).locator("#fRecN").fill("2");
  await expect(hoja(page).locator("#fRecU")).toHaveText("semanas");
  await dia(page, "lunes").click();
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada 2 semanas, lunes y sábado. Próxima: 5 dic.");
});

test("Mensual: el día que yo elija, y si cae en fin de semana pasa al lunes", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  await repetir(page).selectOption("month");
  await expect(hoja(page).locator("#fRecDays")).toHaveCount(0);
  await expect(hoja(page).getByRole("radio", { name: "El día" })).toBeChecked();
  await hoja(page).locator("#fRecDom").selectOption("1");
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada mes, el día 1. Próxima: 1 ene.");
  await hoja(page).getByLabel("Si cae en sábado o domingo, pasarlo al lunes").check();
  await expect(frase(page)).toContainText("cada mes, el día 1 (o el lunes, si cae en fin de semana).");

  // Elegir en los selectores de «El tercer viernes» marca esa opción.
  await hoja(page).locator("#fRecNth").selectOption("3");
  await hoja(page).locator("#fRecDow").selectOption("5");
  await expect(hoja(page).getByRole("radio", { name: "El", exact: true })).toBeChecked();
  await expect(hoja(page).locator("#fRecLunes")).toHaveCount(0);
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada mes, el tercer viernes. Próxima: 18 dic.");
});

test("Mensual y Diario: «el último día hábil» y «solo de lunes a viernes»", async ({ page }) => {
  await abrirDetalles(page, "Agendar sesión de fotos");
  await hoja(page).getByLabel("Entrega deseada").fill("2026-12-05");
  await repetir(page).selectOption("month");
  await hoja(page).locator("#fRecN").fill("2");
  await hoja(page).getByRole("radio", { name: "El último día hábil" }).click();
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada 2 meses, el último día hábil. Próxima: 31 dic.");

  await repetir(page).selectOption("day");
  await hoja(page).locator("#fRecN").fill("3");
  await expect(hoja(page).locator("#fRecMonth")).toHaveCount(0);
  await expect(frase(page)).toContainText("Se crea sola en Hoy: cada 3 días.");
  await hoja(page).getByLabel("Solo de lunes a viernes").check();
  await expect(frase(page)).toContainText("Se crea sola en Hoy: cada 3 días hábiles.");
});

test("guardar, cerrar y reabrir: Repetir muestra lo mismo; la tarjeta lleva el icono de repetir; «No se repite» lo quita", async ({ page }) => {
  const titulo = "Agendar sesión de fotos";
  await expect(ficha(page, titulo).locator(".rec-chip")).toHaveCount(0);
  await abrirDetalles(page, titulo);
  await hoja(page).getByLabel("Entrega deseada").fill("2026-12-05");
  await repetir(page).selectOption("week");
  await hoja(page).locator("#fRecN").fill("2");
  await dia(page, "lunes").click();
  await hoja(page).getByRole("button", { name: "Listo" }).click();
  await expect(hoja(page)).toHaveCount(0);
  await expect(ficha(page, titulo).getByRole("img", { name: "Se repite" })).toBeVisible();

  await abrirDetalles(page, titulo);
  await expect(repetir(page)).toHaveValue("week");
  await expect(hoja(page).locator("#fRecN")).toHaveValue("2");
  await expect(dia(page, "lunes")).toHaveAttribute("aria-pressed", "true");
  await expect(dia(page, "sábado")).toHaveAttribute("aria-pressed", "true");
  await expect(dia(page, "martes")).toHaveAttribute("aria-pressed", "false");
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: cada 2 semanas, lunes y sábado. Próxima: 5 dic.");

  // El día del mes elegido también se conserva.
  await repetir(page).selectOption("month");
  await hoja(page).locator("#fRecDom").selectOption("12");
  await hoja(page).getByRole("button", { name: "Listo" }).click();
  await abrirDetalles(page, titulo);
  await expect(repetir(page)).toHaveValue("month");
  await expect(hoja(page).locator("#fRecDom")).toHaveValue("12");

  await repetir(page).selectOption("");
  await hoja(page).getByRole("button", { name: "Listo" }).click();
  await expect(ficha(page, titulo).locator(".rec-chip")).toHaveCount(0);
  await abrirDetalles(page, titulo);
  await expect(repetir(page)).toHaveValue("");
});

test("una ficha nueva también puede repetirse; la que ya está en Hecho no lleva el icono", async ({ page }) => {
  await page.keyboard.press("n");
  await hoja(page).getByLabel("Título").fill("Revisar el banco");
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await repetir(page).selectOption("day");
  await hoja(page).getByLabel("Solo de lunes a viernes").check();
  await expect(frase(page)).toHaveText("Se crea sola en Hoy: de lunes a viernes. Próxima: mañana.");
  await hoja(page).getByRole("button", { name: "Agregar" }).click();
  const nueva = ficha(page, "Revisar el banco");
  await expect(nueva.getByRole("img", { name: "Se repite" })).toBeVisible();

  await nueva.getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(ficha(page, "Revisar el banco").locator(".rec-chip")).toHaveCount(0);
});

test("con «reducir movimiento», los controles aparecen sin animación", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirDetalles(page, "Agendar sesión de fotos");
  await repetir(page).selectOption("week");
  await expect(personalizado(page)).toBeVisible();
  expect(await personalizado(page).evaluate((el) => el.getAnimations().length)).toBe(0);
});
