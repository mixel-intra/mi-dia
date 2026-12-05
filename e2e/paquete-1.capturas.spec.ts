// Capturas del paquete 1, bloque 1 (la ficha a dieta) contra prototipo-paquete-1.html, a la misma
// hora simulada y el mismo tamaño: 1440×900 («escritorio») y 390×800 («telefono»).
// Van en docs/capturas/paquete-1/ (JPEG). Solo corren con `pnpm capturas`.
// El prototipo del paquete vive fuera del repo: su ruta va en PROTOTIPO_PAQUETE_1 (por defecto,
// la carpeta hermana ../mi-dia-paquete-1).
import { expect, test, type Locator, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const RUTA = process.env.PROTOTIPO_PAQUETE_1 ?? resolve(__dirname, "../../mi-dia-paquete-1/mi-dia-paquete-1/prototipo-paquete-1.html");
test.skip(!process.env.CAPTURAS || !existsSync(RUTA), "Solo con `pnpm capturas` y con el prototipo del paquete 1 a la mano");

const CARPETA = resolve(__dirname, "../docs/capturas/paquete-1");
const AHORA = new Date("2026-12-01T10:00:00-06:00");

type Lado = "prototipo" | "tablero";

/** Lo que cambia entre el prototipo y la app: cómo se llega y cómo se llama cada cosa. */
const LADOS: Record<Lado, { hoja: string; nuevo: string }> = {
  prototipo: { hoja: "dialog#sheet[open]", nuevo: "#newBtn" },
  tablero: { hoja: "dialog.hoja[open]", nuevo: "button[aria-label='Nuevo pendiente']" },
};

async function abrir(page: Page, lado: Lado, proyecto: string) {
  await page.setViewportSize(proyecto === "telefono" ? { width: 390, height: 800 } : { width: 1440, height: 900 });
  await page.clock.setFixedTime(AHORA);
  if (lado === "prototipo") {
    await page.goto(pathToFileURL(RUTA).href);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(1500);
    // «Empezar mi día» se abre solo; en el paquete 1 no es referencia: se cierra.
    for (let i = 0; i < 2 && (await page.locator("dialog[open]").count()); i++) await page.keyboard.press("Escape");
  } else {
    await page.goto("/prueba");
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  }
  await expect(page.locator(".card").first()).toBeVisible();
  await page.waitForTimeout(1200);
}

async function foto(page: Page, hoja: Locator, nombre: string, proyecto: string, lado: Lado) {
  await page.waitForTimeout(700);
  const base = `${CARPETA}/${proyecto}-${nombre}-${lado}`;
  await page.screenshot({ path: `${base}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
  await hoja.locator(".sheet").first().screenshot({ path: `${base}-hoja.jpg`, type: "jpeg", quality: 85, animations: "disabled" });
}

const tarjeta = (page: Page, titulo: string) => page.locator(".card", { hasText: titulo }).first();

for (const lado of ["prototipo", "tablero"] as const) {
  const { hoja: selectorHoja, nuevo } = LADOS[lado];

  test(`ficha propia: cerrada, con el selector de columna y con «Más detalles» (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    await tarjeta(page, "Cotizar licencias de CRM").click();
    const hoja = page.locator(selectorHoja);
    await expect(hoja).toBeVisible();
    await foto(page, hoja, "1-ficha", info.project.name, lado);

    await hoja.locator(".sheet-head .kicker").click();
    await foto(page, hoja, "2-columna", info.project.name, lado);
    await hoja.locator(".sheet-head .kicker").click();

    await hoja.locator("details.more > summary").click();
    await foto(page, hoja, "3-mas-detalles", info.project.name, lado);

    await hoja.locator("#fTagIn").fill("");
    await hoja.locator("#fTagIn").focus();
    await foto(page, hoja, "4-etiqueta-sugerencias", info.project.name, lado);
    await hoja.locator("#fTagIn").fill("Clientes");
    await foto(page, hoja, "5-etiqueta-crear", info.project.name, lado);
  });

  test(`ficha con estatus e historial, y ficha recibida (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    await tarjeta(page, "Recibir el pago de la factura").click();
    let hoja = page.locator(selectorHoja);
    await hoja.locator("details.more > summary").click();
    await page.waitForTimeout(500);
    await hoja.locator("details.hist > summary").click();
    await foto(page, hoja, "6-estatus-historial", info.project.name, lado);
    await hoja.locator("button[type='submit']").click();

    await tarjeta(page, "Revisar la propuesta del hotel").click();
    hoja = page.locator(selectorHoja);
    await foto(page, hoja, "7-recibida", info.project.name, lado);
    await hoja.locator("details.more > summary").click();
    await foto(page, hoja, "8-recibida-mas-detalles", info.project.name, lado);
  });

  test(`ficha nueva: cerrada, con «Más detalles» y con «Para» otra persona (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    if (info.project.name === "telefono" && lado === "tablero") await page.keyboard.press("n");
    else if (await page.locator(nuevo).first().isVisible()) await page.locator(nuevo).first().click();
    else await page.keyboard.press("n");
    const hoja = page.locator(selectorHoja);
    await expect(hoja).toBeVisible();
    await foto(page, hoja, "9-nueva", info.project.name, lado);
    await hoja.locator("details.more > summary").click();
    await foto(page, hoja, "10-nueva-mas-detalles", info.project.name, lado);
    await hoja.locator("#fTo").selectOption({ index: 1 });
    await foto(page, hoja, "11-nueva-para-otra-persona", info.project.name, lado);
  });

  test(`Repetir: opción rápida con su frase y Personalizado por semana, mes y día (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    await tarjeta(page, "Cotizar licencias de CRM").click();
    const hoja = page.locator(selectorHoja);
    await hoja.locator("details.more > summary").click();
    await page.waitForTimeout(500);
    // Repetir ya no sigue al prototipo (revisión del paquete, decisión 146): solo se retrata la app.
    if (lado !== "tablero") return;
    await hoja.locator("#fRec").selectOption("week");
    await hoja.getByRole("button", { name: "Más" }).click();
    await hoja.locator("#fRecDays [data-dow='1']").click();
    await foto(page, hoja, "13-repetir-semanal", info.project.name, lado);
    await hoja.locator("#fRec").selectOption("month");
    await hoja.locator("#fRecDom").click();
    await hoja.getByRole("button", { name: "Día 1", exact: true }).click();
    await hoja.locator("#fRecLunes").check();
    await foto(page, hoja, "14-repetir-mensual", info.project.name, lado);
    await hoja.locator("#fRec").selectOption("day");
    await hoja.locator("#fRecBiz").check();
    await foto(page, hoja, "15-repetir-personalizado-dia", info.project.name, lado);
  });

  // ── Bloque 3: Enviados y tarjetas (puntos 7 a 10) ──

  /** Una pieza suelta (una tarjeta, un panel) con el mismo nombre que usa el montaje. */
  async function recorte(page: Page, pieza: Locator, nombre: string, proyecto: string) {
    await page.waitForTimeout(700);
    const base = `${CARPETA}/${proyecto}-${nombre}-${lado}`;
    await page.screenshot({ path: `${base}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
    await pieza.screenshot({ path: `${base}-hoja.jpg`, type: "jpeg", quality: 85, animations: "disabled" });
  }

  const panel = lado === "prototipo" ? "dialog#sent[open]" : "dialog.drawer[open]";

  /** En el prototipo, el «Reporte de leads» que Diego ya cerró pasa a esperar mi visto bueno. */
  async function conVistoBueno(page: Page, proyecto: string) {
    if (lado === "tablero") {
      await page.setViewportSize(proyecto === "telefono" ? { width: 390, height: 800 } : { width: 1440, height: 900 });
      await page.clock.setFixedTime(AHORA);
      await page.goto("/prueba?visto");
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
      await expect(page.locator(".card").first()).toBeVisible();
      await page.waitForTimeout(1200);
      return;
    }
    await abrir(page, lado, proyecto);
    const listo = await page.evaluate(() => {
      const crudo = localStorage.getItem("tablero-pendientes-v14");
      if (!crudo) return false;
      const estado = JSON.parse(crudo) as { boards: Record<string, { cols: Record<string, { title: string; confirm?: boolean; okd?: boolean }[]> }> };
      for (const b of Object.values(estado.boards))
        for (const lista of Object.values(b.cols))
          for (const t of lista)
            if (t.title === "Reporte de leads de la semana") {
              t.confirm = true;
              t.okd = false;
            }
      localStorage.setItem("tablero-pendientes-v14", JSON.stringify(estado));
      return true;
    });
    expect(listo).toBe(true);
    await page.reload();
    await page.waitForTimeout(1500);
    for (let i = 0; i < 2 && (await page.locator("dialog[open]").count()); i++) await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
  }

  test(`tarjetas: avance arrastrado a 80% con su marca y un título largo (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    const telefono = info.project.name === "telefono";
    if (telefono) {
      await page.locator(lado === "prototipo" ? "#segments button" : "nav.segments button", { hasText: "Hoy" }).first().click();
      await page.waitForTimeout(700);
    }
    const creativos = tarjeta(page, "Creativos de la campaña de diciembre");
    const riel = (await creativos.locator(".pbar i").boundingBox())!;
    await page.mouse.move(riel.x + riel.width * 0.4, riel.y + 2);
    await page.mouse.down();
    await page.mouse.move(riel.x + riel.width * 0.8, riel.y + 2, { steps: 5 });
    await recorte(page, creativos, "16-avance-arrastrando", info.project.name);
    await page.mouse.up();
    await page.mouse.move(5, 5);
    await recorte(page, creativos, "17-avance-con-marca", info.project.name);
  });

  test(`título largo en la tarjeta (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    const largo =
      "Preparar la presentación trimestral para el consejo con los resultados de todas las campañas, los aprendizajes de cada cliente, el plan del siguiente trimestre y las preguntas que quedaron abiertas";
    await page.keyboard.press("n");
    const hoja = page.locator(selectorHoja);
    await hoja.locator("textarea").first().fill(largo);
    await hoja.locator("button[type='submit']").click();
    await page.waitForTimeout(600);
    if (info.project.name === "telefono") {
      await page.locator(lado === "prototipo" ? "#segments button" : "nav.segments button", { hasText: "Por hacer" }).first().click();
      await page.waitForTimeout(700);
    }
    await recorte(page, tarjeta(page, "Preparar la presentación trimestral"), "18-titulo-largo", info.project.name);
  });

  test(`Enviados: fila abierta con el basurero, la pregunta de eliminar y el visto bueno (${lado})`, async ({ page }, info) => {
    await conVistoBueno(page, info.project.name);
    const telefono = info.project.name === "telefono";
    await page.locator(telefono ? "#stSent" : lado === "prototipo" ? "#sentBtn" : ".btn-enviados").click();
    const hoja = page.locator(panel);
    await expect(hoja).toBeVisible();
    await page.waitForTimeout(600);
    const fila = (titulo: string) => hoja.locator(".sent-row", { hasText: titulo });
    await fila("Agendar llamada de seguimiento").locator(".s-top").click();
    await foto(page, hoja, "19-enviados-retirar-y-basurero", info.project.name, lado);
    await fila("Agendar llamada de seguimiento").locator(".s-trash").click();
    await foto(page, hoja, "20-enviados-pregunta-eliminar", info.project.name, lado);
    await hoja.locator("label", { hasText: "Hechos" }).click();
    await fila("Reporte de leads de la semana").locator(".s-top").click();
    await foto(page, hoja, "21-enviados-visto-bueno", info.project.name, lado);
    await fila("Reporte de leads de la semana").locator(".ok-yes").click();
    await foto(page, hoja, "22-enviados-visto-bueno-dado", info.project.name, lado);
  });

  test(`campana con «falta tu visto bueno» (${lado})`, async ({ page }, info) => {
    await conVistoBueno(page, info.project.name);
    await page.locator(lado === "prototipo" ? "#bellBtn" : ".btn-campana").click();
    await recorte(page, page.locator(".menu.notif:visible"), "23-campana-falta-visto-bueno", info.project.name);
  });

  // Punto 11: avisos con historial.
  test(`campana: lo nuevo con punto, «Ya leídas» abajo, y todo leído (${lado})`, async ({ page }, info) => {
    await abrir(page, lado, info.project.name);
    await page.locator(lado === "prototipo" ? "#bellBtn" : ".btn-campana").click();
    const lista = page.locator(".menu.notif:visible");
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${CARPETA}/${info.project.name}-24-campana-historial-${lado}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
    await recorte(page, lista, "24-campana-historial", info.project.name);
    await lista.locator("button", { hasText: "Marcar todo como leído" }).click();
    await page.waitForTimeout(500);
    if (!(await lista.count())) await page.locator(lado === "prototipo" ? "#bellBtn" : ".btn-campana").click();
    await recorte(page, page.locator(".menu.notif:visible"), "25-campana-todo-leido", info.project.name);
  });

  // Puntos 12 y 13: Configuración, archivo, buscador y atajos.
  test(`Configuración: Perfil, Etiquetas (con color e icono abiertos), Mi día y Atajos (${lado})`, async ({ page }, info) => {
    const proyecto = info.project.name;
    await abrir(page, lado, proyecto);
    await page.locator("[aria-label='Mi perfil y configuración']").click();
    if (proyecto === "telefono") {
      await page.waitForTimeout(400);
      await recorte(page, page.locator(".menu:visible").last(), "26-menu-perfil", proyecto);
      await page.locator(".menu:visible button", { hasText: "Configuración" }).last().click();
    }
    const config = page.locator("dialog.settings[open]");
    await expect(config).toBeVisible();
    await page.waitForTimeout(600);
    const tomar = async (nombre: string) => {
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}-${lado}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
    };
    if (proyecto === "telefono") await tomar("27-config-secciones");
    const ir = async (nombre: string) => {
      if (proyecto === "telefono" && (await config.locator(".set-back").isVisible())) await config.locator(".set-back").click();
      await config.locator(".set-nav button", { hasText: nombre }).click();
    };
    await ir("Perfil");
    await tomar("28-config-perfil");
    await ir("Etiquetas");
    await config.locator(".pf-mark").first().click();
    await tomar("29-config-etiquetas");
    await ir("Mi día");
    await tomar("30-config-mi-dia");
    await ir("Atajos");
    await tomar("31-config-atajos");
  });

  test(`buscador con texto, y el encabezado de Hecho con la caja (${lado})`, async ({ page }, info) => {
    const proyecto = info.project.name;
    await abrir(page, lado, proyecto);
    if (proyecto !== "telefono") await recorte(page, page.locator("#col-done .col-head, #col-done header").first(), "32-hecho-encabezado", proyecto);
    await page.locator("#col-done [aria-label='Archivar lo hecho']").click({ force: true }).catch(() => undefined);
    await page.waitForTimeout(400);
    await page.keyboard.press("f");
    const buscador = page.locator("dialog.find[open]");
    await expect(buscador).toBeVisible();
    await buscador.locator("input").fill("de");
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${CARPETA}/${proyecto}-33-buscador-${lado}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
  });

  // Punto 14: cierre del día y cuenta. El día se empieza en los dos lados y se mueve el reloj.
  async function conDiaEmpezado(page: Page, proyecto: string, hora: string) {
    await page.setViewportSize(proyecto === "telefono" ? { width: 390, height: 800 } : { width: 1440, height: 900 });
    await page.clock.setFixedTime(new Date(`2026-12-01T${hora}:00-06:00`));
    if (lado === "prototipo") {
      await page.goto(pathToFileURL(RUTA).href);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForTimeout(1500);
      // «Empezar mi día» se abre solo: se empieza con lo que propone.
      if (!(await page.locator("#planGo").isVisible())) await page.locator("#dayBtn").click();
      await page.locator("#planGo").click();
      await page.waitForTimeout(1200);
    } else {
      await page.goto("/prueba?dia=empezado");
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    }
    await expect(page.locator(".card").first()).toBeVisible();
    await page.waitForTimeout(1200);
  }
  const botonDia = lado === "prototipo" ? "#dayBtn" : ".foot .day-btn";

  test(`ritmo: «Vas atrás» bajo el anillo a las 13:30 (${lado})`, async ({ page }, info) => {
    await conDiaEmpezado(page, info.project.name, "13:30");
    await page.waitForTimeout(5500); // que se vaya el aviso de «Plan listo»
    await recorte(page, page.locator("#stDay"), "34-vas-atras", info.project.name);
  });

  test(`cerrar el día a las 18:00 con el veredicto nuevo (${lado})`, async ({ page }, info) => {
    await conDiaEmpezado(page, info.project.name, "18:00");
    await page.locator(botonDia).click();
    await page.waitForTimeout(3200);
    await page.screenshot({ path: `${CARPETA}/${info.project.name}-35-cierre-${lado}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
  });

  test(`plan cumplido antes de las 17:00: el botón del pie y el diálogo para agregar más (${lado})`, async ({ page }, info) => {
    const proyecto = info.project.name;
    await conDiaEmpezado(page, proyecto, "11:00");
    if (proyecto === "telefono") await page.locator("nav.segments button, .segments button", { hasText: "Hoy" }).first().click();
    const enHoy = page.locator("#col-doing .card .check");
    for (let i = 0; i < 12 && (await enHoy.count()); i++) {
      await enHoy.first().click();
      await page.waitForTimeout(900);
    }
    if (lado === "tablero") {
      if (proyecto === "telefono") await page.locator("nav.segments button", { hasText: "Revisión" }).first().click();
      await page.locator("#col-review .card", { hasText: "Reporte mensual" }).locator(".check").click();
    }
    await page.waitForTimeout(6000); // que se vaya el aviso de «Plan de hoy cumplido»
    await recorte(page, page.locator(".foot, footer").first(), "36-plan-cumplido-pie", proyecto);
    await page.locator(botonDia).click();
    await page.waitForTimeout(3200);
    await page.screenshot({ path: `${CARPETA}/${proyecto}-37-adelantar-${lado}.jpg`, type: "jpeg", quality: 78, animations: "disabled" });
  });
}
