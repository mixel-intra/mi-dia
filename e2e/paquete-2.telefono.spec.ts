// Paquete 2 en teléfono (390 px, pantalla táctil): la bienvenida que se desliza hacia arriba,
// el título que es la columna, el «+» flotante, el menú «···» y la ficha con sus tres datos.
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

/** Un dedo de verdad (CDP): toca en (x, y0), sube hasta y1 en pasos y suelta. */
async function deslizar(page: Page, x: number, y0: number, y1: number, pasos = 8) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= pasos; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: Math.round(y0 + ((y1 - y0) * i) / pasos) }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function irA(page: Page, nombre: string) {
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: nombre }).click();
  await expect(page.locator(".col-switch span").first()).toHaveText(nombre);
  await page.waitForTimeout(600);
}

const bienvenida = (page: Page) => page.locator(".daystart");

test("2 · la bienvenida en teléfono: saludo, lo que espera y «Desliza hacia arriba»; sin «Solo ver el tablero»", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  await expect(bienvenida(page).locator(".dawn-date")).toHaveText("Martes 1 de diciembre");
  await expect(bienvenida(page).locator("h1")).toHaveText("Buenos días, Eyder");
  await expect(bienvenida(page).locator(".dawn-counts")).toContainText("recibidos nuevos");
  await expect(bienvenida(page).locator(".dawn-counts")).toContainText("para hoy");
  await expect(bienvenida(page).locator(".dawn-go")).toHaveText("Ver tablero");
  await expect(bienvenida(page).getByRole("button", { name: "Empezar mi día" })).toHaveCount(0);
  await expect(bienvenida(page).locator(".dawn-swipe")).toBeVisible();
  await expect(bienvenida(page).locator(".dawn-swipe")).toContainText("Desliza hacia arriba");
  await expect(bienvenida(page).getByRole("button", { name: "Cambiar el fondo" })).toBeVisible();
  // Mientras está la bienvenida, el tablero no se puede tocar.
  await expect(page.locator(".app")).toHaveAttribute("inert", "");
});

test("2 · tocar la flecha entra al tablero, sin abrir «Empezar mi día»", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  await bienvenida(page).locator(".dawn-swipe").click();
  await expect(bienvenida(page)).toHaveCount(0);
  await expect(page.locator(".col-switch")).toBeVisible();
  await page.waitForTimeout(1100);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("2 · deslizar con el dedo hacia arriba entra; un deslizón corto y lento no", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  await expect(bienvenida(page).locator("h1")).toBeVisible();
  await page.waitForTimeout(1200);
  // 30 px, despacio: no alcanza y el saludo regresa.
  await deslizar(page, 195, 600, 570, 20);
  await page.waitForTimeout(500);
  await expect(bienvenida(page)).toBeVisible();
  // 200 px: entra.
  await deslizar(page, 195, 640, 440);
  await expect(bienvenida(page)).toHaveCount(0);
  await expect(page.locator(".app")).not.toHaveAttribute("inert", "");
  await expect(ficha(page, "Revisar la propuesta del hotel")).toBeVisible();
});

test("2 · «Cambiar el fondo» pasa a la siguiente foto y se queda al recargar", async ({ page }) => {
  await abrirTablero(page, "?home&dia=nuevo");
  const vista = page.locator(".vista");
  await expect(vista).toHaveAttribute("data-lugar", "silla");
  await bienvenida(page).getByRole("button", { name: "Cambiar el fondo" }).click();
  await expect(vista).toHaveAttribute("data-lugar", "nube");
  await page.reload();
  await expect(page.locator(".vista")).toHaveAttribute("data-lugar", "nube");
});

test("5 · en pantalla quedan el título, la campana, el menú, las fichas y un «+»", async ({ page }) => {
  await abrirTablero(page);
  await expect(page.locator(".eyebrow")).toContainText("Mi día · mar 1 de dic");
  await expect(page.locator(".col-switch")).toBeVisible();
  await expect(page.locator(".btn-campana")).toBeVisible();
  await expect(page.locator(".btn-perfil")).toBeVisible();
  await expect(page.locator("button.fab")).toBeVisible();
  await expect(page.locator(".btn-enviados")).toBeVisible();
  for (const fuera of ["nav.segments", ".dock", ".foot .hint", ".foot .daypill", ".foot .day-btn", ".top-actions > .btn-filtros", ".top-actions > .btn-primary", "#col-inbox .col-head", "#col-doing .col-head"]) {
    await expect(page.locator(fuera), fuera).toBeHidden();
  }
});

test("5 · el título es la columna: la lista la cambia, los puntitos la siguen y Esc cierra la lista", async ({ page }) => {
  await abrirTablero(page);
  const titulo = page.locator(".col-switch");
  const puntos = page.locator(".col-dots i");
  await expect(titulo).toHaveText("Recibidos2");
  await expect(puntos).toHaveCount(5);
  await expect(puntos.nth(0)).toHaveClass(/on/);

  await titulo.click();
  await expect(titulo).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".col-menu button[aria-current='true']")).toHaveText("Recibidos2");
  await page.keyboard.press("Escape");
  await expect(page.locator(".col-menu")).toHaveCount(0);
  await expect(titulo).toBeFocused();

  await irA(page, "En revisión");
  await expect(titulo).toHaveText("En revisión2");
  await expect(puntos.nth(3)).toHaveClass(/on/);
  await expect(puntos.nth(0)).not.toHaveClass(/on/);
  await expect(columna(page, "review")).toBeInViewport();

  // Al deslizar el tablero con el dedo, el título cambia solo.
  await page.locator("#board").evaluate((el) => el.scrollTo({ left: 0 }));
  await expect(titulo).toHaveText("Recibidos2");
});

test("5 · «Archivar lo hecho» va junto al título, y solo con Hecho a la vista (decisión 180)", async ({ page }) => {
  await abrirTablero(page);
  const archivar = page.locator(".colsw").getByRole("button", { name: "Archivar lo hecho" });
  await expect(archivar).toHaveCount(0); // viendo Recibidos
  await irA(page, "Hecho");
  await expect(archivar).toBeVisible();
  await expect(page.locator("#col-done .col-head")).toBeHidden();
  // En el mismo renglón que el título, a su derecha.
  const t = (await page.locator(".col-switch").boundingBox())!;
  const a = (await archivar.boundingBox())!;
  expect(a.x).toBeGreaterThanOrEqual(t.x + t.width);
  expect(a.y + a.height / 2).toBeGreaterThan(t.y);
  expect(a.y + a.height / 2).toBeLessThan(t.y + t.height);
  await archivar.click();
  await expect(aviso(page)).toBeVisible();
});

test("5 · Enviados se abre desde la lista del título, con su cuenta", async ({ page }) => {
  await abrirTablero(page);
  await page.locator(".col-switch").click();
  const enviados = page.locator(".col-menu button", { hasText: "Enviados" });
  await expect(enviados.locator(".n")).toHaveText("1/6");
  await enviados.click();
  const panel = page.locator("dialog.drawer[open]");
  await expect(panel.locator(".sent-sum")).toContainText("1 de 6 resueltos");
  // «Te toca» llega plegada; al tocarla se despliega.
  const teToca = panel.locator(".sx-turn-h");
  await expect(teToca).toHaveAttribute("aria-expanded", "false");
  await expect(panel.locator(".sx-turn .sx-row")).toHaveCount(0);
  await teToca.click();
  await expect(panel.locator(".sx-turn .sx-row")).not.toHaveCount(0);
  await expect(panel.locator(".sx-grp .sx-person").first()).toBeVisible();
});

test("5 · el «+» flotante crea en la columna que está a la vista", async ({ page }) => {
  await abrirTablero(page);
  await irA(page, "Por hacer");
  await page.locator("button.fab").click();
  const hoja = page.locator("dialog.hoja[open]");
  await expect(hoja).toBeVisible();
  await hoja.locator(".f-title").fill("Llamar al contador");
  await hoja.locator(".f-title").press("Enter");
  await expect(hoja).toHaveCount(0);
  expect(await titulos(page, "todo")).toContain("Llamar al contador");
});

test("5 · el menú «···» gana el resumen, el botón del día y «Filtrar»", async ({ page }) => {
  await abrirTablero(page, "?dia=nuevo&empezar");
  await page.locator(".btn-perfil").click();
  const menu = page.locator(".menu-perfil");
  await expect(menu.locator(".como-vas")).toHaveText("Cómo vas1 hecho hoyRacha de 3 días");
  await menu.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.locator("dialog.hoja-filtros[open]")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.locator(".btn-perfil").click();
  await menu.getByRole("button", { name: "Empezar mi día" }).click();
  await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
});

test("7 · la ficha sigue saliendo desde abajo, con sus tres datos; tocar uno lleva a su campo", async ({ page }) => {
  await abrirTablero(page);
  await irA(page, "Hoy");
  await ficha(page, "Flujo de WhatsApp").click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja.locator(".grabber")).toBeVisible();
  await expect(hoja.locator(".fact small")).toHaveText(["Entrega", "Etiqueta", "Para"]);
  await expect(hoja.locator(".fact b").nth(0)).toHaveText("Hoy");
  await expect(hoja.locator(".fact b").nth(2)).toHaveText("Mí");
  await page.waitForTimeout(400);
  const caja = (await hoja.boundingBox())!;
  expect(caja.width).toBe(390);
  expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(843);
  const datos = (await hoja.locator(".facts").boundingBox())!;
  expect(datos.x).toBeGreaterThanOrEqual(0);
  expect(datos.x + datos.width).toBeLessThanOrEqual(390);

  await hoja.locator(".fact", { hasText: "Entrega" }).click();
  await expect(hoja.locator("details.more")).toHaveAttribute("open", "");
  await expect(hoja.locator("#fDue")).toBeVisible();
});

test("7 · una recibida dice «De» y de quién", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta del hotel").click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja.locator(".fact small").nth(2)).toHaveText("De");
  await expect(hoja.locator(".fact b").nth(2)).toHaveText("Ana");
  await expect(hoja.locator(".from-note")).toHaveCount(0);
});

test("7 · «Marcar como hecho» cierra la ficha y la pasa a Hecho; «Deshacer» la regresa", async ({ page }) => {
  await abrirTablero(page);
  await irA(page, "Hoy");
  const titulo = "Flujo de WhatsApp para recuperar leads fríos";
  await ficha(page, titulo).click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  const boton = hoja.locator(".big-btn");
  await expect(boton).toHaveText("Marcar como hecho");
  await expect(boton).toBeInViewport();
  await boton.click();
  await expect(hoja).toHaveCount(0);
  expect(await titulos(page, "done")).toContain(titulo);
  expect(await titulos(page, "doing")).not.toContain(titulo);
  await expect(aviso(page)).toContainText("Marcado como hecho");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  expect(await titulos(page, "doing")).toContain(titulo);
});

test("7 · una ficha nueva o ya hecha no trae «Marcar como hecho»", async ({ page }) => {
  await abrirTablero(page);
  await page.locator("button.fab").click();
  const hoja = page.locator("dialog.hoja[open]");
  await expect(hoja.locator(".big-btn")).toHaveCount(0);
  await expect(hoja.locator(".facts")).toHaveCount(0);
  await hoja.getByRole("button", { name: "Más detalles" }).click();
  await hoja.getByRole("button", { name: "Cancelar" }).click();
  await irA(page, "Hecho");
  await ficha(page, "Actualizar deck de ventas").click();
  await expect(page.locator("dialog.hoja.ficha[open] .facts")).toBeVisible();
  await expect(page.locator("dialog.hoja.ficha[open] .big-btn")).toHaveCount(0);
});
