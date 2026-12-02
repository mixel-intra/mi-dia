// Copia el prototipo de Eyder (prototype/index.html) a public/prototipo/ antes de compilar,
// para servirlo en la raíz mientras se construye la versión con cuentas y base de datos.
// No se sube a git (public/prototipo/ está en .gitignore): la fuente es prototype/.
//
// La copia publicada empieza vacía (decisión 68): sin las tareas de ejemplo de Eyder, con
// otra llave de guardado para que no reaparezcan las que ya quedaron en el navegador, y sin
// el botón «Restablecer ejemplo». prototype/index.html no se toca.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dirname, "..");
const destino = join(raiz, "public", "prototipo");

// Cambia exactamente una aparición; si el prototipo cambió y ya no aparece, falla el build.
function cambiar(html, buscado, nuevo, que) {
  const veces = html.split(buscado).length - 1;
  if (veces !== 1) {
    throw new Error(`copiar-prototipo: no se pudo ${que} (aparece ${veces} veces). Revisa prototype/index.html.`);
  }
  return html.replace(buscado, () => nuevo);
}

export function vaciarPrototipo(html) {
  // seed(): deja los tableros vacíos de cada persona y quita todo lo que les mete tareas.
  const inicio = "PEOPLE.forEach(function(p){s.boards[p.id]=board();});";
  const fin = "  return s;\n}\nfunction load(){";
  const a = html.indexOf(inicio);
  const b = html.indexOf(fin);
  if (a < 0 || b < a || html.indexOf(inicio, a + 1) >= 0) {
    throw new Error("copiar-prototipo: no se encontró el bloque de tareas de ejemplo en seed(). Revisa prototype/index.html.");
  }
  html = html.slice(0, a + inicio.length) + "\n" + html.slice(b);

  html = cambiar(html, "var KEY='tablero-pendientes-v10'", "var KEY='mi-dia-vacio-v1'", "cambiar la llave de guardado");
  html = cambiar(
    html,
    '<button type="button" id="resetBtn">',
    '<button type="button" id="resetBtn" style="display:none">',
    "ocultar «Restablecer ejemplo»",
  );
  return html;
}

mkdirSync(destino, { recursive: true });
const original = readFileSync(join(raiz, "prototype", "index.html"), "utf8");
writeFileSync(join(destino, "index.html"), vaciarPrototipo(original));
console.log("prototipo copiado vacío a public/prototipo/index.html");
