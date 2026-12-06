// Fase 8: revisión automática de accesibilidad (axe-core, WCAG 2.1 A y AA) en cada pantalla y
// diálogo del tablero, en claro y oscuro, contra /prueba (datos de Eyder).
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
  await page.waitForTimeout(2600); // que terminen de entrar los diálogos
  let axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal");
  if (dentro) axe = axe.include(dentro);
  const { violations } = await axe.analyze();
  const resumen = violations.map((v) => ({
    regla: v.id,
    impacto: v.impact,
    ayuda: v.help,
    nodos: v.nodes.slice(0, 6).map((n) => `${n.target.join(" ")} → ${n.failureSummary?.split("\n").slice(0, 2).join(" ")}`),
  }));
  expect(resumen, `${donde}:\n${JSON.stringify(resumen, null, 2)}`).toEqual([]);
}

for (const tema of ["light", "dark"] as const) {
  test.describe(`tema ${tema}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
    });

    test("tablero", async ({ page }) => {
      await abrir(page, "10:00");
      await revisar(page, "tablero");
    });

    test("tablero de noche (22:00)", async ({ page }) => {
      await abrir(page, "22:00");
      await revisar(page, "tablero de noche");
    });

    test("vista compacta y concentración", async ({ page }) => {
      await abrir(page, "10:00", "?vista=compact");
      await revisar(page, "vista compacta");
      await page.locator("#stDay").click();
      await revisar(page, "concentración");
    });

    test("hoja de una ficha con todo abierto", async ({ page }) => {
      await abrir(page, "10:00");
      await page.locator(".card", { hasText: "Aprobar el presupuesto" }).click();
      await page.locator("dialog.hoja[open] summary").first().click().catch(() => undefined);
      await revisar(page, "hoja de la ficha", "dialog.hoja[open]");
    });

    test("crear con detalle", async ({ page }) => {
      await abrir(page, "10:00");
      await page.getByRole("button", { name: "Nuevo pendiente", exact: true }).click();
      await revisar(page, "crear", "dialog.hoja[open]");
    });

    test("filtros", async ({ page }) => {
      await abrir(page, "10:00");
      await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
      await revisar(page, "filtros", "dialog[open]");
    });

    test("Enviados", async ({ page }) => {
      await abrir(page, "10:00");
      await page.locator("#stSent").click();
      await revisar(page, "Enviados", "dialog.drawer[open]");
    });

    test("Configuración, sección por sección, y el buscador", async ({ page }) => {
      await abrir(page, "10:00");
      await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
      await revisar(page, "Configuración: Perfil", "dialog.settings[open]");
      for (const s of ["Etiquetas", "Mi día", "Atajos"]) {
        await page.locator("dialog.settings[open] .set-nav").getByRole("button", { name: s, exact: true }).click();
        if (s === "Etiquetas") await page.locator("dialog.settings[open] .pf-mark").first().click();
        await revisar(page, `Configuración: ${s}`, "dialog.settings[open]");
      }
      await page.keyboard.press("Escape");
      await page.keyboard.press("f");
      await page.locator("dialog.find[open] input").fill("de");
      await revisar(page, "buscador", "dialog.find[open]");
    });

    test.fixme("ritmo: «Vas atrás» bajo el anillo", async ({ page }) => {
      await abrir(page, "13:30", "?dia=empezado");
      await expect(page.locator("#stDay .lbl")).toHaveText("Vas atrás");
      await revisar(page, "Vas atrás", ".dock");
    });

    test("campana", async ({ page }) => {
      await abrir(page, "10:00");
      await page.locator(".btn-campana").click();
      await revisar(page, "campana", ".campana-wrap");
    });

    test("empezar y cerrar el día", async ({ page }) => {
      await abrir(page, "09:00", "?home&dia=nuevo");
      await revisar(page, "bienvenida", ".daystart");
      await page.locator(".daystart").getByRole("button", { name: "Ver tablero" }).click();
      await page.locator(".foot .day-btn").click();
      await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
      await revisar(page, "empezar el día", "dialog.ritual-dlg[open]");
      await page.locator("dialog.ritual-dlg[open] .btn-wide").click();
      await page.clock.setFixedTime(a("18:00"));
    });

    test("cerrar el día", async ({ page }) => {
      await abrir(page, "18:00", "?dia=empezado");
      await page.locator(".foot .day-btn").click();
      await revisar(page, "cerrar el día", "dialog.ritual-dlg[open]");
    });
  });
}
