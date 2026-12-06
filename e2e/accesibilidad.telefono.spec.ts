// Fase 8: accesibilidad automática (axe-core, WCAG 2.1 A y AA) en el teléfono (390 px).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  // «Empezar mi día» está apagada (decisión 183): estas pruebas la prenden con ?empezar.
  await page.goto(`/prueba${consulta}${consulta ? "&" : "?"}empezar`);
  await expect(page.locator(".card").first()).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
}

async function revisar(page: Page, donde: string, dentro?: string) {
  await page.waitForTimeout(2600);
  let axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal");
  if (dentro) axe = axe.include(dentro);
  const { violations } = await axe.analyze();
  const resumen = violations.map((v) => ({ regla: v.id, nodos: v.nodes.slice(0, 6).map((n) => n.target.join(" ")) }));
  expect(resumen, `${donde}:\n${JSON.stringify(resumen, null, 2)}`).toEqual([]);
}

for (const tema of ["light", "dark"] as const) {
  test(`bienvenida, empezar el día, tablero, menús, hoja y Enviados (${tema})`, async ({ page }) => {
    // Son ocho revisiones seguidas con su espera: en GitHub no caben en los 30 s de siempre.
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, "09:00", "?home&dia=nuevo");
    await revisar(page, "bienvenida", ".daystart");
    await page.locator(".daystart .dawn-go").click();
    await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
    await page.locator(".menu-perfil").getByRole("button", { name: "Empezar mi día" }).click();
    await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
    await revisar(page, "empezar el día", "dialog.ritual-dlg[open]");
    await page.getByRole("button", { name: "Ahora no" }).click();
    await revisar(page, "tablero");
    await page.locator(".col-switch").click();
    await revisar(page, "lista de columnas", ".colsw");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
    await revisar(page, "menú del perfil", ".menu-perfil");
    await page.keyboard.press("Escape");
    await page.locator(".card", { hasText: "Revisar la propuesta" }).click();
    await revisar(page, "hoja", "dialog.hoja[open]");
    await page.locator("dialog.hoja[open]").getByRole("button", { name: "Listo" }).click();
    await page.locator(".col-switch").click();
    await page.locator(".col-menu button", { hasText: "Enviados" }).click();
    await revisar(page, "Enviados", "dialog.drawer[open]");
    await page.locator("dialog.drawer[open] .sx-turn-h").click();
    await revisar(page, "Enviados con «Te toca» abierto", "dialog.drawer[open]");
  });
}
