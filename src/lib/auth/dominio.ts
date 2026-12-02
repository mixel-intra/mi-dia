// Solo entra el equipo de intra: cuentas de Google del dominio intralabs.ai.
// Se revisa en tres lugares: Google (pantalla de consentimiento «Interna» del Workspace),
// el callback de inicio de sesión y el proxy en cada visita.

export const DOMINIO_PERMITIDO = "intralabs.ai";

export function esCorreoPermitido(correo: string | null | undefined): boolean {
  if (!correo) return false;
  const limpio = correo.trim().toLowerCase();
  const arroba = limpio.lastIndexOf("@");
  if (arroba <= 0) return false;
  return limpio.slice(arroba + 1) === DOMINIO_PERMITIDO;
}
