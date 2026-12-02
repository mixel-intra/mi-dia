// Cielo, reloj y confeti (Fase 7) en el navegador, con la hora simulada (page.clock).
// Docs: 06 («El cielo», «El reloj del día»), 07 («Cielo», «Pie», «Confeti»), 02 §12.

import { expect, test, type Page } from "@playwright/test";
import { cieloA } from "../src/lib/cielo/cielo";
import { aviso, columna, ficha } from "./ayudas";

/** Martes 1 de diciembre de 2026 a cierta hora de Mérida (UTC−6). */
const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "", fijo = true) {
  if (fijo) await page.clock.setFixedTime(a(hora));
  else await page.clock.install({ time: a(hora) });
  await page.goto(`/prueba${consulta}`);
  await expect(page.locator(".app")).toBeVisible();
}

const raiz = (page: Page) => page.locator("html");
const reloj = (page: Page) => page.locator(".dayclock");
const variable = (page: Page, nombre: string) =>
  page.evaluate((n) => document.documentElement.style.getPropertyValue(n), nombre);

/** ¿El lienzo del confeti tiene algo pintado? */
const hayConfeti = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.confeti");
    if (!c) return false;
    const datos = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < datos.length; i += 4) if (datos[i]) return true;
    return false;
  });

test("a las 9:00: cielo de la mañana, sol en el reloj y paleta clara", async ({ page }) => {
  await abrir(page, "09:00");
  await expect(raiz(page)).not.toHaveAttribute("data-night");
  expect(await variable(page, "--sky-top")).toBe(cieloA(9 * 60).variables["--sky-top"]);
  expect(await variable(page, "--sky-k")).toBe(cieloA(9 * 60).variables["--sky-k"]);
  await expect(reloj(page)).toHaveAttribute("aria-label", "Son las 9:00 a.m. Va el 23% del día.");
  await expect(reloj(page)).not.toHaveClass(/night/);
  await expect(reloj(page).locator("text")).toHaveText("9:00 a.m.");
  await expect(page.locator(".skylife .cloud")).toHaveCount(3);
});

test("a las 18:30 el atardecer: la franja llega más abajo", async ({ page }) => {
  await abrir(page, "18:30");
  expect(await variable(page, "--sky-k")).toBe("1.400");
  await expect(raiz(page)).not.toHaveAttribute("data-night");
});

test("a las 22:00: paleta nocturna, luna y estrellas", async ({ page }) => {
  await abrir(page, "22:00");
  await expect(raiz(page)).toHaveAttribute("data-night", "");
  expect(await variable(page, "--sky-top")).toBe("rgba(39,52,138,1)");
  await expect(reloj(page)).toHaveClass(/night/);
  await expect(reloj(page)).toHaveAttribute("aria-label", "Son las 10:00 p.m. Es de noche.");
  await expect(reloj(page).locator(".dc-moon")).toBeVisible();
  await expect(reloj(page).locator(".dc-sun")).toBeHidden();
  await expect(page.locator(".skylife .stars i")).toHaveCount(20);
});

test("a las 19:00 pasa a la noche sin recargar", async ({ page }) => {
  await abrir(page, "18:59", "", false);
  await expect(raiz(page)).not.toHaveAttribute("data-night");
  await page.clock.fastForward(61_000);
  await expect(raiz(page)).toHaveAttribute("data-night", "");
  await expect(reloj(page)).toHaveAttribute("aria-label", "Son las 7:00 p.m. Es de noche.");
});

test("el sol recorre el arco al cargar y termina en su lugar", async ({ page }) => {
  await abrir(page, "12:30");
  await expect(reloj(page).locator("g[transform]").last()).toHaveAttribute("transform", "translate(48.00 8.00)");
});

test("cielo vivo: de día cruza un pájaro; de noche, una estrella fugaz", async ({ page }) => {
  await abrir(page, "09:00", "", false);
  await page.clock.fastForward(91_000);
  await expect(page.locator(".skybird.go")).toHaveCount(1);

  await abrir(page, "22:00", "", false);
  await page.clock.fastForward(91_000);
  await expect(page.locator(".shoot.go")).toHaveCount(1);
});

test("palomita: confeti chico", async ({ page }) => {
  await abrir(page, "10:00");
  await ficha(page, "Recibir el pago de la factura de noviembre").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toContainText("Marcado como hecho");
  await expect.poll(() => hayConfeti(page)).toBe(true);
});

test("tablero limpio: confeti grande y «Todo hecho. Tablero limpio.»", async ({ page }) => {
  await abrir(page, "10:00", "?vacio");
  await columna(page, "todo").getByRole("button", { name: "Nuevo pendiente en Por hacer" }).click();
  const campo = columna(page, "todo").locator(".composer textarea");
  await campo.fill("La única");
  await campo.press("Enter");
  await campo.press("Escape");
  await ficha(page, "La única").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toContainText("Todo hecho. Tablero limpio.");
  await expect.poll(() => hayConfeti(page)).toBe(true);
});

test.describe("con movimiento reducido no se anima nada", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  // Animaciones de la página (las del botón de desarrollo de Next viven en su propia sombra).
  const animaciones = (page: Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((x) => (x.effect as KeyframeEffect | null)?.target?.getRootNode() === document)
        .map((x) => (x.effect as KeyframeEffect).target!.className.toString()),
    );

  test("ni cielo, ni reloj, ni estrellas, ni confeti", async ({ page }) => {
    await abrir(page, "22:00");
    await page.waitForTimeout(400);
    expect(await animaciones(page)).toEqual([]);
    expect(await page.evaluate(() => getComputedStyle(document.body).transitionDuration)).toBe("0s");
    // El sol (aquí la luna) aparece en su lugar, sin recorrer el arco.
    await expect(reloj(page).locator("g[transform]").last()).not.toHaveAttribute("transform", "translate(10 46)");

    await ficha(page, "Recibir el pago de la factura de noviembre").getByRole("button", { name: "Marcar como hecho" }).click();
    await expect(aviso(page)).toContainText("Marcado como hecho");
    await page.waitForTimeout(300);
    expect(await hayConfeti(page)).toBe(false);
    expect(await animaciones(page)).toEqual([]);
  });

  test("ni pájaro ni estrella fugaz", async ({ page }) => {
    await abrir(page, "09:00", "", false);
    await page.clock.fastForward(181_000);
    await expect(page.locator(".skybird.go")).toHaveCount(0);
  });

  test("las ilustraciones de los rituales se quedan quietas", async ({ page }) => {
    await page.goto("/prueba/escenas");
    await expect(page.locator(".scene")).toHaveCount(2);
    expect(await animaciones(page)).toEqual([]);
  });
});
