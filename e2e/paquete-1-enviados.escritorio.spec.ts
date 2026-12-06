// Paquete 1, bloque 3 (4 dic 2026) en escritorio: Enviados y tarjetas.
// Casos de REQUERIMIENTOS-paquete-1.md, puntos 7, 8, 9 y 10 (docs/02, sección 19). En /prueba
// «hoy» es el martes 1 de diciembre de 2026. Con `?visto`, el «Reporte de leads de la semana»
// que Diego ya cerró espera mi visto bueno. Lo que hace la base (quién puede, a qué columna
// vuelve, el aviso que se queda) se prueba en supabase/pruebas/enviados-y-tarjetas.test.ts.

import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

const hoja = (page: Page) => page.locator("dialog.hoja[open]");
const panel = (page: Page) => page.locator("dialog.drawer").first();
const fila = (page: Page, titulo: string) => panel(page).locator(".sent-row", { hasText: titulo });
const campana = (page: Page) => page.locator(".btn-campana");
const avisos = (page: Page) => page.locator(".menu.notif .notif-item:not(.is-read)");
const vistoBueno = (page: Page) => hoja(page).locator("#fOkRow");

async function abrirEnviados(page: Page) {
  await page.getByRole("button", { name: "Enviados", exact: true }).click();
  await expect(panel(page).locator(".sent-sum")).toBeVisible();
}

/** Paquete 2: «Te toca» (visto bueno pendiente o respuestas sin leer) va arriba y plegada. */
const teToca = (page: Page) => panel(page).getByRole("region", { name: "Te toca" });
async function abrirTeToca(page: Page) {
  await teToca(page).locator(".sx-turn-h").click();
  await expect(teToca(page).locator(".sent-row").first()).toBeVisible();
}

/** Arrastra la barra de avance de una tarjeta hasta ese porcentaje y suelta. */
async function arrastrarBarra(page: Page, tarjeta: Locator, porcentaje: number) {
  const riel = (await tarjeta.locator(".pbar i").boundingBox())!;
  const y = riel.y + riel.height / 2;
  await page.mouse.move(riel.x + riel.width * 0.4, y);
  await page.mouse.down();
  await page.mouse.move(riel.x + (riel.width * porcentaje) / 100, y, { steps: 6 });
  await page.mouse.up();
}

/** ¿El lienzo del confeti tiene algo pintado? */
const hayConfeti = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.confeti");
    if (!c) return false;
    const datos = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < datos.length; i += 4) if (datos[i]) return true;
    return false;
  });

// ── 7. Visto bueno, solo al enviar ──

test("7 · ficha nueva: «Pedir mi visto bueno» solo aparece al elegir a otra persona en «Para», justo debajo; al volver a «Mí» desaparece y se apaga", async ({ page }) => {
  await abrirTablero(page);
  await page.keyboard.press("n");
  await expect(vistoBueno(page)).toHaveCount(0);
  await hoja(page).locator("#fTo").selectOption({ label: "Ana Ríos" });
  await expect(vistoBueno(page)).toBeVisible();
  await expect(vistoBueno(page).locator("b")).toHaveText("Pedir mi visto bueno");
  await expect(vistoBueno(page).locator("small")).toHaveText("Cuando lo cierren, tú confirmas que quedó.");
  // Justo debajo del campo: es lo que sigue a «Para» dentro de su caja.
  expect(await hoja(page).locator(".to-wrap").evaluate((caja) => [...caja.children].map((el) => el.id || el.className))).toEqual(["field", "fOkRow"]);
  await expect(hoja(page).getByRole("checkbox", { name: /Pedir mi visto bueno/ })).not.toBeChecked();
  await hoja(page).getByRole("checkbox", { name: /Pedir mi visto bueno/ }).check();

  await hoja(page).locator("#fTo").selectOption({ label: "Mí" });
  await expect(vistoBueno(page)).toHaveCount(0);
  await hoja(page).locator("#fTo").selectOption({ label: "Diego Lara" });
  await expect(hoja(page).getByRole("checkbox", { name: /Pedir mi visto bueno/ })).not.toBeChecked();
});

test("7 · ficha propia: igual con «Enviar a»; al volver a «Nadie» desaparece. Una recibida no lo tiene", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Cotizar licencias de CRM").click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await expect(vistoBueno(page)).toHaveCount(0);
  await hoja(page).locator("#fTo").selectOption({ label: "Ana Ríos" });
  await expect(vistoBueno(page)).toBeVisible();
  await hoja(page).locator("#fTo").selectOption({ label: "Nadie" });
  await expect(vistoBueno(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  await ficha(page, "Revisar la propuesta del hotel").click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await expect(hoja(page).locator("#fTo")).toHaveCount(0);
  await expect(vistoBueno(page)).toHaveCount(0);
});

test("7 · enviar con visto bueno: llega a Enviados; todavía no hay nada que responder", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Cotizar licencias de CRM").click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await hoja(page).locator("#fTo").selectOption({ label: "Ana Ríos" });
  await hoja(page).getByRole("checkbox", { name: /Pedir mi visto bueno/ }).check();
  await hoja(page).locator("button[type='submit']").click();
  await expect(aviso(page)).toContainText("Enviado a Ana Ríos");
  await aviso(page).getByRole("button", { name: "Ver" }).click();
  await fila(page, "Cotizar licencias de CRM").locator(".s-top").click();
  await expect(fila(page, "Cotizar licencias de CRM").locator(".s-meta")).toHaveText("Enviado hoy");
  await expect(fila(page, "Cotizar licencias de CRM").locator(".s-ok")).toHaveCount(0);
});

test("7 · cuando la cierran: aviso verde «Diego cerró un pendiente tuyo: falta tu visto bueno», que se queda aunque marque todo como visto", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await campana(page).click();
  const falta = avisos(page).filter({ hasText: "falta tu visto bueno" });
  await expect(falta).toHaveClass(/good/);
  await expect(falta.locator("b")).toHaveText("Diego cerró un pendiente tuyo: falta tu visto bueno");
  await expect(falta.locator(".nx")).toHaveText("Reporte de leads de la semana");
  await page.getByRole("button", { name: "Marcar todo como leído" }).click();
  await expect(avisos(page)).toHaveCount(1);
  await expect(avisos(page).locator("b")).toHaveText("Diego cerró un pendiente tuyo: falta tu visto bueno");
  await expect(campana(page).locator(".n")).toHaveText("1");
});

test("7 · al tocar el aviso se abre Enviados en esa tarea con «Diego ya lo cerró. ¿Quedó bien?»; «Sí, quedó» lo marca y el aviso se va", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await campana(page).click();
  await avisos(page).filter({ hasText: "falta tu visto bueno" }).click();
  const leads = fila(page, "Reporte de leads de la semana");
  await expect(leads.locator(".s-top")).toHaveAttribute("aria-expanded", "true");
  await expect(leads.locator(".s-ok span")).toHaveText("Diego ya lo cerró. ¿Quedó bien?");
  await expect(leads.locator(".s-ok button")).toHaveText(["Regresarlo", "Sí, quedó"]);

  await leads.getByRole("button", { name: "Sí, quedó" }).click();
  await expect(aviso(page)).toContainText("Visto bueno dado");
  await expect(leads.locator(".s-ok")).toHaveCount(0);
  await expect(leads.locator(".s-meta")).toContainText("Hecho ayer");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await campana(page).click();
  await expect(avisos(page).filter({ hasText: "falta tu visto bueno" })).toHaveCount(0);
  await expect(avisos(page).filter({ hasText: "Diego terminó un pendiente tuyo" })).toHaveCount(0);

  // Ya guardado (pasaron los 5 segundos del aviso), sigue respondido.
  await page.waitForTimeout(5300);
  await page.keyboard.press("Escape");
  await abrirEnviados(page);
  await panel(page).locator("label", { hasText: "Hechos" }).click();
  await fila(page, "Reporte de leads de la semana").locator(".s-top").click();
  await expect(fila(page, "Reporte de leads de la semana").locator(".s-ok")).toHaveCount(0);
});

test("7 · «Sí, quedó» se puede deshacer: la pregunta y el aviso regresan", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await abrirEnviados(page);
  await abrirTeToca(page);
  const leads = fila(page, "Reporte de leads de la semana");
  await leads.locator(".s-top").click();
  await leads.getByRole("button", { name: "Sí, quedó" }).click();
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(leads.locator(".s-ok span")).toHaveText("Diego ya lo cerró. ¿Quedó bien?");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await campana(page).click();
  await expect(avisos(page).filter({ hasText: "falta tu visto bueno" })).toHaveCount(1);
});

test("7 · «Regresarlo» obliga a decir qué le falta: vuelve a Hoy de Diego con ese comentario", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await abrirEnviados(page);
  await panel(page).locator("label", { hasText: "Todos" }).click();
  await abrirTeToca(page);
  const leads = fila(page, "Reporte de leads de la semana");
  await leads.locator(".s-top").click();
  await leads.getByRole("button", { name: "Regresarlo" }).click();
  // Sin decir por qué no se puede regresar.
  await expect(leads.getByRole("button", { name: "Regresar", exact: true })).toBeDisabled();
  await leads.getByLabel("Qué le falta").fill("   ");
  await expect(leads.getByRole("button", { name: "Regresar", exact: true })).toBeDisabled();
  await leads.getByLabel("Qué le falta").fill("Falta el corte por canal.");
  await leads.getByRole("button", { name: "Regresar", exact: true }).click();
  await expect(aviso(page)).toContainText("Regresó a Hoy de Diego");
  await expect(aviso(page).getByRole("button", { name: "Deshacer" })).toBeVisible();
  await expect(leads.locator(".s-meta")).toContainText("Hoy · enviado");
  await expect(leads.locator(".s-ok")).toHaveCount(0);
  await expect(panel(page).locator(".sx-person", { hasText: "Diego Lara" }).locator(".sx-of")).toHaveText("0 de 2");
  // Al pasar el aviso se guarda: el comentario queda en la conversación.
  await expect(leads.locator(".msg.mine").last()).toContainText("Falta el corte por canal.", { timeout: 9000 });
  await expect(leads.locator(".s-meta")).toContainText("Hoy · enviado");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await campana(page).click();
  await expect(avisos(page).filter({ hasText: "falta tu visto bueno" })).toHaveCount(0);
});

test("7 · en Enviados, arriba, «Te toca» trae las que esperan mi visto bueno; ahí mismo se responde sin abrir la fila; «Cancelar» regresa a los botones", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await abrirEnviados(page);
  // Va plegada, con su punto verde y el número; se abre al tocarla.
  await expect(teToca(page).locator(".sx-turn-h")).toHaveText(/Te toca\s*2/);
  await expect(teToca(page).locator(".sx-turn-h .live")).toBeVisible();
  await expect(teToca(page).locator(".sent-row")).toHaveCount(0);
  await abrirTeToca(page);
  await expect(teToca(page).locator(".sent-row")).toHaveCount(2);
  const leads = teToca(page).locator(".sent-row", { hasText: "Reporte de leads de la semana" });
  await expect(leads.locator(".s-meta")).toHaveText("Diego · Ya lo cerró: falta tu visto bueno");
  await expect(leads.locator(".sx-ok button")).toHaveText(["Sí, quedó", "Regresarlo"]);
  // «Regresarlo» sigue pidiendo qué le falta (decisión 131).
  await leads.getByRole("button", { name: "Regresarlo" }).click();
  await expect(leads.getByRole("button", { name: "Regresar", exact: true })).toBeDisabled();
  await leads.getByRole("button", { name: "Cancelar" }).click();
  await expect(leads.locator(".sx-ok button")).toHaveText(["Sí, quedó", "Regresarlo"]);
  // Lo que me toca no se repite abajo, en su persona, con ningún filtro.
  await panel(page).locator("label", { hasText: "Hechos" }).click();
  await expect(panel(page).locator(".sx-grp .sent-row", { hasText: "Reporte de leads" })).toHaveCount(0);
  await expect(leads).toBeVisible();
  await panel(page).locator("label", { hasText: "Abiertos" }).click();
  await leads.getByRole("button", { name: "Sí, quedó" }).click();
  await expect(aviso(page).getByRole("button", { name: "Deshacer" })).toBeVisible();
  await expect(teToca(page).locator(".sent-row")).toHaveCount(1);
});

// ── La fila abierta (decisión 153): detalle primero, conversación solo si hay ──

test("fila abierta: notas, entrega y mi etiqueta; sin mensajes no hay conversación hasta tocar el icono", async ({ page }) => {
  await abrirTablero(page);
  await abrirEnviados(page);
  const llamada = fila(page, "Agendar llamada de seguimiento");
  await llamada.locator(".s-top").click();
  await expect(llamada.locator(".s-info p")).toHaveText("Confirmar con el hotel la fecha de la llamada y quién asiste de su lado.");
  await expect(llamada.locator(".s-facts span")).toHaveText(["Entrega 4 dic", "Ventas"]);
  await expect(llamada.locator(".s-chat")).toHaveCount(0);
  await llamada.getByRole("button", { name: "Escribirle a Ana" }).click();
  await expect(llamada.getByPlaceholder("Escríbele a Ana…")).toBeVisible();
  await expect(llamada.getByRole("button", { name: "Escribirle a Ana" })).toHaveAttribute("aria-pressed", "true");
  // Con mensajes, la conversación sale sola.
  await abrirTeToca(page);
  const accesos = fila(page, "Enviar accesos del pixel");
  await accesos.locator(".s-top").click();
  await expect(accesos.locator(".s-chat .msg")).toHaveCount(2);
});

// ── 8. Eliminar una enviada ──

test("8 · basurero rojo sin texto; pregunta «¿Eliminarlo del tablero de Ana?» con «Cancelar» y «Eliminar»", async ({ page }) => {
  await abrirTablero(page);
  await abrirEnviados(page);
  await abrirTeToca(page);
  const accesos = fila(page, "Enviar accesos del pixel");
  await accesos.locator(".s-top").click();
  const basurero = accesos.getByRole("button", { name: "Eliminar este pendiente" });
  await expect(basurero).toHaveText("");
  // Rojo: el color de «urge o vencido» (var(--danger)), el mismo de «Eliminar».
  await expect(basurero).toHaveClass(/s-trash/);
  const rojo = await basurero.evaluate((el) => getComputedStyle(el).color);
  await basurero.click();
  const pregunta = accesos.getByRole("alertdialog", { name: "Confirmar eliminación" });
  await expect(pregunta.locator("span")).toHaveText("¿Eliminarlo del tablero de Ana?");
  await expect(pregunta.locator("button")).toHaveText(["Cancelar", "Eliminar"]);
  await expect(pregunta.getByRole("button", { name: "Eliminar" })).toBeFocused();
  await expect(pregunta.getByRole("button", { name: "Eliminar" })).toHaveCSS("background-color", rojo);
  await expect(basurero).toHaveCount(0);

  await pregunta.getByRole("button", { name: "Cancelar" }).click();
  await expect(pregunta).toHaveCount(0);
  await expect(basurero).toBeVisible();
  await expect(panel(page).locator(".sent-sum")).toHaveText("1 de 6 resueltos");
});

test("8 · «Eliminar» la quita y el aviso «Eliminado del tablero de Ana» trae «Deshacer», que la regresa", async ({ page }) => {
  await abrirTablero(page);
  await abrirEnviados(page);
  await abrirTeToca(page);
  const accesos = fila(page, "Enviar accesos del pixel");
  await accesos.locator(".s-top").click();
  await accesos.getByRole("button", { name: "Eliminar este pendiente" }).click();
  await accesos.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(aviso(page)).toContainText("Eliminado del tablero de Ana");
  await expect(accesos).toHaveCount(0);
  await expect(panel(page).locator(".sent-sum")).toHaveText("1 de 5 resueltos");

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(accesos).toHaveCount(1);
  await expect(panel(page).locator(".sent-sum")).toHaveText("1 de 6 resueltos");
  // Y sigue ahí cuando ya pasó el tiempo del aviso.
  await page.waitForTimeout(5300);
  await expect(accesos).toHaveCount(1);
});

test("8 · sin deshacer, queda eliminada (también una que ya está en Hecho) y se van sus avisos", async ({ page }) => {
  await abrirTablero(page);
  await abrirEnviados(page);
  await panel(page).locator("label", { hasText: "Hechos" }).click();
  const leads = fila(page, "Reporte de leads de la semana");
  await leads.locator(".s-top").click();
  await leads.getByRole("button", { name: "Eliminar este pendiente" }).click();
  await leads.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(aviso(page)).toContainText("Eliminado del tablero de Diego");
  await page.waitForTimeout(5300);
  await panel(page).locator("label", { hasText: "Todos" }).click();
  await abrirTeToca(page);
  await expect(panel(page).locator(".sent-row")).toHaveCount(5);
  await expect(panel(page).locator(".sent-sum")).toHaveText("0 de 5 resueltos");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await campana(page).click();
  await expect(avisos(page).filter({ hasText: "terminó un pendiente tuyo" })).toHaveCount(0);
});

test("8 · «Retirar y regresarlo a mi tablero» solo mientras sigue en Recibidos; el basurero, siempre", async ({ page }) => {
  await abrirTablero(page);
  await abrirEnviados(page);
  const enRecibidos = fila(page, "Agendar llamada de seguimiento");
  await enRecibidos.locator(".s-top").click();
  // Sin mensajes: icono para escribirle, toque, retirar y, a la derecha, el basurero. Sin texto.
  await expect(enRecibidos.locator(".s-acts button")).toHaveText(["", "", "", ""]);
  await expect(enRecibidos.getByRole("button", { name: "Retirar y regresarlo a mi tablero" })).toBeVisible();
  await abrirTeToca(page);
  const enHoy = fila(page, "Enviar accesos del pixel");
  await enHoy.locator(".s-top").click();
  await expect(enHoy.getByRole("button", { name: /Retirar/ })).toHaveCount(0);
  await expect(enHoy.getByRole("button", { name: "Eliminar este pendiente" })).toBeVisible();
});

// ── 9. Avance desde la tarjeta ──

const CREATIVOS = "Creativos de la campaña de diciembre";

test("9 · arrastrar la barra cambia el avance sin abrir la ficha, en saltos de 5; aviso «Avance 80%» con «Deshacer»", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, CREATIVOS);
  await expect(tarjeta.locator(".pbar span")).toHaveText("40%");
  // Al pasar el cursor sale la perilla.
  await tarjeta.locator(".pbar").hover();
  await expect.poll(() => tarjeta.locator(".pbar i").evaluate((el) => getComputedStyle(el, "::after").transform)).toBe("matrix(1, 0, 0, 1, 0, 0)");

  await arrastrarBarra(page, tarjeta, 78.6);
  await expect(tarjeta.locator(".pbar span")).toHaveText("80%");
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.locator(".ghost")).toHaveCount(0);
  await expect(aviso(page)).toContainText("Avance 80%");
  expect(await titulos(page, "doing")).toContain(CREATIVOS);

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(tarjeta.locator(".pbar span")).toHaveText("40%");
});

test("9 · la primera subida del día deja una marca fina donde estaba: «Hoy: de 40% a 80%»; la segunda no la mueve", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, CREATIVOS);
  await expect(tarjeta.locator(".pbar u")).toHaveCount(0);
  await arrastrarBarra(page, tarjeta, 60);
  await expect(tarjeta.locator(".pbar")).toHaveAttribute("title", "Hoy: de 40% a 60%");
  // Con la máquina cargada, el segundo arrastre a veces llega antes de que la tarjeta se asiente: se reintenta.
  await expect(async () => {
    await arrastrarBarra(page, tarjeta, 80);
    await expect(tarjeta.locator(".pbar")).toHaveAttribute("title", "Hoy: de 40% a 80%", { timeout: 1500 });
  }).toPass();
  await expect(tarjeta.locator(".pbar")).toHaveAttribute("aria-label", "Avance 80%, hoy empezaste en 40%");
  await expect(tarjeta.locator(".pbar u")).toHaveAttribute("style", /left:\s*40%/);
  // Se guarda: al abrir la ficha, el avance es el de la tarjeta.
  await tarjeta.locator(".title").click();
  await expect(hoja(page).getByRole("slider", { name: "Avance" })).toHaveValue("80");
});

test("9 · al soltar en 100 pasa a Hecho con confeti; «Deshacer» la regresa a Hoy con el 40% que tenía", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, CREATIVOS);
  await arrastrarBarra(page, tarjeta, 130);
  await expect(aviso(page)).toContainText("Marcado como hecho");
  expect((await titulos(page, "done"))[0]).toBe(CREATIVOS);
  await expect(columna(page, "done").locator(".card", { hasText: CREATIVOS }).locator(".pbar")).toHaveCount(0);
  await expect.poll(() => hayConfeti(page)).toBe(true);

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  expect(await titulos(page, "doing")).toContain(CREATIVOS);
  await expect(ficha(page, CREATIVOS).locator(".pbar span")).toHaveText("40%");
  await ficha(page, CREATIVOS).locator(".title").click();
  await expect(hoja(page).getByRole("slider", { name: "Avance" })).toHaveValue("40");
});

// ── 10. Títulos largos ──

test("10 · en la tarjeta el título se corta a tres líneas con puntos suspensivos; completo al abrir la ficha", async ({ page }) => {
  await abrirTablero(page);
  const largo =
    "Preparar la presentación trimestral para el consejo con los resultados de todas las campañas, los aprendizajes de cada cliente, el plan del siguiente trimestre y las preguntas que quedaron abiertas en la última reunión";
  await page.keyboard.press("n");
  await hoja(page).locator("textarea").first().fill(largo);
  await hoja(page).getByRole("button", { name: "Agregar" }).click();
  const titulo = ficha(page, "Preparar la presentación trimestral").locator(".title");
  const medidas = await titulo.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { alto: el.clientHeight, completo: el.scrollHeight, linea: parseFloat(cs.lineHeight), lineas: cs.webkitLineClamp, desborde: cs.overflow };
  });
  expect(medidas.lineas).toBe("3");
  expect(medidas.desborde).toBe("hidden");
  expect(medidas.alto).toBeLessThanOrEqual(Math.ceil(medidas.linea * 3) + 1);
  expect(medidas.completo).toBeGreaterThan(medidas.alto);
  // Un título corto no cambia.
  expect(await ficha(page, "Cotizar licencias de CRM").locator(".title").evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);

  await titulo.click();
  await expect(hoja(page).locator("textarea").first()).toHaveValue(largo);
});
