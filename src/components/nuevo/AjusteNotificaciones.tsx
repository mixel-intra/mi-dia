"use client";

// Notificaciones en el menú de mi foto: prenderlas aquí y, si quiero, en qué días y horas (docs/02,
// secciones 42 y 43).

import { alternarDia, DIAS_SEMANA, esHorario, HORARIO_INICIAL, type Horario } from "@/lib/notificaciones/horario";
import type { Notificaciones } from "../tablero/useNotificaciones";

export function AjusteNotificaciones({ estado, alternar, horario, ponerHorario }: Notificaciones) {
  if (!estado) return null;
  const hora = (cual: "desde" | "hasta", nombre: string, h: Horario) => (
    <input
      type="time"
      aria-label={nombre}
      defaultValue={h[cual]}
      onChange={(e) => {
        const nuevo = { ...h, [cual]: e.target.value };
        if (esHorario(nuevo)) ponerHorario(nuevo);
      }}
      onClick={(e) => {
        try {
          e.currentTarget.showPicker();
        } catch {
          // Sin selector en este navegador: se escribe.
        }
      }}
      // A medio escribir no hay hora; al salir vuelve la que quedó.
      onBlur={(e) => {
        e.target.value = h[cual];
      }}
    />
  );
  return (
    <>
      <div className="n-anima">
        <span>
          <span id="n-notif">Notificaciones</span>
          {estado === "bloqueadas" ? <small>Bloqueadas en los ajustes</small> : null}
          {estado === "instalar" ? <small>Agrega Mi día a tu pantalla de inicio</small> : null}
        </span>
        {estado === "si" || estado === "no" ? (
          <button type="button" className="n-sw" role="switch" aria-checked={estado === "si"} aria-labelledby="n-notif" onClick={alternar} />
        ) : null}
      </div>
      {estado === "si" && horario !== undefined ? (
        <>
          <div className="n-anima">
            <span id="n-horario">Solo en mi horario</span>
            <button type="button" className="n-sw" role="switch" aria-checked={horario !== null} aria-labelledby="n-horario" onClick={() => ponerHorario(horario ? null : HORARIO_INICIAL)} />
          </div>
          {horario ? (
            <div className="n-hora">
              <div className="n-dias" role="group" aria-label="Días">
                {DIAS_SEMANA.map(({ d, letra, nombre }) => (
                  <button key={d} type="button" aria-label={nombre} aria-pressed={horario.dias.includes(d)} onClick={() => ponerHorario(alternarDia(horario, d))}>
                    {letra}
                  </button>
                ))}
              </div>
              <div className="n-horas">
                {hora("desde", "Desde", horario)}a{hora("hasta", "Hasta", horario)}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}
