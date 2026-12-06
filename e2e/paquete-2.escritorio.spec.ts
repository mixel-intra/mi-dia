// Paquete 2 en escritorio (docs/02, sección 22): bienvenida, foto, fondo de columna, Enviados
// con «Te toca» y la ficha como panel. Contra /prueba; «hoy» es el martes 1 de diciembre de 2026.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, ficha, titulos } from "./ayudas";

const home = (page: Page) => page.locator(".daystart");
const hoja = (page: Page) => page.locator("dialog.hoja[open]");
const panel = (page: Page) => page.locator("dialog.drawer[open]");

test("bienvenida: fecha, saludo y lo que espera; el tablero queda detrás sin foco; Esc solo entra", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  await expect(home(page).locator(".dawn-date")).toHaveText("Martes 1 de diciembre");
  await expect(home(page).locator("h1")).toHaveText("Buenos días, Eyder");
  await expect(home(page).locator(".dawn-counts p")).toHaveText(["2 recibidos nuevos", "4 para hoy"]);
  // Una sola entrada, en texto: sin «Empezar mi día» y sin píldora (ajustes del 6 dic).
  await expect(home(page).getByRole("button", { name: "Ver tablero" })).toBeVisible();
  await expect(home(page).getByRole("button", { name: "Empezar mi día" })).toHaveCount(0);
  await expect(home(page).locator(".lq")).toHaveCount(0);
  await expect(home(page).locator(".dawn-swipe")).toBeHidden(); // deslizar es del teléfono
  await expect(page.locator(".app")).toHaveAttribute("inert", "");
  // Los atajos del tablero no corren detrás de la bienvenida.
  await page.keyboard.press("n");
  await expect(hoja(page)).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(home(page)).toHaveCount(0);
  await expect(page.locator(".app")).not.toHaveAttribute("inert", "");
  await page.waitForTimeout(1100);
  await expect(page.locator("dialog.ritual-dlg[open]")).toHaveCount(0); // «solo ver» no abre el ritual
  await expect(page.getByRole("button", { name: "Empezar mi día" })).toHaveCount(0); // apagada (decisión 183)
});

test("bienvenida: Enter oprime «Ver tablero», que solo entra", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  await expect(home(page).locator("h1")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(home(page)).toHaveCount(0);
  await page.waitForTimeout(1100);
  await expect(page.locator("dialog.ritual-dlg[open]")).toHaveCount(0);
});

test("bienvenida: si hoy ya entré dice «Qué bueno que regresas»; a cualquier hora el botón es «Ver tablero»", async ({ page }) => {
  await abrirTablero(page, "?home");
  await expect(home(page).locator("h1")).toHaveText("Qué bueno que regresas, Eyder");
  await page.clock.setFixedTime(new Date("2026-12-01T17:30:00-06:00"));
  await page.goto("/prueba?home&dia=nuevo");
  await expect(home(page).locator("h1")).toHaveText("Buenas tardes, Eyder");
  await expect(home(page).locator(".dawn-go")).toHaveText("Ver tablero");
  await home(page).locator(".dawn-go").click();
  await expect(home(page)).toHaveCount(0);
  await page.waitForTimeout(1100);
  await expect(page.locator("dialog.ritual-dlg[open]")).toHaveCount(0);
});

test("bienvenida: la línea de visto bueno entra y abre Enviados en «Abiertos» con «Te toca» desplegada", async ({ page }) => {
  await abrirTablero(page, "?home&visto");
  const linea = home(page).getByRole("button", { name: /espera tu visto bueno/ });
  await expect(linea).toHaveText("1 espera tu visto bueno");
  await linea.click();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).getByLabel("Abiertos")).toBeChecked();
  await expect(panel(page).locator(".sx-turn-h")).toHaveAttribute("aria-expanded", "true");
  await expect(panel(page).locator(".sx-turn .sent-row", { hasText: "Reporte de leads de la semana" })).toBeVisible();
});

test("la foto: una por día, la de la hora; «Cambiar el fondo» pasa a la siguiente y se queda al recargar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await abrirTablero(page, "?home");
  const foto = page.locator(".vista");
  await expect(foto).toHaveAttribute("data-lugar", "silla");
  await expect(foto.locator(".sc").first()).toHaveCSS("background-image", /fondos\/silla-manana\.jpg/);
  await home(page).getByRole("button", { name: "Cambiar el fondo" }).click();
  await expect(foto).toHaveAttribute("data-lugar", "nube");
  await page.reload();
  await expect(foto).toHaveAttribute("data-lugar", "nube");
  // Al día siguiente toca la que sigue a la que elegí.
  await page.clock.setFixedTime(new Date("2026-12-02T20:00:00-06:00"));
  await page.reload();
  await expect(foto).toHaveAttribute("data-lugar", "ramas");
  await expect(foto.locator(".sc").first()).toHaveCSS("background-image", /fondos\/ramas-noche\.jpg/);
});

test("fondo de columna: de fábrica 35 %; se cambia en Configuración › Mi día y se queda al recargar", async ({ page }) => {
  await abrirTablero(page);
  const app = page.locator(".app");
  expect(await app.evaluate((el) => getComputedStyle(el).getPropertyValue("--colfill").trim())).toBe("0.35");
  await page.locator(".btn-perfil").click();
  await page.locator("dialog[open]").getByText("Mi día", { exact: true }).first().click();
  const control = page.locator("#skinFill");
  await expect(control).toHaveValue("35");
  await expect(page.locator("output[for='skinFill']")).toHaveText("35%");
  await control.fill("60");
  await expect(page.locator("output[for='skinFill']")).toHaveText("60%");
  expect(await app.evaluate((el) => getComputedStyle(el).getPropertyValue("--colfill").trim())).toBe("0.6");
  await page.reload();
  await expect(page.locator(".card").first()).toBeVisible();
  await expect.poll(() => app.evaluate((el) => getComputedStyle(el).getPropertyValue("--colfill").trim())).toBe("0.6");
});

test("el tablero: sin ayuda de arrastrar en el pie y sin título de columnas ni «+» flotante en escritorio", async ({ page }) => {
  await abrirTablero(page);
  await expect(page.locator(".foot .hint")).toBeHidden();
  await expect(page.locator(".col-switch")).toBeHidden();
  await expect(page.locator("button.fab")).toBeHidden();
  await expect(page.locator(".foot .daypill")).toBeVisible();
});

test("la ficha: panel a la derecha con Entrega, Etiqueta y Para; tocar un dato lleva a su campo", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Cotizar licencias de CRM").click();
  await expect(hoja(page)).toHaveClass(/ficha/);
  // Entra desde la derecha: se mide cuando ya llegó.
  await expect
    .poll(async () => {
      const caja = (await hoja(page).boundingBox())!;
      return [Math.round(caja.x + caja.width), Math.round(caja.height)];
    })
    .toEqual([1280, 800]);
  await expect(hoja(page).locator(".fact small")).toHaveText(["Entrega", "Etiqueta", "Para"]);
  await expect(hoja(page).locator(".fact b")).toHaveText(["10 dic", "Finanzas", "Mí"]);
  await hoja(page).locator(".fact").nth(1).click();
  await expect(hoja(page).locator("#fTagIn")).toBeFocused();
});

test("la ficha: una vencida lleva la entrega en rojo; «Marcar como hecho» la pasa a Hecho y cierra", async ({ page }) => {
  await abrirTablero(page);
  const titulo = "Onboarding de cliente nuevo: accesos y pixel";
  await ficha(page, titulo).click();
  await expect(hoja(page).locator(".fact").first()).toHaveClass(/is-late/);
  await hoja(page).getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(hoja(page)).toHaveCount(0);
  expect(await titulos(page, "done")).toContain(titulo);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  expect(await titulos(page, "doing")).toContain(titulo);
  // Una nueva y una ya hecha no traen el botón.
  await ficha(page, "Conciliar pagos de noviembre").click();
  await expect(hoja(page).getByRole("button", { name: "Marcar como hecho" })).toHaveCount(0);
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await page.getByRole("button", { name: "Nuevo pendiente", exact: true }).click();
  await expect(hoja(page).locator(".facts")).toHaveCount(0);
  await expect(hoja(page).getByRole("button", { name: "Marcar como hecho" })).toHaveCount(0);
});
