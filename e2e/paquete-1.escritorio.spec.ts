// Paquete 1, bloque 1 (4 dic 2026) en escritorio: prioridad fuera y ficha a dieta.
// Casos de REQUERIMIENTOS-paquete-1.md, puntos 15, 1, 2, 3, 4 y 5 (docs/02, sección 16).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

const hoja = (page: Page) => page.locator("dialog.hoja[open]");
const masDetalles = (page: Page) => hoja(page).locator("summary", { hasText: "Más detalles" });
const etiqueta = (page: Page) => hoja(page).locator("#fTagIn");
const sugerencias = (page: Page) => hoja(page).locator("#fTagList .combo-opt");

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

test("punto 15: ya no hay prioridad en la tarjeta, en la ficha ni en los filtros", async ({ page }) => {
  await expect(page.locator(".card .prio")).toHaveCount(0);
  await expect(page.locator(".card .meta span", { hasText: /^Alta$/ })).toHaveCount(0);
  await ficha(page, "Armar caso de éxito").click();
  await masDetalles(page).click();
  await expect(hoja(page)).not.toContainText("Prioridad");
  await expect(hoja(page).locator("input[name='fPrio']")).toHaveCount(0);
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  await expect(page.locator("dialog.hoja-filtros[open]")).not.toContainText("Prioridad");
});

test("punto 1: al abrir una ficha no se ve Estado, ni prioridad, ni notas hasta tocar «Más detalles»", async ({ page }) => {
  await ficha(page, "Cotizar licencias de CRM").click();
  await expect(hoja(page).locator(".kicker")).toHaveText("Por hacer");
  await expect(hoja(page).getByLabel("Título")).toBeVisible();
  await expect(hoja(page).getByLabel("Estatus")).toBeVisible();
  await expect(hoja(page).getByLabel("Estatus")).toHaveAttribute("placeholder", "Ej. Ya se facturó; en espera del pago");
  await expect(hoja(page).locator(".col-pick")).toBeHidden(); // el selector de columna, escondido
  await expect(hoja(page)).not.toContainText("Estado");
  await expect(hoja(page).getByLabel("Notas")).toBeHidden();
  await expect(hoja(page).getByLabel("Entrega deseada")).toBeHidden();
  await expect(etiqueta(page)).toBeHidden();
});

test("punto 1: dentro de «Más detalles» va, en orden: notas, Entrega deseada y Mi etiqueta, Enviar a, avance, historial y Eliminar", async ({ page }) => {
  // Una ficha con historial y sin avance.
  await ficha(page, "Recibir el pago de la factura").click();
  await masDetalles(page).click();
  const orden = await hoja(page)
    .locator(".more-body")
    .evaluate((cuerpo) =>
      [...cuerpo.querySelectorAll("#fNotes, #fDue, #fTagIn, #fTo, .more-btn, details.hist, .danger-btn")].map(
        (el) => el.id || (el.classList.contains("hist") ? "historial" : el.textContent?.trim()),
      ),
    );
  expect(orden).toEqual(["fNotes", "fDue", "fTagIn", "fTo", "Agregar avance (%)", "historial", "Eliminar pendiente"]);
  await expect(hoja(page).getByLabel("Notas")).toHaveAttribute("rows", "3");
  await expect(hoja(page).locator(".hist summary")).toHaveText("Historial (2)");
  // «Solo tú la ves» ya no va suelto: va chico junto al nombre del campo.
  await expect(hoja(page).locator("label[for='fTagIn']")).toHaveText("Mi etiqueta solo tú la ves");
  await expect(hoja(page).locator("label[for='fTagIn'] small")).toHaveText("solo tú la ves");
});

test("punto 1: «Más detalles» y el historial se despliegan con animación, no de golpe; se cierran igual", async ({ page }) => {
  await ficha(page, "Recibir el pago de la factura").click();
  const cuerpo = hoja(page).locator(".more-body");
  const animando = () => cuerpo.evaluate((el) => el.getAnimations().map((a) => (a.effect as KeyframeEffect).getTiming().duration));

  await masDetalles(page).click();
  expect(await animando()).toEqual([340]); // crece de 0 a su altura
  await expect(hoja(page).getByLabel("Notas")).toBeVisible();
  await expect.poll(animando).toEqual([]);
  await expect(hoja(page).locator("details.more")).toHaveAttribute("open", "");

  await hoja(page).locator(".hist summary").click();
  const filas = hoja(page).locator(".hist > div");
  expect(await filas.evaluate((el) => el.getAnimations().length)).toBe(1);
  await expect(hoja(page).locator(".hist-row").first()).toBeVisible();

  await masDetalles(page).click();
  expect(await animando()).toEqual([220]); // al cerrar, más corto
  await expect(hoja(page).getByLabel("Notas")).toBeHidden();
});

test("punto 1: con «reducir movimiento», «Más detalles» abre y cierra sin animación", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ficha(page, "Cotizar licencias de CRM").click();
  await masDetalles(page).click();
  expect(await hoja(page).locator(".more-body").evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(hoja(page).getByLabel("Notas")).toBeVisible();
  await masDetalles(page).click();
  await expect(hoja(page).getByLabel("Notas")).toBeHidden();
});

test("punto 2: el nombre de la columna es un botón; al elegir otra cambia el nombre y el color, y el selector se esconde solo", async ({ page }) => {
  const titulo = "Cotizar licencias de CRM para 2027";
  await ficha(page, titulo).click();
  const nombre = hoja(page).locator(".sheet-head button.kicker");
  const selector = hoja(page).locator(".col-pick");
  await expect(nombre).toHaveAttribute("aria-expanded", "false");
  await expect(nombre).toHaveClass(/tone-idle/);

  await nombre.click();
  await expect(selector).toBeVisible();
  await expect(nombre).toHaveAttribute("aria-expanded", "true");
  await expect(selector.locator("label")).toHaveText(["Por hacer", "Hoy", "Revisión", "Hecho"]); // las mismas de antes
  await expect(selector.getByLabel("Por hacer")).toBeChecked();

  await selector.locator("label", { hasText: "Hoy" }).click();
  await expect(nombre).toHaveText("Hoy");
  await expect(nombre).toHaveClass(/tone-accent/);
  await expect(selector).toBeHidden(); // 160 ms después
  expect(await titulos(page, "todo")).toContain(titulo); // todavía no se mueve

  await page.mouse.click(4, 4); // clic fuera: Esc aquí solo cerraría el selector
  await expect.poll(async () => (await titulos(page, "doing"))[0]).toBe(titulo); // la ficha se recoge y luego guarda
  await expect(aviso(page)).toContainText("Movido a Hoy");
});

test("punto 2: si eliges enviarla a alguien, el botón de la columna se desactiva y pierde la flechita", async ({ page }) => {
  await ficha(page, "Cotizar licencias de CRM").click();
  const nombre = hoja(page).locator(".sheet-head button.kicker");
  await nombre.click();
  await expect(hoja(page).locator(".col-pick")).toBeVisible();
  await masDetalles(page).click();
  await hoja(page).getByLabel("Enviar a").selectOption({ label: "Ana Ríos" });
  await expect(nombre).toBeDisabled();
  await expect(hoja(page).locator(".col-pick")).toBeHidden();
  expect(await nombre.evaluate((el) => getComputedStyle(el, "::after").display)).toBe("none");
  await expect(hoja(page).getByRole("button", { name: "Enviar" })).toBeVisible();

  await hoja(page).getByLabel("Enviar a").selectOption({ label: "Nadie" });
  await expect(nombre).toBeEnabled();
  await expect(hoja(page).getByRole("button", { name: "Enviar" })).toHaveCount(0);
});

test("punto 3: ficha nueva con título, «Para» (Mí) y «Más detalles» cerrado; sin Estatus; el encabezado dice dónde entra", async ({ page }) => {
  await page.keyboard.press("n");
  await expect(hoja(page).getByRole("button", { name: "Cancelar" })).toBeVisible();
  await expect(hoja(page).locator(".kicker")).toHaveText("Nuevo en Por hacer");
  await expect(hoja(page).getByRole("button", { name: "Agregar" })).toBeVisible();
  await expect(hoja(page).getByLabel("Título")).toBeFocused();
  await expect(hoja(page).locator("#fNote")).toBeHidden(); // no hay Estatus al crear
  await expect(hoja(page).getByLabel("Para")).toBeVisible(); // fuera de «Más detalles»
  await expect(hoja(page).getByLabel("Para").locator("option:checked")).toHaveText("Mí");
  await expect(hoja(page).locator("details.more")).not.toHaveAttribute("open", "");
  await expect(hoja(page).getByLabel("Notas")).toBeHidden();

  // Con otra persona en «Para», el botón dice «Enviar».
  await hoja(page).getByLabel("Para").selectOption({ label: "Ana Ríos" });
  await expect(hoja(page).getByRole("button", { name: "Enviar" })).toBeVisible();
  await hoja(page).getByLabel("Para").selectOption({ label: "Mí" });

  // Entra a la columna que diga el encabezado.
  await hoja(page).locator(".kicker").click();
  await hoja(page).locator(".col-pick label", { hasText: "Revisión" }).click();
  await expect(hoja(page).locator(".kicker")).toHaveText("Nuevo en Revisión");
  await hoja(page).getByLabel("Título").fill("Revisar el guion del video");
  await hoja(page).getByRole("button", { name: "Agregar" }).click();
  expect((await titulos(page, "review"))[0]).toBe("Revisar el guion del video");
  await expect(aviso(page)).toContainText("Agregado a En revisión");
});

test("punto 3: el «+» de cada columna crea ahí; al editar una ficha propia, «Enviar a» va dentro de «Más detalles»", async ({ page }) => {
  await columna(page, "doing").getByRole("button", { name: "Nuevo pendiente en Hoy" }).click();
  await page.locator("#composer-doing").fill("Llamar al proveedor");
  await page.locator("#composer-doing").press("Enter");
  expect((await titulos(page, "doing"))[0]).toBe("Llamar al proveedor");
  await page.keyboard.press("Escape");

  await ficha(page, "Llamar al proveedor").click();
  await expect(hoja(page).getByLabel("Enviar a")).toBeHidden();
  await masDetalles(page).click();
  await expect(hoja(page).getByLabel("Enviar a")).toBeVisible();
  await expect(hoja(page).getByLabel("Enviar a").locator("option:checked")).toHaveText("Nadie");
});

test("punto 3: si la ficha te la enviaron, «Enviar a» no aparece", async ({ page }) => {
  await ficha(page, "Revisar la propuesta del hotel").click();
  await expect(hoja(page).locator(".facts .fact").nth(2)).toHaveText(/De\s*Ana/);
  await masDetalles(page).click();
  await expect(hoja(page).getByLabel("Notas")).toBeVisible();
  await expect(hoja(page).locator("#fTo")).toHaveCount(0);
});

test("punto 4: el campo de fecha dice «Entrega deseada»; el dato es el mismo y los textos de la tarjeta siguen igual", async ({ page }) => {
  const titulo = "Agendar sesión de fotos del equipo";
  await expect(ficha(page, titulo).locator(".due")).toHaveCount(0);
  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await expect(hoja(page).locator("label[for='fDue']")).toHaveText("Entrega deseada");
  await hoja(page).getByLabel("Entrega deseada").fill("2026-12-01");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await expect(ficha(page, titulo).locator(".due")).toHaveText("Hoy");
  await expect(ficha(page, "Onboarding de cliente nuevo").locator(".due")).toHaveText("Venció ayer");
});

test("punto 5: Mi etiqueta es un campo de texto con sugerencias que abren hacia arriba; Enter elige", async ({ page }) => {
  const titulo = "Agendar sesión de fotos del equipo";
  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await expect(etiqueta(page)).toHaveValue("Operación");
  await expect(etiqueta(page)).toHaveAttribute("placeholder", "Escribe o elige");
  await expect(hoja(page).locator("select#fTag")).toHaveCount(0); // ya no es lista desplegable

  await etiqueta(page).fill("");
  await expect(sugerencias(page)).toHaveText(["Ventas", "Marketing", "Producto", "Finanzas", "Operación"]); // todas las mías
  // La hoja todavía puede estar acomodándose: se mide hasta que queda quieta.
  await expect(async () => {
    const lista = (await hoja(page).locator("#fTagList").boundingBox())!;
    const campo = (await hoja(page).locator(".combo").boundingBox())!;
    expect(lista.y + lista.height).toBeLessThanOrEqual(campo.y); // abre hacia arriba
  }).toPass({ timeout: 3000 });

  await etiqueta(page).fill("ma"); // sin acentos ni mayúsculas
  await expect(sugerencias(page)).toHaveText(["Marketing", "Crear «ma»"]);
  await etiqueta(page).press("Enter"); // elige la primera, no cierra la ficha
  await expect(hoja(page)).toBeVisible();
  await expect(etiqueta(page)).toHaveValue("Marketing");
  await expect(hoja(page).locator("#fTagList")).toBeHidden();

  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await expect(ficha(page, titulo).locator(".tag")).toHaveText("Marketing");
});

test("punto 5: si no existe se crea con «Crear «texto»», con el siguiente color de la paleta, y queda entre las mías", async ({ page }) => {
  const titulo = "Cotizar licencias de CRM para 2027";
  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await etiqueta(page).fill("Clientes nuevos");
  await expect(sugerencias(page)).toHaveText(["Crear «Clientes nuevos»"]);
  await sugerencias(page).first().click();
  await expect(etiqueta(page)).toHaveValue("Clientes nuevos");
  await page.mouse.click(4, 4); // clic fuera: Esc en el campo no cierra la ficha

  const marca = ficha(page, titulo).locator(".tag");
  await expect(marca).toHaveText("Clientes nuevos");
  // Ya había 5: la sexta recibe el sexto color de la paleta.
  expect(await marca.locator("i").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(142, 142, 147)");

  // Queda entre las mías: sale como sugerencia en otra ficha y como filtro.
  await ficha(page, "Agendar sesión de fotos").click();
  await masDetalles(page).click();
  await etiqueta(page).fill("clien");
  await expect(sugerencias(page)).toHaveText(["Clientes nuevos", "Crear «clien»"]);
  await page.keyboard.press("Escape"); // cierra la lista, no la ficha
  await expect(hoja(page)).toBeVisible();
  await etiqueta(page).fill("Operación");
  await page.mouse.click(4, 4); // clic fuera: Esc en el campo no cierra la ficha
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  await expect(page.locator("dialog.hoja-filtros[open] label.chip", { hasText: "Clientes nuevos" })).toBeVisible();
});

test("punto 5: lo escrito sin confirmar también se guarda al cerrar la ficha; la «×» quita la etiqueta", async ({ page }) => {
  const titulo = "Definir oferta de enero: garantía y bonos";
  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await etiqueta(page).fill("Enero");
  await page.mouse.click(10, 790); // clic fuera: la ficha se guarda al cerrar
  await expect(hoja(page)).toHaveCount(0);
  await expect(ficha(page, titulo).locator(".tag")).toHaveText("Enero");

  // Escribir el nombre de una que ya existe (sin acento) no crea otra: usa la que hay.
  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await etiqueta(page).fill("operacion");
  await page.mouse.click(4, 4); // clic fuera: Esc aquí solo cerraría las sugerencias
  await expect(ficha(page, titulo).locator(".tag")).toHaveText("Operación");

  await ficha(page, titulo).click();
  await masDetalles(page).click();
  await expect(etiqueta(page)).toHaveValue("Operación");
  await hoja(page).getByRole("button", { name: "Quitar etiqueta" }).click();
  await expect(etiqueta(page)).toHaveValue("");
  await expect(etiqueta(page)).toBeFocused();
  await page.mouse.click(4, 4); // clic fuera: Esc en el campo no cierra la ficha
  await expect(ficha(page, titulo).locator(".tag")).toHaveCount(0);
});

test("punto 5: sin hashtags; el nombre no pasa de 24 letras", async ({ page }) => {
  await ficha(page, "Cotizar licencias de CRM").click();
  await masDetalles(page).click();
  await expect(etiqueta(page)).toHaveAttribute("maxlength", "24");
  await expect(hoja(page).locator(".combo")).not.toContainText("#");
});
