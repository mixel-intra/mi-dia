// Paquete 1, bloque 6 (4 dic 2026) en escritorio: cierre del día y cuenta.
// Casos de REQUERIMIENTOS-paquete-1.md, punto 14 (docs/02, sección 21). En /prueba «hoy» es el
// martes 1 de diciembre de 2026; con `?dia=empezado` el plan son las 4 fichas de Hoy y el
// «Reporte mensual» que está En revisión desde antes (5 en total, 0 cerradas, racha de 3).
// La cuenta en la base (cerrar_dia, adelantar_dia) se prueba en supabase/pruebas/el-dia.test.ts.

import { expect, test, type Page } from "@playwright/test";
import { aviso, columna, ficha, titulos } from "./ayudas";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "?dia=empezado") {
  await page.clock.setFixedTime(a(hora));
  await page.goto(`/prueba${consulta}`);
  await expect(page.locator(".app")).toBeVisible();
}

const adelantar = (page: Page) => page.locator("dialog.ritual-dlg[open]", { has: page.locator("#planTitle") });
const cerrar = (page: Page) => page.locator("dialog.ritual-dlg[open]", { has: page.locator("#closeTitle") });
const botonDelDia = (page: Page) => page.locator(".foot .day-btn");
const anilloHoy = (page: Page) => page.locator("#stDay");

const DE_HOY = [
  "Flujo de WhatsApp para recuperar leads fríos",
  "Recibir el pago de la factura de noviembre",
  "Creativos de la campaña de diciembre",
  "Onboarding de cliente nuevo",
];

async function palomear(page: Page, titulo: string) {
  await ficha(page, titulo).getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(columna(page, "done").locator(".card", { hasText: titulo })).toBeVisible();
}

test("qué cuenta: una ficha del plan que hoy pasa a En revisión cuenta para el día; la que ya estaba en revisión, no", async ({ page }) => {
  await abrir(page, "10:00");
  await expect(anilloHoy(page).locator("b")).toHaveText("0/5");
  await ficha(page, "Flujo de WhatsApp").focus();
  await page.keyboard.press("Shift+ArrowRight");
  expect(await titulos(page, "review")).toContain("Flujo de WhatsApp para recuperar leads fríos");
  await expect(anilloHoy(page).locator("b")).toHaveText("1/5");
  await expect(anilloHoy(page)).toHaveAccessibleDescription(/^Plan de hoy: 1 de 5 hechos, con avance o ya en manos de alguien más\./);
  // Terminar otra también cuenta.
  await palomear(page, "Recibir el pago");
  await expect(anilloHoy(page).locator("b")).toHaveText("2/5");
});

// Apagado por ahora (decisión 145).
test.fixme("ritmo: a las 10:00 la etiqueta dice «Hoy»; a las 13:00, con 0 de 5, dice «Vas atrás»", async ({ page }) => {
  await abrir(page, "10:00");
  await expect(anilloHoy(page).locator(".lbl")).toHaveText("Hoy");
  await expect(anilloHoy(page)).not.toHaveClass(/behind/);

  await abrir(page, "13:30");
  await expect(anilloHoy(page).locator(".lbl")).toHaveText("Vas atrás");
  await expect(anilloHoy(page)).toHaveClass(/behind/);
  await expect(anilloHoy(page)).toHaveAccessibleName("0/5 Vas atrás");
  // Fuera de la hora del corte no hay aviso.
  await page.waitForTimeout(600);
  await expect(aviso(page)).toHaveCount(0);

  // Al ponerse al corriente (2 de 5 a las 13:30) vuelve «Hoy».
  await palomear(page, "Flujo de WhatsApp");
  await palomear(page, "Recibir el pago");
  await expect(anilloHoy(page).locator(".lbl")).toHaveText("Hoy");
});

test("ritmo: sin día empezado o desde las 17:00 nunca dice «Vas atrás»", async ({ page }) => {
  await abrir(page, "13:30", "");
  await expect(anilloHoy(page).locator(".lbl")).toHaveText("Hoy");
  await abrir(page, "17:30");
  await expect(anilloHoy(page).locator(".lbl")).toHaveText("Hoy");
});

// Apagado por ahora (decisión 145).
test.fixme("cortes: a las 12:00 y a las 15:00 avisa cómo vas, una vez cada uno; ir atrás dice solo «Vas atrás.»", async ({ page }) => {
  await abrir(page, "12:10");
  await expect(aviso(page)).toHaveText("Corte de mediodía: llevas 0 de 5. Vas atrás.");
  await expect(aviso(page).getByRole("button")).toHaveCount(0);
  // Una vez: al recargar ya no sale.
  await page.reload();
  await expect(page.locator(".app")).toBeVisible();
  await page.waitForTimeout(800);
  await expect(aviso(page)).toHaveCount(0);

  await page.clock.setFixedTime(a("15:05"));
  await page.reload();
  await expect(aviso(page)).toHaveText("Corte de las 3: llevas 0 de 5. Vas atrás.");
});

// Apagado por ahora (decisión 145).
test.fixme("cortes: si vas al corriente dice «Vas bien.»; llega solo al dar las 12:00", async ({ page }) => {
  await page.clock.install({ time: a("11:58") });
  await page.goto("/prueba?dia=empezado");
  await expect(page.locator(".app")).toBeVisible();
  await palomear(page, "Flujo de WhatsApp");
  await palomear(page, "Recibir el pago");
  await page.clock.fastForward("03:00");
  await expect(aviso(page)).toHaveText("Corte de mediodía: llevas 2 de 5. Vas bien.");
});

test("al cerrar: «Día a medias» con 2 de 5 y «Buen día» con 3 de 5, con la línea de la racha", async ({ page }) => {
  await abrir(page, "18:00");
  await palomear(page, DE_HOY[0]);
  await palomear(page, DE_HOY[1]);
  await botonDelDia(page).click();
  await expect(cerrar(page).locator(".ritual-sub")).toHaveText(
    /^Día a medias: 2 de 5\. Mañana planea menos o arranca por lo rápido\. Te faltan 2 días para la racha de 5\.$/,
  );
  await cerrar(page).getByRole("button", { name: "Seguir trabajando" }).click();

  await palomear(page, DE_HOY[2]);
  await botonDelDia(page).click();
  await expect(cerrar(page).locator(".ritual-sub")).toHaveText(
    /^Buen día: 3 de 5\. Decide abajo qué haces con lo que faltó\. Te faltan 2 días para la racha de 5\.$/,
  );
  await expect(cerrar(page).locator(".score b")).toHaveText("3 de 5");
});

// Apagado por ahora (decisión 145).
test.fixme("plan cumplido antes de las 17:00: «Plan cumplido · adelantar algo» abre el diálogo para agregar más", async ({ page }) => {
  await abrir(page, "11:00");
  // Antes de cumplir, el reloj va solo.
  await expect(page.locator(".dp-extra")).not.toHaveClass(/on/);
  for (const t of DE_HOY) await palomear(page, t);
  await palomear(page, "Reporte mensual");
  await expect(anilloHoy(page).locator("b")).toHaveText("5/5");
  await expect(botonDelDia(page)).toHaveText("Plan cumplido · adelantar algo");
  await expect(botonDelDia(page)).toHaveClass(/sun/);

  await botonDelDia(page).click();
  await expect(adelantar(page).locator(".ritual-title")).toHaveText("Plan cumplido");
  await expect(adelantar(page).locator(".ritual-sub")).toHaveText(
    "Terminaste antes de las 5. Si quieres adelantar, elige qué más entra hoy; si no, déjalo así.",
  );
  // Nada premarcado: tú decides si entra algo más.
  await expect(adelantar(page).locator("label.pick input:checked")).toHaveCount(0);
  await expect(adelantar(page).getByRole("button", { name: "Elige al menos uno" })).toBeDisabled();

  await adelantar(page).locator("label.pick", { hasText: "Aprobar el presupuesto" }).click();
  await adelantar(page).getByRole("button", { name: "Agregar a mi día" }).click();
  await expect(adelantar(page)).toHaveCount(0);
  expect(await titulos(page, "doing")).toEqual(["Aprobar el presupuesto de pauta de diciembre"]);
  await expect(anilloHoy(page).locator("b")).toHaveText("5/6");
  await expect(aviso(page)).toContainText("Plan listo: 6 para hoy");
  // Con el plan otra vez abierto, el reloj va solo.
  await expect(page.locator(".dp-extra")).not.toHaveClass(/on/);
});

// Apagado por ahora (decisión 145).
test.fixme("plan cumplido: «Ahora no» lo deja así; a las 17:00 el botón vuelve a «Cerrar mi día» y el veredicto es «Día redondo»", async ({ page }) => {
  await page.clock.install({ time: a("16:57") });
  await page.goto("/prueba?dia=empezado");
  await expect(page.locator(".app")).toBeVisible();
  for (const t of DE_HOY) await palomear(page, t);
  await palomear(page, "Reporte mensual");
  await botonDelDia(page).click();
  await adelantar(page).getByRole("button", { name: "Ahora no" }).click();
  await expect(botonDelDia(page)).toHaveText("Plan cumplido · adelantar algo");

  await page.clock.fastForward("04:00");
  await expect(botonDelDia(page)).toHaveText("Cerrar mi día");
  await botonDelDia(page).click();
  await expect(cerrar(page).locator(".ritual-sub")).toHaveText(/^Día redondo: cerraste todo lo que te propusiste\./);
});
