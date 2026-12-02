// Fase 8: accesibilidad automática (axe-core, WCAG 2.1 A y AA) en el teléfono (390 px).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  await page.goto(`/prueba${consulta}`);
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
  test(`tablero, hoja, Enviados y empezar el día (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, "09:00", "?dia=nuevo");
    await revisar(page, "empezar el día", "dialog.ritual-dlg[open]");
    await page.getByRole("button", { name: "Ahora no" }).click();
    await revisar(page, "tablero");
    await page.locator(".card", { hasText: "Revisar la propuesta" }).click();
    await revisar(page, "hoja", "dialog.hoja[open]");
    await page.locator("dialog.hoja[open]").getByRole("button", { name: "Listo" }).click();
    await page.locator("#stSent").click();
    await revisar(page, "Enviados", "dialog.drawer[open]");
  });
}
