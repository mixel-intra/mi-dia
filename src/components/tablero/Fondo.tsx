"use client";

// La foto detrás de todo (paquete 2, puntos 2 a 4): un lugar por día, con la luz de la hora.
// En el home se ve nítida; dentro del tablero la tapa una segunda capa ya suave (una copia
// chica de la misma foto, desenfocada), que aparece con un fundido. Mientras la foto carga se
// ve el cielo de siempre.

import { useEffect, useState } from "react";
import { archivoDeFoto, LUGARES, type ParteDelDia } from "@/lib/tablero/bienvenida";
import { useEnNavegador, useMedio } from "./useGuardado";

interface Props {
  /** Cuál de los tres lugares toca hoy. */
  indice: number;
  /** Mañana, tarde o noche; `null` mientras no se sabe la hora (servidor). */
  parte: ParteDelDia | null;
  /** En el home la foto va nítida. */
  nitida: boolean;
}

const ANGOSTA = "(max-width: 759px)";
const OSCURO = "(prefers-color-scheme: dark)";

export function Fondo({ indice, parte, nitida }: Props) {
  const enNavegador = useEnNavegador();
  const vertical = useMedio(ANGOSTA);
  const oscuro = useMedio(OSCURO);
  // Con el tema oscuro va la foto de noche a cualquier hora: es la que tiene texto claro encima.
  const luz: ParteDelDia | null = parte === null ? null : oscuro ? "noche" : parte;
  const lugar = LUGARES[indice] ?? LUGARES[0];
  const archivo = enNavegador && luz ? archivoDeFoto(lugar, luz, vertical) : null;

  // La que se ve y la que viene: la nueva se carga aparte y entra con un fundido.
  const [vista, setVista] = useState<string | null>(null);
  const [cambiando, setCambiando] = useState(false);
  useEffect(() => {
    if (!archivo || archivo === vista) return;
    let vigente = true;
    const img = new Image();
    const poner = () => {
      if (!vigente) return;
      if (vista === null) {
        setVista(archivo);
        return;
      }
      setCambiando(true);
      window.setTimeout(() => {
        if (!vigente) return;
        setVista(archivo);
        setCambiando(false);
      }, 320);
    };
    img.onload = poner;
    img.onerror = poner;
    img.src = `/fondos/${archivo}`;
    return () => {
      vigente = false;
    };
  }, [archivo, vista]);

  return (
    <div className={`vista${vista && !cambiando ? " lista" : ""}${nitida ? " nitida" : ""}`} data-lugar={lugar} aria-hidden="true">
      {vista ? (
        <>
          <i className="sc" style={{ backgroundImage: `url("/fondos/${vista}")` }} />
          <i className="sc sc-soft" style={{ backgroundImage: `url("/fondos/suave/${vista}")` }} />
        </>
      ) : null}
    </div>
  );
}
