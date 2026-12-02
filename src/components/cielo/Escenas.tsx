// Las ilustraciones de los rituales (06, «Ilustraciones de los rituales»; 07, «Empezar y cerrar
// el día»). Port de prototype/src/body.html (#plan .scene y #closeDay .scene).
//
// Se animan al abrirse el diálogo que las contiene (`dialog[open]`): la Fase 6 las pone arriba
// de «Empezar mi día» y «Cerrar mi día». Mientras, se ven en /prueba/escenas.

import "./escenas.css";

/** Amanecer: cielo de azul a durazno, sol con resplandor que sube, dos nubes, tres pájaros, dos lomas. */
export function EscenaAmanecer() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 440 190" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="escena-cielo-dia" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9d3f0" />
            <stop offset="1" stopColor="#f7ead8" />
          </linearGradient>
          <linearGradient id="escena-cielo-alba" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#34426f" />
            <stop offset=".62" stopColor="#c48689" />
            <stop offset="1" stopColor="#f2ae76" />
          </linearGradient>
          <radialGradient id="escena-brillo-sol">
            <stop offset="0" stopColor="#ffd684" stopOpacity=".95" />
            <stop offset="1" stopColor="#ffd684" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="440" height="190" fill="url(#escena-cielo-dia)" />
        <rect className="dawn" width="440" height="190" fill="url(#escena-cielo-alba)" />
        <g className="sun">
          <circle cx="220" cy="112" r="78" fill="url(#escena-brillo-sol)" />
          <circle cx="220" cy="112" r="25" fill="#ffb84d" />
        </g>
        <g className="clouds" fill="#fff" opacity=".75">
          <ellipse cx="92" cy="56" rx="34" ry="9" />
          <ellipse cx="118" cy="50" rx="22" ry="8" />
          <ellipse cx="344" cy="76" rx="30" ry="8" />
          <ellipse cx="366" cy="70" rx="18" ry="7" />
        </g>
        <g fill="none" stroke="#39445f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <g className="b1">
            <path className="wing" d="M0 0q5-6 10 0q5-6 10 0" />
          </g>
          <g className="b2">
            <path className="wing" d="M0 0q4-5 8 0q4-5 8 0" />
          </g>
          <g className="b3">
            <path className="wing" d="M0 0q4-5 8 0q4-5 8 0" />
          </g>
        </g>
        <path d="M0 150C70 122 132 128 204 146S342 128 440 150V190H0Z" fill="#9fb4ca" />
        <path d="M0 168C92 146 172 156 252 166S382 150 440 164V190H0Z" fill="#7189a5" />
      </svg>
    </div>
  );
}

/** Anochecer: cielo de marino a malva, luna creciente, seis estrellas que parpadean, dos lomas oscuras. */
export function EscenaAnochecer() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 440 190" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="escena-cielo-ocaso" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b244f" />
            <stop offset=".62" stopColor="#584a82" />
            <stop offset="1" stopColor="#d28a6d" />
          </linearGradient>
          <linearGradient id="escena-cielo-tarde" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a8c5ea" />
            <stop offset="1" stopColor="#f5d8b4" />
          </linearGradient>
        </defs>
        <rect width="440" height="190" fill="url(#escena-cielo-ocaso)" />
        <g fill="#fff">
          <circle className="st" cx="62" cy="38" r="1.7" />
          <circle className="st s2" cx="132" cy="70" r="1.3" />
          <circle className="st s3" cx="318" cy="34" r="1.6" />
          <circle className="st s4" cx="378" cy="82" r="1.3" />
          <circle className="st s5" cx="176" cy="26" r="1.2" />
          <circle className="st s6" cx="408" cy="44" r="1.5" />
        </g>
        <rect className="late" width="440" height="190" fill="url(#escena-cielo-tarde)" />
        <path className="moon" d="M238 46a31 31 0 1 0 27 46 25 25 0 0 1-27-46z" fill="#f6f1df" />
        <path d="M0 150C70 122 132 128 204 146S342 128 440 150V190H0Z" fill="#2c3562" />
        <path d="M0 168C92 146 172 156 252 166S382 150 440 164V190H0Z" fill="#1a2146" />
      </svg>
    </div>
  );
}
