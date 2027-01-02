import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero } from "./ayudas";

// Robots en los grupos (docs/02, sección 61).

const pagina = (page: Page) => page.locator(".n-pg:not([inert])");
const reparos = async (page: Page, de: string) => (await new AxeBuilder({ page }).include(de).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].target}`);
async function alGrupo(page: Page, grupo: string) {
  if (!(await page.getByRole("region", { name: "Chats" }).isVisible())) await page.locator(".n-tres").click();
  await page.getByRole("region", { name: "Chats" }).locator(".n-fila", { hasText: grupo }).locator(".n-cv").click();
}

test("creo un robot, lo armo y lo meto a un grupo", async ({ page }) => {
  await abrirTablero(page, "?nuevo&grupos&robots");
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  const ajustes = page.locator("dialog.settings");
  await ajustes.getByRole("button", { name: "Robots", exact: true }).click();
  await expect(ajustes.getByRole("listitem")).toHaveText([/Leads.*En Campaña\senero/, /Pauta del día.*En ningún grupo/]);
  expect(await reparos(page, "dialog.settings")).toEqual([]);
  await ajustes.getByRole("button", { name: "Nuevo robot" }).click();
  await expect(ajustes.getByLabel("Nombre")).toBeFocused();
  await page.keyboard.type("Reservas");
  await page.keyboard.press("Enter");
  await ajustes.getByRole("radio", { name: "Pulpo" }).click();
  await expect(ajustes.getByRole("radio", { name: "Pulpo" })).toBeChecked();
  await expect(ajustes.getByLabel("Enlace para conectarlo")).toHaveValue(/\/api\/robot\/[0-9a-f]{64}$/);
  expect(await reparos(page, "dialog.settings")).toEqual([]);
  await page.keyboard.press("Escape");

  await alGrupo(page, "Hotel Casona");
  await pagina(page).locator(".n-quien button").click();
  await pagina(page).getByRole("button", { name: "Agregar persona o robot" }).click();
  await page.getByRole("checkbox", { name: "Reservas" }).click();
  await expect(pagina(page)).toContainText("Solo escribe, no lee el grupo");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(pagina(page).locator(".n-monos > .robot")).toHaveCount(1);
  // Lo saco desde ahí mismo.
  await pagina(page).locator(".n-integra").getByRole("button", { name: /Reservas/ }).click();
  await page.getByRole("menuitem", { name: "Quitar del grupo" }).click();
  await expect(pagina(page).locator(".n-monos > .robot")).toHaveCount(0);
});

test("lo que escribe dice que es robot, y no sale entre las personas", async ({ page }) => {
  await abrirTablero(page, "?nuevo&grupos&robots");
  await alGrupo(page, "Campaña enero");
  await expect(pagina(page).locator(".n-escribe", { hasText: "Leads" })).toContainText("Robot");
  await pagina(page).getByLabel("Escríbele al grupo").fill("@");
  await expect(page.getByRole("option", { name: /Ana/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Leads/ })).toHaveCount(0);
  expect(await reparos(page, ".n-panel")).toEqual([]);
});

test("quién leyó en el grupo: los robots no cuentan", async ({ page }) => {
  await abrirTablero(page, "?nuevo&grupos&robots");
  await alGrupo(page, "Hotel Casona");
  await expect(pagina(page).getByText("Visto por todos")).toBeVisible();
  await pagina(page).getByLabel("Escríbele al grupo").fill("Van los precios");
  await page.keyboard.press("Enter");
  const leyo = pagina(page).getByRole("button", { name: "Visto por Ana y Diego" });
  await expect(leyo).toBeVisible({ timeout: 15_000 });
  await leyo.click();
  await expect(page.getByRole("menu", { name: "Quién lo leyó" }).getByRole("menuitem")).toHaveText([/Ana Ríos$/, /Diego Lara$/, /Luis Peña\s*Aún no lo lee/]);
  expect(await reparos(page, ".n-lectores")).toEqual([]);
  await page.keyboard.press("Escape");
  await alGrupo(page, "Campaña enero");
  await pagina(page).getByRole("button", { name: "Visto por Sofía" }).click();
  await expect(page.getByRole("menu", { name: "Quién lo leyó" }).getByRole("menuitem")).toHaveText([/Sofía Méndez$/, /Ana Ríos\s*Aún no lo lee/]);
});

test("sin robots no se ofrecen", async ({ page }) => {
  await abrirTablero(page, "?nuevo&grupos");
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  await expect(page.locator("dialog.settings").getByRole("button", { name: "Robots", exact: true })).toHaveCount(0);
});
