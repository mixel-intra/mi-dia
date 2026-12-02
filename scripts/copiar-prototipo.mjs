// Copia el prototipo de Eyder (prototype/index.html) a public/prototipo/ antes de compilar,
// para servirlo en la raíz mientras se construye la versión con cuentas y base de datos.
// No se sube a git (public/prototipo/ está en .gitignore): la fuente es prototype/.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dirname, "..");
const destino = join(raiz, "public", "prototipo");
mkdirSync(destino, { recursive: true });
copyFileSync(join(raiz, "prototype", "index.html"), join(destino, "index.html"));
console.log("prototipo copiado a public/prototipo/index.html");
