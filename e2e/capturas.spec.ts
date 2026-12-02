// Capturas del tablero y del prototipo a la misma hora simulada y el mismo ancho
// (1280 px en «escritorio», 390 px en «telefono»), en claro y oscuro, a las horas de la Fase 7
// (9:00, 13:00, 17:30, 18:30 y 22:00), más las dos ilustraciones de los rituales.
// Se guardan en docs/capturas/fase-7/ en JPEG, para no cargar el repo.

import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const CARPETA = resolve(__dirname, "../docs/capturas/fase-7");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;
const HORAS = ["09:00", "13:00", "17:30", "18:30", "22:00"];

/** Martes 1 de diciembre de 2026 a cierta hora de Mérida (UTC−6). */
const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

const foto = (page: Page, nombre: string) =>
  page.screenshot({ path: `${CARPETA}/${nombre}.jpg`, type: "jpeg", quality: 80, animations: "disabled" });

for (const hora of HORAS) {
  for (const tema of ["light", "dark"] as const) {
    test(`a las ${hora}, ${tema}: prototipo y tablero`, async ({ page }, info) => {
      const nombre = `${info.project.name}-${hora.replace(":", "")}-${tema}`;
      await page.emulateMedia({ colorScheme: tema });
      await page.clock.setFixedTime(a(hora));

      await page.goto(PROTOTIPO);
      await page.waitForTimeout(1200); // el plan del día se abre solo a los 650 ms
      if (await page.locator("dialog#plan[open]").count()) await page.keyboard.press("Escape");
      await page.waitForTimeout(1800); // el sol termina de recorrer el arco y el cielo su transición
      await foto(page, `${nombre}-prototipo`);

      await page.goto("/prueba");
      await expect(page.locator(".card").first()).toBeVisible();
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }); // botón de desarrollo de Next
      await page.waitForTimeout(1800);
      await foto(page, `${nombre}-tablero`);
    });
  }
}

test("ilustraciones de amanecer y anochecer", async ({ page }, info) => {
  await page.clock.setFixedTime(a("09:00"));
  await page.goto(PROTOTIPO);
  await expect(page.locator("dialog#plan[open]")).toBeVisible(); // se abre solo con pendientes
  await page.waitForTimeout(2600); // el cielo se aclara y el sol sube en 2.4 s
  await page.locator("#plan .scene").screenshot({ path: `${CARPETA}/${info.project.name}-amanecer-prototipo.jpg`, type: "jpeg", quality: 85, animations: "disabled" });
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.querySelector<HTMLDialogElement>("#closeDay")!.showModal());
  await page.waitForTimeout(2600);
  await page.locator("#closeDay .scene").screenshot({ path: `${CARPETA}/${info.project.name}-anochecer-prototipo.jpg`, type: "jpeg", quality: 85, animations: "disabled" });

  await page.goto("/prueba/escenas");
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(2600);
  await page.locator("#plan .scene").screenshot({ path: `${CARPETA}/${info.project.name}-amanecer-tablero.jpg`, type: "jpeg", quality: 85, animations: "disabled" });
  await page.locator("#closeDay .scene").screenshot({ path: `${CARPETA}/${info.project.name}-anochecer-tablero.jpg`, type: "jpeg", quality: 85, animations: "disabled" });
});
