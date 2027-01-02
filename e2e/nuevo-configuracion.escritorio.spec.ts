// Configuración: Perfil, Apariencia y su orden; Hoy en ceros y «gracias» (docs/02, secciones 49 y 63), contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ajustes = (page: Page) => page.locator("dialog.settings[open]");
async function configurar(page: Page, seccion?: string) {
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  if (seccion) await ajustes(page).getByRole("button", { name: seccion, exact: true }).click();
}
async function conAna(page: Page) {
  const ana = page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ });
  // La lista de chats se queda abierta al cerrar uno; tocar el icono otra vez la cerraría.
  if (!(await ana.isVisible())) await page.locator(".n-tres").click();
  await ana.click();
  await expect(page.locator(".n-panel .n-tl")).toBeVisible();
}
const axe = async (page: Page) => {
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page }).include("dialog.settings").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")} ${v.nodes[0].failureSummary}`)).toEqual([]);
};

test("elijo el color de lo que mando: la muestra cambia y el chat también", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await conAna(page);
  const mio = page.locator(".n-panel .n-g.yo").last();
  const suyo = page.locator(".n-panel .n-g:not(.yo)").last();
  const color = (l: typeof mio) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
  const antes = [await color(mio), await color(suyo)];
  await page.keyboard.press("Escape");
  await configurar(page, "Apariencia");
  const muestra = ajustes(page).locator(".n-aj-muestra .n-g.yo").first();
  const gris = await color(muestra);
  // La muestra empieza igual que el chat de verdad.
  expect(gris).toBe(antes[0]);
  await ajustes(page).getByRole("radio", { name: "Azul" }).click();
  await expect.poll(() => color(muestra)).not.toBe(gris);
  await ajustes(page).getByLabel("Intensidad").fill("100");
  await ajustes(page).getByLabel("Intensidad").blur();
  await axe(page);
  await page.waitForTimeout(300);
  const elegido = await color(muestra);
  await page.keyboard.press("Escape");
  await conAna(page);
  expect(await color(mio)).toBe(elegido);
  expect(await color(suyo)).toBe(antes[1]);
});

test("cada cosa en su lugar: mi foto es el perfil, lo demás va en grupos y el menú solo trae lo de diario", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero&grupos&robots&juntas");
  await page.locator(".n-yo").click();
  await expect(page.getByRole("menuitem")).toHaveText(["Poner mi estado", "No molestar", "Configuración"]);
  await expect(page.locator(".n-pop").getByRole("switch")).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Poner mi estado" }).click();
  const d = ajustes(page);
  await expect(d.getByLabel("Estado", { exact: true })).toBeVisible();
  await expect(d.getByRole("group", { name: "Pendientes" }).getByRole("button")).toHaveText(["Etiquetas", "Se repiten", "Archivo"]);
  await expect(d.getByRole("group", { name: "Conexiones" }).getByRole("button")).toHaveText(["Calendario", "Robots"]);
  await d.getByRole("button", { name: "Apariencia" }).click();
  await d.getByRole("radio", { name: "Claro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-nuevo", "claro");
  await d.getByRole("button", { name: "Planeta" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-foto", "planeta");
  await axe(page);
  await d.getByRole("button", { name: /^Perfil de/ }).click();
  await expect(d.getByRole("heading", { name: "Perfil" })).toBeVisible();
});

test("no molestar desde Notificaciones: empieza en una hora, se alarga y se quita", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero&grupos");
  await configurar(page, "Notificaciones");
  const d = ajustes(page);
  const sw = d.getByRole("switch", { name: "No molestar" });
  await expect(d.getByRole("radio", { name: "1 hora" })).toHaveCount(0);
  await sw.click();
  await expect(d.getByRole("radio", { name: "1 hora" })).toBeChecked();
  await d.getByRole("radio", { name: "Hasta mañana" }).click();
  await expect(d.locator(".n-anima", { hasText: "No molestar" })).toContainText("Hasta mañana");
  await axe(page);
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
});

test("el estado: al escribirlo pregunta cuánto lo dejo, y empieza en Hoy", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await configurar(page);
  const d = ajustes(page);
  await expect(d.getByRole("radio", { name: "3 días" })).toHaveCount(0);
  await d.getByLabel("Estado", { exact: true }).fill("Cerrando la propuesta");
  await expect(d.locator(".n-globo")).toHaveText("Cerrando la propuesta");
  await expect(d.getByRole("radio", { name: "Hoy" })).toBeChecked();
  await d.getByRole("radio", { name: "Una semana" }).click();
  await expect(d.getByRole("radio", { name: "Una semana" })).toBeChecked();
  await axe(page);
  await page.keyboard.press("Escape");
  await configurar(page);
  await expect(d.getByLabel("Estado", { exact: true })).toHaveValue("Cerrando la propuesta");
  await expect(d.getByRole("radio", { name: "Una semana" })).toBeChecked();
});

test("termino lo último de Hoy y se duerme en la columna vacía", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  const hoy = page.locator("#col-doing");
  await expect(hoy.locator(".card").first()).toBeVisible();
  for (let n = await hoy.locator(".card").count(); n > 0; n--) {
    await expect(hoy.locator(".n-ceros")).toHaveCount(0);
    await hoy.locator(".card .check").first().click();
    await expect(hoy.locator(".card")).toHaveCount(n - 1);
  }
  await expect(hoy.locator(".n-ceros")).toHaveText("Hoy ya quedó");
});

test("un gracias suelta brillitos una vez y se quitan solos; otro mensaje no", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await conAna(page);
  const campo = page.locator(".n-panel .n-pie textarea");
  await campo.fill("Va, quedamos así");
  await campo.press("Enter");
  await page.waitForTimeout(300);
  await expect(page.locator(".n-brillos")).toHaveCount(0);
  await campo.fill("Muchas gracias, me salvaste");
  await campo.press("Enter");
  await expect(page.locator(".n-brillos")).toHaveCount(1);
  await expect(page.locator(".n-brillos")).toHaveCount(0, { timeout: 4000 });
});

test("con movimiento reducido no hay brillitos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/prueba?nuevo&tablero");
  await conAna(page);
  const campo = page.locator(".n-panel .n-pie textarea");
  await campo.fill("Gracias");
  await campo.press("Enter");
  await page.waitForTimeout(400);
  await expect(page.locator(".n-brillos")).toHaveCount(0);
});

test("escribo el estado y cierro con Esc: se guarda", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await configurar(page);
  await ajustes(page).getByLabel("Estado", { exact: true }).fill("En juntas");
  await page.keyboard.press("Escape");
  await expect(ajustes(page)).toHaveCount(0);
  await configurar(page);
  await expect(ajustes(page).getByLabel("Estado", { exact: true })).toHaveValue("En juntas");
});

test("el buscador del Archivo es de un renglón y encuentra", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero");
  await page.getByRole("button", { name: "Archivar lo hecho" }).click();
  await configurar(page, "Archivo");
  const campo = ajustes(page).getByLabel("Buscar en el archivo");
  expect((await ajustes(page).locator(".arch-search").boundingBox())!.height).toBeLessThan(50);
  const filas = ajustes(page).locator(".arch-list li");
  const todas = await filas.count();
  expect(todas).toBeGreaterThan(1);
  await campo.fill((await filas.first().locator("b").innerText()).slice(0, 14));
  await expect.poll(() => filas.count()).toBeLessThan(todas);
  await axe(page);
});
