import "server-only";

// Manda las notificaciones que dejó pendientes lo que se acaba de hacer (docs/02, sección 42).
// Va después de responder: quien escribe no espera. Si algo falla, el aviso sigue dentro de la app.

import { after } from "next/server";
import { sendNotification, WebPushError } from "web-push";
import type { Sesion } from "@/lib/tablero/nucleo";
import { llaves } from "./llave";
import { esEquipoValido, redactar, type PorMandar } from "./notificacion";

const UN_DIA = 24 * 60 * 60;

/** Hace la operación y, si salió bien, manda lo que haya provocado. */
export async function conNotificaciones<T>(sesion: Sesion, operacion: (s: Sesion) => Promise<T>): Promise<T> {
  const r = await operacion(sesion);
  if (llaves()) after(() => mandarPendientes(sesion).catch((e) => console.error("No se mandaron las notificaciones", e)));
  return r;
}

async function mandarPendientes({ supabase }: Sesion): Promise<void> {
  const firma = llaves();
  if (!firma) return;
  const { data, error } = await supabase.rpc("recoger_notificaciones");
  if (error) throw error;
  await mandar(firma, (data ?? []) as PorMandar[], async (endpoint) => void (await supabase.rpc("olvidar_equipo", { p_endpoint: endpoint })));
}

/** Lo que dijo un robot. Sin sesión no se olvida un equipo que ya no existe: lo hace la siguiente persona que escriba. */
export function avisarDeRobot(lista: PorMandar[]): void {
  const firma = llaves();
  if (firma && lista.length) after(() => mandar(firma, lista, async () => undefined));
}

async function mandar(firma: NonNullable<ReturnType<typeof llaves>>, lista: PorMandar[], olvidar: (endpoint: string) => Promise<void>): Promise<void> {
  await Promise.all(
    lista.filter(esEquipoValido).map(async (p) => {
      try {
        await sendNotification({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }, JSON.stringify(redactar(p)), {
          vapidDetails: { subject: "https://midia.intralabs.ai", publicKey: firma.publica, privateKey: firma.privada },
          TTL: UN_DIA,
          urgency: "high",
          timeout: 8000,
        });
      } catch (e) {
        const estado = e instanceof WebPushError ? e.statusCode : 0;
        // Ese equipo ya no existe o quitó el permiso.
        if (estado === 404 || estado === 410) await olvidar(p.endpoint);
        // La dirección del equipo no va al registro.
        else console.error("Una notificación no salió", new URL(p.endpoint).hostname, estado || (e as Error).name);
      }
    }),
  );
}
