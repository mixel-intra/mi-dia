// Capturas del paquete 2 (bienvenida, tablero con foto, teléfono, Enviados y ficha), a
// 1440×900 («escritorio») y 390×844 («telefono»), para compararlas con las de
// ../mi-dia-paquete-2/pantallas/. Van en docs/capturas/paquete-2/ (JPEG). Solo con `pnpm capturas`.
import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

test.skip(!process.env.CAPTURAS, "Solo con `pnpm capturas`");

const CARPETA = resolve(__dirname, "../docs/capturas/paquete-2");
/** Sábado 5 de diciembre de 2026 en Mérida (UTC−6), como las pantallas del paquete. */
const HORAS = { manana: "2026-12-05T09:00:00-06:00", tarde: "2026-12-05T16:00:00-06:00", noche: "2026-12-05T22:00:00-06:00" } as const;

async function abrir(page: Page, proyecto: string, hora: keyof typeof HORAS, consulta = "") {
  await page.setViewportSize(proyecto === "telefono" ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date(HORAS[hora]));
  await page.goto(`/prueba${consulta}`);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await expect(page.locator(".vista.lista")).toBeVisible();
}

async function foto(page: Page, proyecto: string, nombre: string) {
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}.jpg`, type: "jpeg", quality: 80 });
}

async function entrar(page: Page) {
  await expect(page.locator(".card").first()).toBeVisible();
  await page.waitForTimeout(1500);
}

for (const hora of ["manana", "tarde", "noche"] as const) {
  test(`la bienvenida de ${hora}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: hora === "noche" ? "dark" : "light" });
    await abrir(page, info.project.name, hora, "?home&dia=nuevo");
    await expect(page.locator(".daystart h1")).toBeVisible();
    await foto(page, info.project.name, `1-home-${hora}`);
  });
}

for (const tema of ["light", "dark"] as const) {
  const sufijo = tema === "dark" ? "-noche" : "";
  const hora = tema === "dark" ? "noche" : "manana";

  test(`el tablero (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, info.project.name, hora);
    await entrar(page);
    await foto(page, info.project.name, `2-tablero${sufijo}`);
  });

  test(`Enviados y una fila abierta (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, info.project.name, hora, "?visto");
    await entrar(page);
    if (info.project.name === "telefono") {
      await page.locator(".col-switch").click();
      await page.locator(".col-menu button", { hasText: "Enviados" }).click();
    } else {
      await page.locator(".btn-enviados").click();
    }
    const panel = page.locator("dialog.drawer[open]");
    await expect(panel).toBeVisible();
    await foto(page, info.project.name, `3-enviados${sufijo}`);
    await panel.locator(".sx-turn-h").click();
    await foto(page, info.project.name, `3-enviados-te-toca${sufijo}`);
    await panel.locator(".sx-grp .sx-row .s-main").first().click();
    await foto(page, info.project.name, `3-enviados-fila-abierta${sufijo}`);
  });

  test(`la ficha (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, info.project.name, hora);
    await entrar(page);
    if (info.project.name === "telefono") {
      await page.locator(".col-switch").click();
      await page.locator(".col-menu button", { hasText: "Hoy" }).click();
      await page.waitForTimeout(600);
    }
    await page.locator(".card", { hasText: "Flujo de WhatsApp" }).first().click();
    await expect(page.locator("dialog.hoja.ficha[open]")).toBeVisible();
    await foto(page, info.project.name, `4-ficha${sufijo}`);
  });
}

test("teléfono: el título abre las columnas y el menú del perfil", async ({ page }, info) => {
  test.skip(info.project.name !== "telefono", "Solo en teléfono");
  await abrir(page, "telefono", "manana");
  await entrar(page);
  await page.locator(".col-switch").click();
  await foto(page, "telefono", "5-titulo-abre-columnas");
  await page.keyboard.press("Escape");
  await page.locator(".btn-perfil").click();
  await foto(page, "telefono", "6-menu");
});

test("configuración: fondo de columna", async ({ page }, info) => {
  test.skip(info.project.name !== "escritorio", "Solo en escritorio");
  await abrir(page, "escritorio", "manana");
  await entrar(page);
  await page.locator(".btn-perfil").click();
  await page.locator("dialog[open]").getByText("Mi día", { exact: true }).first().click();
  await expect(page.locator("#skinFill")).toBeVisible();
  await page.locator("#skinFill").scrollIntoViewIfNeeded();
  await foto(page, "escritorio", "7-configuracion-fondo");
});
