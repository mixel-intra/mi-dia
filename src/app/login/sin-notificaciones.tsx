"use client";

// Sin sesión, este equipo no debe seguir recibiendo lo de quien salió. Al volver a entrar, la app
// las prende otra vez sola si estaban prendidas (useNotificaciones).

import { useEffect } from "react";

export function SinNotificaciones() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .getRegistration()
      .then((r) => r?.pushManager?.getSubscription())
      .then((s) => s?.unsubscribe())
      .catch(() => undefined);
  }, []);
  return null;
}
