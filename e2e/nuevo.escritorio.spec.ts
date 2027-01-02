// El diseño nuevo (docs/02, sección 34) en escritorio, contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, alFinalDe, arrastrarConRaton, aviso, columna, ficha, titulos } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel .n-pg:not([inert])"); // la que se va sigue un momento, inerte
const elegir = (page: Page, texto: string) => page.locator(".n-pop [role^=menuitem]", { hasText: texto }).first().click();
const carta = (page: Page, titulo: string) => page.locator(".n-equipo .n-carta", { hasText: titulo });
const dato = (page: Page, nombre: string) => panel(page).locator(".n-dato", { hasText: nombre }).first();

async function axe(page: Page, donde: string) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal").analyze();
  const r = violations.map((v) => ({ regla: v.id, nodos: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} → ${n.failureSummary?.split("\n")[1]}`) }));
  expect(r, `${donde}: ${JSON.stringify(r, null, 2)}`).toEqual([]);
}

test("el inicio dice qué espera, lleva a su lugar y Esc va y viene", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home&visto");
  const inicio = page.locator(".n-inicio");
  await expect(inicio.locator("h1")).toBeVisible();
  await expect(inicio.locator(".n-cuentas button")).toHaveText([/para hoy/, /por revisar/, /mensajes?/]);
  await page.keyboard.press("Escape");
  await expect(inicio).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(inicio).toBeVisible();
  await inicio.getByRole("button", { name: /por revisar/ }).click();
  await expect(inicio).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Equipo");
  await expect(page.locator(".n-pastillas button")).toHaveText("Por revisar");
  await page.locator(".n-logo").click();
  await inicio.getByRole("button", { name: /mensaje/ }).click();
  await expect(page.locator(".n-chats")).toBeVisible();
  // Esc cierra primero los chats y luego regresa al inicio.
  await page.keyboard.press("Escape");
  await expect(page.locator(".n-chats")).toBeHidden();
  await expect(inicio).toHaveCount(0);
});

test("«+» crea con título, fecha y etiqueta, y se deshace", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.keyboard.press("n");
  const d = page.locator("dialog.n-crear");
  await expect(d.getByRole("button", { name: "Agregar" })).toBeDisabled();
  await d.getByLabel("Título").fill("Pedir la factura del salón");
  await d.getByRole("button", { name: /^Para cuándo/ }).click();
  await elegir(page, "Mañana");
  await d.getByRole("button", { name: "Etiqueta" }).click();
  await elegir(page, "Finanzas");
  await d.getByLabel("Título").press("Enter");
  await expect(d).toHaveCount(0);
  const nueva = ficha(page, "Pedir la factura del salón");
  await expect(nueva).toContainText("Mañana");
  await expect(nueva).toContainText("Finanzas");
  expect((await titulos(page, "todo"))[0]).toBe("Pedir la factura del salón");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(nueva).toHaveCount(0);
});

test("«+» para otra persona la envía", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-fab").click();
  const d = page.locator("dialog.n-crear");
  await d.getByLabel("Título").fill("Mandar el logo en vectores");
  await d.getByRole("button", { name: /^Para quién/ }).click();
  await elegir(page, "Sofía");
  await d.getByRole("button", { name: "Pedírselo a Sofía" }).click();
  await expect(aviso(page)).toContainText("Se lo pediste a Sofía");
  await expect(ficha(page, "Mandar el logo en vectores")).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Ver" }).click();
  await expect(panel(page).getByLabel("Título")).toHaveValue("Mandar el logo en vectores");
});

test("la ficha guarda cada cambio sin botón de guardar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Definir oferta de enero").click();
  const p = panel(page);
  await p.getByLabel("Título").fill("Definir la oferta de enero");
  await p.getByLabel("Título").press("Enter");
  await expect(ficha(page, "Definir la oferta de enero")).toBeVisible();

  await p.getByLabel("En qué va").fill("Faltan los bonos");
  await p.getByLabel("En qué va").press("Enter");
  await expect(p.locator(".n-ultimo")).toContainText("Faltan los bonos");
  await expect(p.locator(".n-ultimo time")).toHaveText("Ahora");
  await expect(p.getByLabel("Actualizar estatus")).toHaveValue("");
  await expect(ficha(page, "Definir la oferta").locator(".n-estatus")).toHaveText("Faltan los bonos");
  await p.getByRole("button", { name: /^Movimientos/ }).click();
  await expect(p.locator(".n-mov li").first()).toContainText("Cambio de estatus: Faltan los bonos");

  await dato(page, "Para").getByRole("button").click();
  await elegir(page, "Hoy");
  await expect(ficha(page, "Definir la oferta").locator(".n-meta")).toContainText("Hoy");
  await dato(page, "Estado").getByRole("button").click();
  await elegir(page, "En revisión");
  await expect(columna(page, "review")).toContainText("Definir la oferta de enero");

  // A medio escribir, abrir otra ficha guarda lo escrito en la primera.
  await expect(p.getByLabel("Notas")).toHaveCount(0);
  await p.getByRole("button", { name: /^Más detalles/ }).click();
  await p.getByLabel("Notas").fill("Ver con Ana");
  await ficha(page, "Armar caso de éxito").click();
  await expect(p.getByLabel("Título")).toHaveValue(/Armar caso de éxito/);
  await p.getByRole("button", { name: /^Más detalles/ }).click();
  await expect(p.getByLabel("Notas")).not.toHaveValue("Ver con Ana");
  await ficha(page, "Definir la oferta").click();
  await p.getByRole("button", { name: "Más detalles y notas" }).click();
  await expect(p.getByLabel("Notas")).toHaveValue("Ver con Ana");

  // Esc cierra el panel, no el tablero, también a medio escribir.
  await p.getByLabel("Notas").fill("Ver con Ana y Diego");
  await page.keyboard.press("Escape");
  await expect(p).toHaveCount(0);
  await expect(page.locator(".n-inicio")).toHaveCount(0);
  await expect(ficha(page, "Definir la oferta")).toBeFocused();
  await page.keyboard.press("Enter");
  await p.getByRole("button", { name: /^Más detalles/ }).click();
  await expect(p.getByLabel("Notas")).toHaveValue("Ver con Ana y Diego");
});

test("avance, repetir y etiqueta viven en «Más detalles»; eliminar se deshace", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Armar caso de éxito").click();
  const p = panel(page);
  await expect(dato(page, "Avance")).toHaveCount(0);
  await p.getByRole("button", { name: "Más detalles" }).click();
  await p.getByLabel("Avance").focus();
  await page.keyboard.press("PageUp");
  await expect(ficha(page, "Armar caso de éxito").locator(".n-barra")).toBeVisible();
  await dato(page, "Repetir").getByRole("button").click();
  await elegir(page, "Cada semana");
  await expect(dato(page, "Repetir")).not.toContainText("No se repite");
  await dato(page, "Etiqueta").getByRole("button").click();
  await page.getByPlaceholder("Nueva etiqueta").fill("Clientes");
  await page.keyboard.press("Enter");
  await expect(ficha(page, "Armar caso de éxito")).toContainText("Clientes");
  await p.getByRole("button", { name: "Más opciones" }).click();
  await elegir(page, "Eliminar");
  await expect(ficha(page, "Armar caso de éxito")).toHaveCount(0);
  await expect(p).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(ficha(page, "Armar caso de éxito")).toBeVisible();
});

test("arrastrar sigue igual", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const fin = await alFinalDe(page, "doing");
  await arrastrarConRaton(page, ficha(page, "Cotizar licencias"), fin.x, fin.y);
  expect((await titulos(page, "doing")).at(-1)).toContain("Cotizar licencias");
  await expect(panel(page)).toHaveCount(0);
});

test("palomear y archivar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Cotizar licencias").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(columna(page, "done")).toContainText("Cotizar licencias");
  // Ya hecha, no se ofrece pedir visto bueno: eso lo decide quien manda la tarea.
  await ficha(page, "Cotizar licencias").click();
  await expect(panel(page).getByLabel("Título")).toBeVisible();
  await expect(panel(page)).not.toContainText(/visto bueno|lo revise/i);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await expect(columna(page, "done").locator(".card", { hasText: "Conectar API" })).toHaveCount(0);
  await expect(ficha(page, "Cotizar licencias")).toBeVisible(); // lo de hoy se queda hasta mañana
  await columna(page, "done").getByRole("button", { name: /^Archivo/ }).click();
  const guardada = panel(page).locator(".n-ds", { hasText: "Conectar API" });
  await guardada.locator(".n-ir").click();
  await expect(panel(page).getByRole("heading", { name: /Conectar API/ })).toBeVisible();
  await panel(page).getByRole("button", { name: "Regresar" }).click();
  await guardada.getByRole("button", { name: "Sacar del archivo" }).click();
  await expect(columna(page, "done")).toContainText("Conectar API");
  // Una sola también se archiva, desde su ficha.
  await ficha(page, "Conectar API").click();
  await panel(page).getByRole("button", { name: "Más opciones" }).click();
  await elegir(page, "Archivar");
  await expect(ficha(page, "Conectar API")).toHaveCount(0);
});

test("avisos a la derecha: cada uno lleva a su lugar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-campana").click();
  const p = panel(page);
  await expect(p.getByRole("heading", { name: "Avisos" })).toBeVisible();
  // Con las dos iniciales y su tono: se encontró a la persona, no solo su nombre corto.
  await expect(p.locator(".n-aviso", { hasText: "Diego te avisó que urge" }).locator(".n-cara.t")).toHaveText("DL");
  await p.locator(".n-aviso", { hasText: "Diego te avisó que urge" }).click();
  await expect(p.getByLabel("Título")).toHaveValue(/Aprobar el presupuesto/);
  await expect(p.locator(".n-pla .n-ev", { hasText: "urge" })).toContainText("Diego avisó que urge");
  await p.getByRole("button", { name: "Regresar" }).click();
  await p.getByRole("button", { name: "Marcar todo visto" }).click();
  await expect(p.getByRole("button", { name: "Marcar todo visto" })).toHaveCount(0);
  await expect(page.locator(".n-campana .n-punto")).toHaveCount(0);
});

test("nunca dice «toque»: se avisa que urge", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-dos").click();
  await carta(page, "Probar el flujo").locator(".n-ir").click();
  await panel(page).getByRole("button", { name: "Más opciones" }).click();
  await elegir(page, "Avisar que urge");
  await expect(aviso(page)).toContainText("ya sabe que urge");
  await panel(page).getByRole("button", { name: "Más opciones" }).click();
  await expect(page.locator(".n-pop")).toContainText("Hoy ya avisaste que urge");
  expect(await page.locator("body").innerText()).not.toMatch(/toque/i);
});

test("un solo filtro junta atrasados y etiqueta; cada uno se quita con su tache", async ({ page }) => {
  await abrirTablero(page, "?nuevo&visto&muchos");
  const antes = await page.locator(".card").count();
  const pastillas = page.locator(".n-pastillas button");
  await page.locator(".n-filtrar").click();
  await elegir(page, "Atrasados 1");
  await expect(page.locator(".card")).toHaveCount(1);
  await expect(columna(page, "doing")).toContainText("Era para ayer");
  await page.locator(".n-filtrar").click();
  await elegir(page, "Operación");
  await expect(pastillas).toHaveText(["Atrasados", "Operación"]);
  await page.getByRole("button", { name: "Quitar filtro Atrasados" }).click();
  await expect(pastillas).toHaveText(["Operación"]);
  await expect.poll(() => page.locator(".card").count()).toBeGreaterThan(1);
  // La etiqueta sigue en Equipo; elegirla otra vez la quita.
  await page.locator(".n-dos").click();
  await expect(pastillas).toHaveText(["Operación"]);
  await page.locator(".n-filtrar").click();
  await expect(page.locator(".n-pop")).toContainText("Por revisar 1");
  await elegir(page, "Operación");
  await expect(pastillas).toHaveCount(0);
  await page.locator(".n-uno").click();
  await expect(page.locator(".card")).toHaveCount(antes);
});

test("fondo, tema y animaciones se recuerdan; las animaciones vienen prendidas", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const abrirMenu = () => page.locator(".n-yo").click();
  await abrirMenu();
  await page.locator(".n-fondos").getByRole("button", { name: "Planeta" }).click();
  await expect(page.locator(".n-estrella").first()).toBeAttached();
  await expect(page.locator(".n-nave")).toHaveCount(2);
  const enApariencia = async () => {
    await elegir(page, "Configuración");
    await page.locator("dialog.settings").getByRole("button", { name: "Apariencia" }).click();
  };
  await enApariencia();
  const sw = page.getByRole("switch", { name: "Animaciones de fondo" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Modo claro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-nuevo", "claro");
  await expect(page.locator("html")).toHaveAttribute("data-foto", "planeta");
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await abrirMenu();
  await page.locator(".n-fondos").getByRole("button", { name: "Montaña" }).click();
  await enApariencia();
  await sw.click();
  // Montaña y las ciudades no llevan nada encima.
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await page.locator(".n-fondos").getByRole("button", { name: "Nieve" }).click();
  await expect(page.locator(".n-copo").first()).toBeAttached();
});

test("Configuración no habla de lo que ya no está", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-yo").click();
  await elegir(page, "Configuración");
  const d = page.locator("dialog.settings[open]");
  await expect(d).not.toContainText(/racha|empiezas tu día/i);
  await d.getByRole("button", { name: "Se repiten" }).click();
  await expect(d).not.toContainText(/Jornada|columna/);
  await d.getByRole("button", { name: "Atajos" }).click();
  await expect(d).not.toContainText("Cambiar de vista");
});

test("con movimiento reducido no hay animaciones de fondo", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fondo-27", "nieve"));
  await abrirTablero(page, "?nuevo");
  await expect(page.locator(".n-detalles")).toBeHidden();
});

test("Equipo: aprobar enseña «Quedó» y se deshace", async ({ page }) => {
  await abrirTablero(page, "?nuevo&visto");
  await page.locator(".n-dos").click();
  await expect(page.locator(".n-persona").first()).toHaveAttribute("aria-label", "Diego Lara");
  const leads = carta(page, "Reporte de leads");
  await expect(leads).toContainText("Ya lo terminó, revísalo");
  await leads.getByRole("button", { name: "Sí, quedó" }).click();
  await expect(leads.locator(".n-sello")).toHaveText("Quedó");
  await expect(aviso(page)).toContainText("Diego ya lo sabe");
  await expect(leads).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(leads.getByRole("button", { name: "Sí, quedó" })).toBeVisible();
});

test("Equipo: «Le falta» pregunta qué y la regresa", async ({ page }) => {
  await abrirTablero(page, "?nuevo&visto");
  await page.locator(".n-dos").click();
  await carta(page, "Reporte de leads").getByRole("button", { name: "Le falta" }).click();
  const campo = panel(page).getByLabel("¿Qué le falta?");
  await expect(campo).toBeFocused();
  await campo.fill("Falta la semana pasada");
  await campo.press("Enter");
  await expect(aviso(page)).toContainText("Se lo regresaste a Diego");
  await expect(panel(page).locator(".n-g", { hasText: "Falta la semana pasada" })).toBeVisible();
  await expect(panel(page).locator(".n-rev")).toHaveCount(0);
  await expect(carta(page, "Reporte de leads")).toContainText("Lo trabaja hoy");
  await page.locator(".n-filtrar").click();
  await expect(page.locator(".n-pop")).not.toContainText("Por revisar");
});

test("Equipo: con mucha gente, las demás esperan y se traen al frente", async ({ page }) => {
  await abrirTablero(page, "?nuevo&muchos");
  await page.locator(".n-dos").click();
  const resto = page.getByRole("region", { name: "Más personas" });
  await resto.getByRole("button", { name: "Buscar persona" }).click();
  await page.keyboard.type("nora");
  await page.keyboard.press("Enter");
  await expect(page.locator('.n-persona[aria-label="Nora Paz"]')).toBeInViewport();
  await page.locator(".n-filtrar").click();
  await elegir(page, "Atrasados 1");
  await expect(page.locator(".n-persona")).toHaveCount(1);
  await expect(page.locator(".n-persona")).toHaveAttribute("aria-label", "Iván Mora");
});

test("lo que pedí se edita ahí mismo", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-dos").click();
  await carta(page, "Agendar llamada").locator(".n-ir").click();
  await panel(page).getByLabel("Título").fill("Agendar la llamada");
  await panel(page).getByLabel("Título").press("Enter");
  await panel(page).getByRole("button", { name: /^Detalles/ }).click();
  await dato(page, "Para").getByRole("button").click();
  await elegir(page, "Mañana");
  await expect(carta(page, "Agendar la llamada")).toContainText("Mañana");
  const sw = panel(page).getByRole("switch");
  const antes = await sw.getAttribute("aria-checked");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", antes === "true" ? "false" : "true");
});

test("un chat por persona: leer, escribir, responder y destacar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const chats = page.locator(".n-tres");
  await expect(chats.locator(".n-num")).toHaveText("3");
  await chats.click();
  const lista = page.locator(".n-chats");
  await lista.getByRole("button", { name: /Ana Ríos/ }).click();
  const p = panel(page);
  await expect(p.locator(".n-g", { hasText: "¿Te mando la liga?" })).toBeInViewport();
  await expect(chats.locator(".n-num")).toHaveText("1");

  const campo = p.getByLabel("Escríbele a Ana");
  await campo.fill("Sí, mándamela");
  await campo.press("Enter");
  await expect(p.locator(".n-g.yo", { hasText: "Sí, mándamela" })).toHaveCount(1);
  await expect(lista.getByRole("button", { name: /Ana Ríos/ })).toContainText("Tú: Sí, mándamela");

  // Responder a algo de una ficha se queda en esa ficha.
  const suyo = p.locator(".n-g", { hasText: "Hoy queda" }).first();
  await suyo.hover();
  await suyo.getByRole("button", { name: "Responder" }).click();
  await expect(p.locator(".n-cita")).toContainText("Respondes a Ana");
  await page.keyboard.press("Escape");
  await expect(p.locator(".n-cita")).toHaveCount(0);
  await suyo.hover();
  await suyo.getByRole("button", { name: "Responder" }).click();
  await p.getByLabel("Tu respuesta").fill("Va, gracias");
  await page.keyboard.press("Enter");
  const mia = p.locator(".n-g.yo", { hasText: "Va, gracias" });
  await expect(p.getByRole("region", { name: "Enviar accesos del pixel al cliente nuevo" }).last()).toContainText("Va, gracias");
  await expect(mia).toContainText("Hoy queda");

  await suyo.hover();
  await suyo.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Destacar" }).click();
  await lista.getByRole("button", { name: "Ver lo mío" }).click();
  await lista.getByRole("button", { name: /Destacados/ }).click();
  await p.locator(".n-ds", { hasText: "Hoy queda" }).locator(".n-ir").click();
  await expect(p.getByLabel("Título")).toHaveValue(/Enviar accesos/);
  await expect(p.locator(".n-pla .n-g", { hasText: "Va, gracias" })).toBeVisible();
  await p.getByRole("button", { name: "Regresar" }).click();
  await expect(p.getByRole("heading", { name: "Destacados" })).toBeVisible();
});

test("en el chat cada tema lleva su nombre y uno largo enseña lo último", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  const p = panel(page);
  const tema = p.locator(".n-tema").last();
  await tema.locator(".n-tema-t").click();
  const campo = p.getByLabel(/^Escríbele a Ana sobre/);
  for (let i = 1; i <= 7; i++) {
    await campo.fill(`Pendiente ${i}`);
    await campo.press("Enter");
    await expect(p.locator(".n-g", { hasText: `Pendiente ${i}` })).toHaveCount(1);
  }
  await p.getByRole("button", { name: "Regresar" }).click();
  await expect(tema.locator(".n-g")).toHaveText([/Pendiente 4/, /Pendiente 5/, /Pendiente 6/, /Pendiente 7/]);
  await expect(p.locator(".n-tema .n-g", { hasText: "liga" })).toHaveCount(0);
  await axe(page, "chat por temas");
  await tema.getByRole("button", { name: "Ver 3 anteriores en la ficha" }).click();
  await expect(p.getByLabel("Título")).toHaveValue(/Enviar accesos/);
  await expect(p.locator(".n-g", { hasText: "Pendiente 1" })).toHaveCount(1);
});

test("buscar en chats encuentra mensajes, y ⌘K personas y pendientes", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByLabel("Buscar persona o mensaje").fill("les gusto");
  await expect(page.locator(".n-chats .n-cv")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(panel(page).locator(".n-g", { hasText: "les gustó la idea" })).toBeInViewport();
  await panel(page).getByRole("button", { name: "Cerrar" }).click();

  await page.keyboard.press("ControlOrMeta+k");
  const d = page.locator("dialog.n-buscar");
  await page.keyboard.type("sofia");
  await page.keyboard.press("Enter");
  await expect(d).toHaveCount(0);
  await expect(panel(page).getByRole("heading", { name: "Sofía Méndez" })).toBeVisible();
  await panel(page).getByRole("button", { name: "Cerrar" }).click();
  await expect(panel(page)).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("confirmar fecha y lugar");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Equipo");
  await expect(panel(page).getByLabel("Título")).toHaveValue(/Fotos del equipo/);
});

for (const tema of ["oscuro", "claro"]) {
  test(`accesibilidad en ${tema}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => localStorage.setItem("mi-dia:n-tema", t), tema);
    await abrirTablero(page, "?nuevo&home&espera");
    await axe(page, "inicio");
    await page.keyboard.press("Enter");
    await expect(page.locator(".n-inicio")).toHaveCount(0);
    await axe(page, "tablero");
    await ficha(page, "Aprobar el presupuesto").click();
    await axe(page, "ficha");
    await page.keyboard.press("Escape");
    await page.locator(".n-campana").click();
    await axe(page, "avisos");
    await page.keyboard.press("Escape");
    await page.locator(".n-yo").click();
    await axe(page, "menú");
    await page.keyboard.press("Escape");
    await page.keyboard.press("n");
    await axe(page, "crear");
    await page.keyboard.press("Escape");
    await abrirTablero(page, "?nuevo&visto&muchos");
    await page.locator(".n-dos").click();
    await axe(page, "equipo");
    await page.locator(".n-tres").click();
    await page.locator(".n-chats").getByRole("button", { name: /Diego Lara/ }).click();
    await axe(page, "chat");
    await panel(page).getByRole("button", { name: /^Pendientes con/ }).click();
    await axe(page, "pendientes con");
    await panel(page).locator(".n-carta .n-ir").first().click();
    await axe(page, "enviada");
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("ana");
    await axe(page, "buscar");
  });
}
