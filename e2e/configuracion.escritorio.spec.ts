// Configuración: etiquetas, archivo y lo que se repite (docs/02, sección 21).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, columna, ficha } from "./ayudas";

const config = (page: Page) => page.locator("dialog.settings[open]");

async function abrirConfig(page: Page, seccion: string) {
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  await config(page).locator(".set-nav button", { hasText: seccion }).click();
}

test.beforeEach(async ({ page }) => {
  await abrirTablero(page, "?nuevo");
});

test("etiquetas: renombrar con icono se ve en la tarjeta, y no acepta un nombre repetido", async ({ page }) => {
  await abrirConfig(page, "Etiquetas");
  const nombre = (n: number) => config(page).locator(".pf-lab").nth(n).getByLabel("Nombre de la etiqueta");
  await nombre(0).fill("Comercial");
  await nombre(0).press("Enter");
  await config(page).getByRole("button", { name: "Color e icono de Comercial" }).click();
  await config(page).getByRole("radio", { name: "Icono estrella" }).click();
  await nombre(1).fill("comercial");
  await nombre(1).press("Enter");
  await expect(nombre(1)).toHaveValue("Marketing");
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Armar caso de éxito").locator(".n-eti")).toHaveText("Comercial");
  await expect(ficha(page, "Armar caso de éxito").locator(".n-eti svg")).toBeVisible();
});

test("etiquetas: crear, eliminar y Deshacer; sin deshacer, la ficha se queda sin etiqueta", async ({ page }) => {
  await abrirConfig(page, "Etiquetas");
  const filas = config(page).locator(".pf-lab");
  await expect(filas).toHaveCount(5);
  await config(page).getByRole("button", { name: "Nueva etiqueta" }).click();
  await expect(filas.last().getByLabel("Nombre de la etiqueta")).toBeFocused();
  const quitar = config(page).getByRole("button", { name: "Eliminar la etiqueta Ventas" });
  await quitar.click();
  await expect(filas).toHaveCount(5);
  await config(page).locator(".toast.show").getByRole("button", { name: "Deshacer" }).click();
  await expect(filas).toHaveCount(6);
  await quitar.click();
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Armar caso de éxito").locator(".n-eti")).toHaveCount(0);
});

test("archivo: con 3 días se guarda lo de hace 4, y de ahí se regresa al tablero", async ({ page }) => {
  await abrirConfig(page, "Archivo");
  const dias = config(page).getByRole("radiogroup", { name: "Archivar lo hecho después de" });
  await expect(dias.getByRole("radio", { name: "7 días" })).toHaveAttribute("aria-checked", "true");
  await dias.getByRole("radio", { name: "3 días" }).click();
  await expect(config(page).locator(".arch-list li b")).toHaveText(["Conectar API de conversiones"]);
  await expect(columna(page, "done")).not.toContainText("Conectar API");
  await config(page).getByRole("button", { name: "Regresar al tablero: Conectar API de conversiones" }).click();
  await expect(config(page).locator(".arch-list li")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(columna(page, "done")).toContainText("Conectar API");
});

test("lo que se repite sale en su lista y se puede dejar de repetir, con Deshacer", async ({ page }) => {
  await ficha(page, "Agendar sesión de fotos").click();
  const panel = page.locator(".n-panel");
  await panel.getByRole("button", { name: /^Más detalles/ }).click();
  await panel.locator(".n-dato", { hasText: "Repetir" }).getByRole("button").click();
  await page.getByRole("menuitemradio", { name: "Cada semana" }).click();
  await page.keyboard.press("Escape");
  await abrirConfig(page, "Se repiten");
  await config(page).getByRole("button", { name: "Ver las tareas que se repiten (1)" }).click();
  const lista = page.locator("dialog.find.gap[open]");
  await lista.getByRole("button", { name: "Dejar de repetir Agendar sesión de fotos del equipo" }).click();
  await expect(lista.locator(".toast.show")).toContainText("ya no se repite");
  await lista.locator(".toast.show").getByRole("button", { name: "Deshacer" }).click();
  await expect(lista.locator(".find-row .find-t")).toHaveText(["Agendar sesión de fotos del equipo"]);
});

test("cada sección es accesible", async ({ page }) => {
  await abrirConfig(page, "Etiquetas");
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const secciones = config(page).locator(".set-nav button");
  for (const nombre of await secciones.allInnerTexts()) {
    await secciones.filter({ hasText: nombre }).click();
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).include("dialog.settings[open]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`), nombre).toEqual([]);
  }
});
