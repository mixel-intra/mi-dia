// Casos de «hoy» de docs/02-reglas-de-negocio.md, sección 0. Los corren dos pruebas:
// src/lib/tiempo/tiempo.test.ts (la app) y supabase/pruebas/hoy.test.ts (la base,
// public.dia_local). Si un caso cambia, cambia para las dos.
//
// Mérida no tiene horario de verano: siempre UTC−6. El 30 nov 2026 es lunes.

export type CasoDiaLocal = { caso: string; zona: string; instante: string; dia: string };

export const CASOS_DIA_LOCAL: CasoDiaLocal[] = [
  {
    caso: "Mérida, lunes 23:30: sigue siendo lunes aunque en UTC ya sea martes",
    zona: "America/Merida",
    instante: "2026-12-01T05:30:00Z",
    dia: "2026-11-30",
  },
  {
    caso: "Mérida, lunes 23:59: lunes",
    zona: "America/Merida",
    instante: "2026-12-01T05:59:00Z",
    dia: "2026-11-30",
  },
  {
    caso: "Mérida, martes 0:00: martes",
    zona: "America/Merida",
    instante: "2026-12-01T06:00:00Z",
    dia: "2026-12-01",
  },
  {
    caso: "Mérida, lunes 18:00 (medianoche en UTC): lunes",
    zona: "America/Merida",
    instante: "2026-12-01T00:00:00Z",
    dia: "2026-11-30",
  },
  {
    caso: "El mismo instante en Tijuana (UTC−8) todavía es lunes",
    zona: "America/Tijuana",
    instante: "2026-12-01T07:30:00Z",
    dia: "2026-11-30",
  },
  {
    caso: "El mismo instante en Mérida ya es martes",
    zona: "America/Merida",
    instante: "2026-12-01T07:30:00Z",
    dia: "2026-12-01",
  },
];
