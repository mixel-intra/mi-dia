// Se ve sin sesión: Google la enlaza en la pantalla donde se da el permiso (docs/despliegue.md).
// Si cambia lo que se lee, se escribe o se guarda de un calendario, cambia también aquí.
export const metadata = { title: "Privacidad · Mi día" };

export default function Privacidad() {
  return (
    <main className="provisional texto">
      <h1>Privacidad en Mi día</h1>
      <p>Mi día es el tablero de pendientes del equipo de intra. Aquí está lo que hace con tu calendario cuando conectas una cuenta de Google.</p>

      <h2>Lo que ve</h2>
      <p>Tu lista de calendarios y sus eventos. De cada uno usa lo que trae: título, horario, lugar, descripción, invitados y sus respuestas, archivos, avisos y videollamada, para mostrarte tus juntas completas y avisarte si algo choca. Solo tú las ves. A tu equipo solo le dice «En junta» o «Ocupado» y hasta qué hora, nunca de qué es ni con quién.</p>
      <p>Hay una excepción: una cita en la que alguien del equipo invita a otra persona del equipo. A cada invitado le llega en su chat con quien la hizo, con el título y la hora, que ya tiene en su propio calendario.</p>

      <h2>Lo que cambia</h2>
      <p>Solo los eventos que crea cuando apartas tiempo para un pendiente. Llevan el título del pendiente y se guardan como privados. Tus demás eventos no los edita ni los borra.</p>

      <h2>Lo que guarda</h2>
      <p>El correo de la cuenta que conectaste, el permiso que te dio Google, cifrado, y qué evento corresponde a cada rato que apartaste. Tus juntas no se guardan: se leen de Google cada vez. De las citas entre gente del equipo se guardan el título y el horario, para la tarjeta del chat; no los invitados de fuera ni la descripción. De tu calendario principal se guardan solo las horas ocupadas de hoy, sin título, para decirle a tu equipo cuándo estás en junta; se sustituyen cada vez que se leen. Qué calendarios ocultaste se queda en tu navegador.</p>

      <h2>Con quién lo comparte</h2>
      <p>Con nadie. No se vende, no se usa para publicidad ni para entrenar inteligencia artificial. Pasa por los servidores donde funciona Mi día (Vercel y Supabase), que trabajan por cuenta de intra.</p>
      <p>
        El uso que Mi día hace de la información que recibe de las API de Google cumple con la{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Política de Datos del Usuario de los Servicios de las API de Google</a>, incluidos los requisitos de uso limitado.
      </p>

      <h2>Cómo quitarlo</h2>
      <p>
        En Mi día, en Configuración → Calendario → Quitar. Se borran la cuenta y su permiso. El permiso también se puede quitar desde <a href="https://myaccount.google.com/permissions">tu cuenta de Google</a>. Lo que ya apartaste se queda en tu calendario.
      </p>

      <h2>Quién responde</h2>
      <p>
        intra. Sus datos de contacto y cómo ejercer tus derechos están en su <a href="https://intralabs.ai/privacidad">Aviso de privacidad</a>.
      </p>
      <p className="sesion">Última actualización: 1 de enero de 2027</p>
    </main>
  );
}
