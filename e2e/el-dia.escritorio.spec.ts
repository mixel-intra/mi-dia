// Fase 6: el día (docs/02, secciones 8 a 13) en escritorio, contra /prueba (datos de Eyder).
// Ayer planeó 3 y cerró 2 y dejó para hoy «Onboarding de cliente nuevo»; trae 4 en Hoy.

import { expect, test, type Page } from "@playwright/test";
import { aviso, columna, ficha, titulos } from "./ayudas";

/** Martes 1 de diciembre de 2026 a cierta hora de Mérida (UTC−6). */
const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "", fijo = true) {
  if (fijo) await page.clock.setFixedTime(a(hora));
  else await page.clock.install({ time: a(hora) });
  // «Empezar mi día» está apagada (decisión 183): estas pruebas la prenden con ?empezar.
  await page.goto(`/prueba${consulta}${consulta ? "&" : "?"}empezar`);
  await expect(page.locator(".app")).toBeVisible();
}

const empezar = (page: Page) => page.locator("dialog.ritual-dlg[open]", { has: page.locator("#planTitle") });
const cerrar = (page: Page) => page.locator("dialog.ritual-dlg[open]", { has: page.locator("#closeTitle") });
const opcion = (page: Page, titulo: string) => empezar(page).locator("label.pick", { hasText: titulo }).locator("input");
const botonDelDia = (page: Page) => page.locator(".foot .day-btn");
const anilloHoy = (page: Page) => page.locator("#stDay");

/** ¿El lienzo del confeti tiene algo pintado? */
const hayConfeti = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.confeti");
    if (!c) return false;
    const datos = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < datos.length; i += 4) if (datos[i]) return true;
    return false;
  });

test("ya no se abre solo ni desde la bienvenida: lo abre el botón del pie; «Ahora no» deja «Empezar mi día» abajo", async ({ page }) => {
  // Sin bienvenida (así abre /prueba), el día nuevo no abre nada por su cuenta.
  await abrir(page, "10:00", "?dia=nuevo");
  await page.waitForTimeout(900);
  await expect(empezar(page)).toHaveCount(0);
  await expect(botonDelDia(page)).toHaveText("Empezar mi día");
  // Con bienvenida: «Ver tablero» solo entra; el ritual de siempre se abre desde el pie.
  await abrir(page, "10:00", "?home&dia=nuevo");
  await expect(page.locator(".daystart h1")).toHaveText("Buenos días, Eyder");
  await page.locator(".daystart").getByRole("button", { name: "Ver tablero" }).click();
  await page.waitForTimeout(900);
  await expect(empezar(page)).toHaveCount(0);
  await botonDelDia(page).click();
  await expect(empezar(page)).toBeVisible();
  await expect(empezar(page).locator(".ritual-title")).toHaveText("Buenos días, Eyder");
  await expect(empezar(page).locator(".ritual-sub")).toHaveText(
    "Ayer planeaste 3 y cerraste 2. Ya traes 4 en Hoy. Decide qué sigue y qué agregas: lo marcado es el total de tu día.",
  );
  // 4 en Hoy y n = 3 → las 4 marcadas, ninguna sugerencia premarcada (02 §8, casos de prueba).
  await expect(empezar(page).locator("#planTitle ~ .ritual-scroll .picklist").first().locator("input:checked")).toHaveCount(4);
  await expect(empezar(page).locator("label.pick", { hasText: "Onboarding" }).locator(".p-why")).toHaveText("Lo dejaste para hoy");
  await expect(empezar(page).getByText("Lo que desmarques regresa a Por hacer.")).toBeVisible();
  await expect(empezar(page).getByText("Te sugiero agregar")).toBeVisible();
  await expect(empezar(page).locator("label.pick", { hasText: "Aprobar el presupuesto" }).locator(".p-why")).toHaveText("Vence hoy");
  await expect(empezar(page).getByRole("button", { name: "Empezar mi día con 4" })).toBeEnabled();
  await empezar(page).getByRole("button", { name: "Ahora no" }).click();
  await expect(empezar(page)).toHaveCount(0);
  await expect(botonDelDia(page)).toHaveText("Empezar mi día");
  // No se vuelve a abrir solo ese día.
  await page.waitForTimeout(900);
  await expect(empezar(page)).toHaveCount(0);
});

test("empezar: lo desmarcado de Hoy regresa arriba de Por hacer; lo de Recibidos brinca al final de Hoy", async ({ page }) => {
  await abrir(page, "10:00");
  await expect(empezar(page)).toHaveCount(0); // en /prueba sin ?dia ya se le abrió hoy
  await botonDelDia(page).click();
  await opcion(page, "Recibir el pago").uncheck();
  await opcion(page, "Revisar la propuesta del hotel").check();
  await empezar(page).getByRole("button", { name: "Empezar mi día con 4" }).click();
  await expect(aviso(page)).toContainText("Plan listo: 4 para hoy · 1 regresó a Por hacer");
  expect((await titulos(page, "todo"))[0]).toBe("Recibir el pago de la factura de noviembre");
  expect(await titulos(page, "doing")).toEqual([
    "Flujo de WhatsApp para recuperar leads fríos",
    "Creativos de la campaña de diciembre",
    "Onboarding de cliente nuevo: accesos y pixel",
    "Revisar la propuesta del hotel boutique antes de mandarla",
  ]);
  await expect(ficha(page, "Revisar la propuesta del hotel")).not.toHaveClass(/is-new/);
  await expect(anilloHoy(page).locator("b")).toHaveText("0/4");
  await expect(anilloHoy(page)).toHaveAccessibleName("0/4 Hoy");
  await expect(anilloHoy(page)).toHaveAccessibleDescription(/^Plan de hoy: 0 de 4 hechos, con avance o ya en manos de alguien más\./);
  // Empezado antes de las 17:00: el reloj queda solo.
  await expect(page.locator(".dp-extra")).not.toHaveClass(/on/);
});

test("más de 5 marcadas avisa; con cero el botón dice «Elige al menos uno» y no deja empezar", async ({ page }) => {
  await abrir(page, "10:00");
  await botonDelDia(page).click();
  await opcion(page, "Aprobar el presupuesto").check();
  await opcion(page, "Revisar la propuesta del hotel").check();
  await expect(empezar(page).locator(".ritual-hint")).toHaveText("Más de 5 suele ser demasiado para un solo día.");
  for (const input of await empezar(page).locator("label.pick input").all()) await input.uncheck();
  await expect(empezar(page).getByRole("button", { name: "Elige al menos uno" })).toBeDisabled();
  await expect(empezar(page).locator(".ritual-hint")).toHaveText("");
});

test("la marca «Hoy» va en las del plan fuera de la columna Hoy, y «Mi plan de hoy» las filtra", async ({ page }) => {
  await abrir(page, "10:00", "?dia=empezado");
  await expect(ficha(page, "Reporte mensual de pauta").locator(".plan-chip")).toHaveText("Hoy");
  await expect(ficha(page, "Flujo de WhatsApp").locator(".plan-chip")).toHaveCount(0);
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  const hojaFiltros = page.locator("dialog.hoja-filtros[open]");
  await hojaFiltros.locator("label.chip", { hasText: "Mi plan de hoy" }).click();
  await hojaFiltros.getByRole("button", { name: "Ver 5 de 15" }).click();
  expect(await titulos(page, "review")).toEqual(["Reporte mensual de pauta de noviembre"]);
  expect(await titulos(page, "todo")).toEqual([]);
  // Los números del día van sobre todo el tablero, no sobre lo filtrado.
  await expect(anilloHoy(page).locator("b")).toHaveText("0/5");
});

test("terminar la última del plan: confeti grande y «Plan de hoy cumplido»", async ({ page }) => {
  await abrir(page, "10:00");
  await botonDelDia(page).click();
  for (const t of ["Recibir el pago", "Creativos de la campaña", "Onboarding de cliente"]) await opcion(page, t).uncheck();
  await empezar(page).getByRole("button", { name: "Empezar mi día con 1" }).click();
  await expect(anilloHoy(page).locator("b")).toHaveText("0/1");
  await ficha(page, "Flujo de WhatsApp").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toContainText("Plan de hoy cumplido");
  await expect(anilloHoy(page).locator("b")).toHaveText("1/1");
  await expect.poll(() => hayConfeti(page)).toBe(true);
});

test("día empezado: a las 16:59 no hay «Cerrar mi día»; a las 17:00 aparece", async ({ page }) => {
  await abrir(page, "16:59", "?dia=empezado", false);
  await expect(page.locator(".dp-extra")).not.toHaveClass(/on/);
  await page.clock.fastForward(61_000);
  await expect(page.locator(".dp-extra")).toHaveClass(/on/);
  await expect(botonDelDia(page)).toHaveText("Cerrar mi día");
});

test("día sin empezar a las 20:00: «Empezar mi día», nunca «Cerrar mi día»", async ({ page }) => {
  await abrir(page, "20:00");
  await expect(botonDelDia(page)).toHaveText("Empezar mi día");
});

test("cerrar el día: marcador, Mañana o Después, consejos; queda «Día cerrado · 0 de 5»", async ({ page }) => {
  await abrir(page, "18:00", "?dia=empezado");
  await botonDelDia(page).click();
  await expect(cerrar(page).locator(".ritual-title")).toHaveText("Así te fue hoy, Eyder");
  await expect(cerrar(page).locator(".ritual-sub")).toHaveText(
    "Hoy no salió nada del plan. Un día pasa; que no se vuelva costumbre. Te falta 1 día para la racha de 5.",
  );
  await expect(cerrar(page).locator(".score b")).toHaveText("0 de 5");
  await expect(cerrar(page).locator(".score span")).toHaveText("de tu plan · y 1 más fuera del plan");
  await expect(cerrar(page).locator(".rev-row")).toHaveCount(5);
  await expect(cerrar(page).locator(".rev-row", { hasText: "Creativos" }).locator(".p-title")).toHaveText(
    "Creativos de la campaña de diciembre · 40%",
  );
  // «Mañana» por defecto.
  await expect(cerrar(page).locator(".rev-row", { hasText: "Flujo" }).getByLabel("Mañana")).toBeChecked();
  await cerrar(page).locator(".rev-row", { hasText: "Flujo" }).locator("label", { hasText: "Después" }).click();
  await expect(cerrar(page).locator(".rev-row", { hasText: "Flujo" }).getByLabel("Después")).toBeChecked();
  await expect(cerrar(page).locator(".advice p").first()).toHaveText(
    "Planeaste 5 y cerraste 0. Mañana elige 1: pesa más cerrar todo lo planeado que planear mucho.",
  );
  await expect(cerrar(page).locator(".advice p")).toHaveCount(3);
  await cerrar(page).getByRole("button", { name: "Cerrar el día" }).click();
  await expect(cerrar(page)).toHaveCount(0);
  await expect(aviso(page)).toContainText("Día cerrado. Descansa.");
  await expect(page.locator(".foot .dp-done")).toHaveText("Día cerrado · 0 de 5");
  await expect(botonDelDia(page)).toHaveCount(0);
});

test("«Seguir trabajando» cierra sin cerrar el día", async ({ page }) => {
  await abrir(page, "18:00", "?dia=empezado");
  await botonDelDia(page).click();
  await cerrar(page).getByRole("button", { name: "Seguir trabajando" }).click();
  await expect(cerrar(page)).toHaveCount(0);
  await expect(botonDelDia(page)).toHaveText("Cerrar mi día");
});

test("concentración: solo Hoy; la campana deja pasar el toque; se sale con Esc o con el botón", async ({ page }) => {
  await abrir(page, "10:00");
  await anilloHoy(page).click();
  await expect(anilloHoy(page)).toHaveAttribute("aria-pressed", "true");
  await expect(columna(page, "doing")).toBeVisible();
  for (const col of ["inbox", "todo", "review", "done"] as const) await expect(columna(page, col)).toBeHidden();
  await expect(page.locator(".filters")).toBeHidden();
  // 2 avisos normales y 1 toque → la campana muestra 1, roja.
  const campana = page.locator(".btn-campana");
  await expect(campana.locator(".n")).toHaveText("1");
  await expect(campana.locator(".n")).toHaveClass(/hot/);
  await campana.click();
  await expect(page.locator(".menu.notif .notif-item:not(.is-read)")).toHaveCount(1);
  await expect(page.locator(".menu.notif")).toContainText("2 avisos más te esperan al salir de concentración.");
  await page.keyboard.press("Escape"); // cierra la campana, no la concentración
  await expect(page.locator(".menu.notif")).toHaveCount(0);
  await expect(page.locator("html")).toHaveClass(/focus/);
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/focus/);
  await expect(campana.locator(".n")).toHaveText("3");
  await expect(columna(page, "todo")).toBeVisible();
  await anilloHoy(page).click();
  await page.getByRole("button", { name: "Salir de concentración" }).click();
  await expect(page.locator("html")).not.toHaveClass(/focus/);
  await expect(anilloHoy(page)).toBeFocused();
});

test("racha y Enviados: 3 días con los puntitos de la semana; Enviados abre el seguimiento", async ({ page }) => {
  await abrir(page, "10:00");
  const racha = page.locator("#stStreak");
  await expect(racha.locator("b")).toHaveText("3 días");
  await expect(racha).not.toHaveClass(/hot/);
  await expect(racha.locator(".week i")).toHaveCount(5);
  await expect(racha.locator(".week i.on")).toHaveCount(1); // el lunes: hoy cuenta hasta que cierro el día (decisión 149)
  await expect(racha.locator(".week i.now")).toHaveCount(1);
  const enviados = page.locator("#stSent");
  await expect(enviados.locator("b")).toHaveText("1/6");
  await expect(enviados.locator(".news")).toBeVisible();
  await enviados.click();
  await expect(page.locator("dialog.drawer[open]")).toBeVisible();
});
