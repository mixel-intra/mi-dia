"use client";

import dynamic from "next/dynamic";

// Se pinta solo en el navegador: los datos de ejemplo se cuentan desde el «hoy» del navegador,
// que en las pruebas es una hora simulada (page.clock de Playwright).
const TableroDePrueba = dynamic(() => import("./tablero-de-prueba"), { ssr: false });

export function PruebaTablero() {
  return <TableroDePrueba />;
}
