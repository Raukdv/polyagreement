import type { LegalContent } from "./types";

export const es: LegalContent = {
  updatedLabel: "Última actualización",
  updated: "26 de diciembre de 2026",
  tocLabel: "En esta página",
  linkLabels: { privacy: "Política de privacidad", terms: "Términos de uso", guide: "Guía" },
  privacy: {
    metaTitle: "Política de privacidad",
    title: "Política de privacidad",
    intro:
      "Qué datos guarda PolyAgreement, para qué los usa, quién más los ve y cómo puedes consultarlos, corregirlos o borrarlos. La escribimos en lenguaje claro; si algo no se entiende, escríbenos a {email}.",
    sections: [
      {
        id: "responsable",
        title: "Quién es responsable",
        paragraphs: [
          "PolyAgreement es un proyecto independiente creado y operado por Raúl Díaz, desarrollador independiente con residencia en Venezuela. Él es el único responsable de la aplicación y de los datos que se tratan en ella. Contacto: {email}.",
          "La aplicación se publica en el subdominio poly.lngeneralservices.com, que LN General Services presta de forma gratuita. LN General Services no participa en PolyAgreement, no opera la aplicación, no tiene acceso a sus datos y no es responsable de ella.",
        ],
      },
      {
        id: "datos",
        title: "Qué datos guardamos",
        items: [
          "Tu cuenta: nombre, apellido, correo, idioma, el avatar que elijas (uno de los animalitos de la app o, si lo eliges, una foto que subas o tu foto de Google) y la fecha en que aceptaste estos textos. La contraseña la guarda nuestro proveedor de inicio de sesión cifrada de forma que nadie puede leerla.",
          "Si entras con Google: Google nos envía tu nombre, tu correo y tu foto de perfil. Usamos el nombre y el correo para crear tu cuenta. La foto solo se usa si eliges «Usar mi foto de Google» en Perfil: entonces guardamos una copia pequeña en el almacenamiento de Supabase, con un enlace difícil de adivinar que la app solo muestra a las personas de tus espacios. Puedes quitarla cuando quieras y se borra.",
          "Si subes una foto en Perfil: tu navegador la recorta y la reduce a un cuadrado pequeño (256 × 256 píxeles) antes de enviarla, así que no recibimos el archivo original ni sus datos internos (como la ubicación o la cámara). Guardamos ese cuadrado en el almacenamiento de Supabase, con un enlace difícil de adivinar que la app solo muestra a las personas de tus espacios. Puedes cambiarla o quitarla cuando quieras y se borra.",
          "Si activas los avisos en un dispositivo: la dirección de envío que tu navegador crea para ese dispositivo y sus claves de cifrado. Solo sirven para hacerte llegar los avisos. Cada aviso dice solo de qué se trata (por ejemplo, «Te proponen un cambio en un acuerdo»), sin nombres de personas, espacios ni acuerdos, porque puede verse con la pantalla bloqueada. Puedes desactivarlos en Perfil; también se desactivan en ese dispositivo al cerrar sesión. Si el servicio de avisos nos indica que un dispositivo ya no existe, borramos sus datos.",
          "Lo que escribes: espacios, acuerdos, notas (compartidas o privadas), valores, vínculos entre personas, enlaces entre acuerdos, palabras de seguridad, propuestas de cambio y votos, respuestas y comentarios de los repasos de acuerdos, recordatorios e invitaciones (incluido el correo de la persona invitada).",
          "Personas externas: el nombre o alias, la nota y el vínculo que anotes de personas que no usan la app.",
          "Datos técnicos: las cookies necesarias (sesión e idioma), los registros técnicos de nuestros proveedores (por ejemplo, dirección IP y navegador, para seguridad y para que el servicio funcione) y estadísticas de uso sin cookies (páginas visitadas, país aproximado y tipo de dispositivo, sin identificarte; quitamos de las direcciones los códigos de invitación y los identificadores).",
        ],
      },
      {
        id: "sensibles",
        title: "Datos íntimos o de salud",
        paragraphs: [
          "Tus acuerdos pueden incluir información muy personal: sobre tu vida sexual, tu salud (por ejemplo, pruebas de ITS) o la forma de tus relaciones. Escribirla es opcional: guarda solo lo que quieras.",
          "Al crear tu cuenta das tu consentimiento explícito para que guardemos esa información con un único fin: mostrártela a ti y a las personas con las que decidas compartirla dentro de la app. Puedes retirar ese consentimiento cuando quieras borrando ese contenido o tu cuenta.",
        ],
      },
      {
        id: "usos",
        title: "Para qué los usamos",
        items: [
          "Para que la app funcione: tu cuenta, tus espacios y acuerdos, los avisos (en la app y, si los activas, en tu dispositivo) y los correos que la app necesita enviar (confirmar tu cuenta, recuperar la contraseña, cambiar el correo y los recordatorios que actives). Es necesario para darte el servicio.",
          "Para guardar los datos íntimos o de salud que escribas: con tu consentimiento explícito.",
          "Para las funciones con IA (revisar los acuerdos, comparar valores y preparar una conversación): solo cuando alguien del espacio las usa. Ver «Funciones con IA» más abajo.",
          "Para mantener la app segura y saber qué páginas se usan, con estadísticas agregadas: es nuestro interés legítimo en que el servicio funcione bien.",
        ],
        after: [
          "No vendemos tus datos, no mostramos publicidad, no creamos perfiles para terceros y no usamos tu contenido para entrenar modelos de inteligencia artificial.",
        ],
      },
      {
        id: "quien-ve",
        title: "Quién más ve tus datos",
        items: [
          "Las personas de tus espacios, según la visibilidad de cada acuerdo. Tus notas privadas solo las ves tú. Las personas externas no ven nada: no usan la app.",
          "Nuestros proveedores, solo en la medida necesaria para prestar el servicio: Supabase (base de datos, inicio de sesión y, si usas una foto de perfil, el almacenamiento de su copia), Vercel (alojamiento y estadísticas sin cookies), Resend (envío de correos), Groq (funciones con IA, solo cuando se usan), Google (si eliges entrar con Google) y el servicio de avisos de tu navegador o de tu teléfono (por ejemplo, el de Google, Apple, Microsoft o Mozilla), si activas los avisos: recibe cada aviso cifrado, sin poder leerlo, y lo entrega a tu dispositivo.",
          "El responsable, cuando haga falta mantener la base de datos o resolver un problema que pidas. No lee tu contenido fuera de esos casos.",
          "Las autoridades, solo si la ley lo exige.",
        ],
      },
      {
        id: "ia",
        title: "Funciones con IA",
        paragraphs: [
          "Si alguien del espacio usa una función con IA (revisar los acuerdos, comparar valores o preparar una conversación), el título, la categoría, los detalles y «Qué necesito y cómo» de los acuerdos que esa persona puede ver (y, si hay una propuesta de cambio, el texto propuesto) se envían a Groq para generar sugerencias. En «Comparar valores» también se envían la postura de cada persona sobre los principios y su comentario, sin nombres (cada persona va como A, B, C…). No enviamos nombres de cuenta ni correos, pero los textos llevan lo que hayan escrito en ellos. El resultado solo lo ve quien lo pidió y se borra a los 90 días. Si nadie del espacio usa estas funciones, nada de ese espacio se envía a Groq.",
        ],
      },
      {
        id: "transferencias",
        title: "Dónde se guardan",
        paragraphs: [
          "Nuestros proveedores guardan y procesan los datos en Estados Unidos (la base de datos está en la región us-east-2 de Supabase) y, en el caso de Vercel, en su red global. Al aceptar esta política das tu consentimiento para esa transferencia. Elegimos proveedores conocidos que cifran la información mientras viaja y tienen sus propias políticas de privacidad y seguridad.",
        ],
      },
      {
        id: "plazos",
        title: "Cuánto tiempo los guardamos",
        items: [
          "Mientras tengas tu cuenta. Si la eliminas desde Perfil, se borra en ese momento de la base de datos, junto con lo que escribiste, la copia de tu foto, si la usabas, y los dispositivos en los que activaste avisos.",
          "Los avisos se borran solos: los leídos a los 30 días y los demás a los 90. Los resultados de las funciones con IA se borran a los 90 días.",
          "Las invitaciones vencen a los 7 días.",
          "Los proveedores pueden conservar copias de seguridad o registros técnicos por un tiempo limitado, según sus propias políticas.",
        ],
      },
      {
        id: "derechos",
        title: "Tus derechos",
        items: [
          "Ver y corregir tus datos: desde Perfil, o escribiéndonos.",
          "Borrarlos: con «Eliminar mi cuenta» en Perfil, o escribiéndonos.",
          "Llevártelos: con «Descargar mis datos» en Perfil obtienes una copia de lo que escribiste, en un archivo JSON, y cada espacio se puede descargar en PDF; si necesitas algo más, escríbenos.",
          "Retirar tu consentimiento u oponerte a un uso: borrando ese contenido o tu cuenta, o escribiéndonos.",
        ],
        after: [
          "Escríbenos a {email}. Respondemos en un plazo máximo de 20 días hábiles. Si crees que no atendimos bien tu pedido, puedes acudir a la autoridad de protección de datos o a los tribunales de tu país.",
        ],
      },
      {
        id: "externas",
        title: "Si alguien te mencionó en la app",
        paragraphs: [
          "Las personas pueden anotar el nombre o alias de alguien que no usa la app (una persona externa). Pedimos usar alias y no escribir datos de salud ni detalles íntimos de quien no dio su permiso. Si crees que te mencionaron y quieres que se borre, escríbenos a {email}.",
        ],
      },
      {
        id: "edad",
        title: "Edad mínima",
        paragraphs: [
          "PolyAgreement es solo para mayores de 18 años. Si sabemos que una cuenta es de una persona menor, la eliminamos.",
        ],
      },
      {
        id: "seguridad",
        title: "Seguridad",
        paragraphs: [
          "Las conexiones van cifradas (HTTPS), las contraseñas se guardan cifradas y la base de datos aplica permisos por fila: cada persona solo puede leer lo que le corresponde. Ningún sistema es infalible; si un incidente afectara tus datos, te avisaremos.",
        ],
      },
      {
        id: "cookies",
        title: "Cookies",
        paragraphs: [
          "Solo usamos las cookies necesarias: la de tu sesión y la que recuerda tu idioma. No usamos cookies de seguimiento ni de publicidad, y las estadísticas funcionan sin cookies.",
          "En tu dispositivo también guardamos, sin cookies, tu elección de tema (claro, oscuro o según el sistema) y una página «Sin conexión» que se muestra cuando no hay internet. No guardamos ahí tus acuerdos ni otros datos personales.",
        ],
      },
      {
        id: "google",
        title: "Datos que recibimos de Google",
        paragraphs: [
          "Si entras con Google, pedimos solo los permisos básicos (openid, email y profile): tu nombre, tu correo y tu foto de perfil. Los usamos únicamente para crear tu cuenta, iniciar sesión y, si lo eliges, mostrar tu foto; no los compartimos, no los vendemos, no los usamos para publicidad ni para entrenar modelos de IA. El uso y la transferencia de la información recibida de las API de Google cumplen la Política de datos de usuario de los servicios de API de Google, incluidos sus requisitos de uso limitado. Puedes quitar el acceso de PolyAgreement desde la configuración de seguridad de tu cuenta de Google.",
        ],
      },
      {
        id: "cambios",
        title: "Cambios en esta política",
        paragraphs: [
          "Si cambiamos algo importante, lo avisaremos en la app y, si hace falta, te pediremos aceptarla de nuevo. La fecha de la última actualización está arriba. Consulta también los {terms}.",
        ],
      },
    ],
  },
  terms: {
    metaTitle: "Términos de uso",
    title: "Términos de uso",
    intro:
      "Las reglas para usar PolyAgreement. Al crear una cuenta, o al aceptarlos cuando la app te lo pide, aceptas estos términos y la {privacy}.",
    sections: [
      {
        id: "quien",
        title: "Quién ofrece el servicio",
        paragraphs: [
          "PolyAgreement es un proyecto independiente de Raúl Díaz, desarrollador independiente con residencia en Venezuela, único responsable de la aplicación. Contacto: {email}.",
          "LN General Services solo presta gratuitamente el subdominio poly.lngeneralservices.com. No participa en PolyAgreement, no la opera y no responde por ella.",
        ],
      },
      {
        id: "edad",
        title: "Quién puede usarla",
        paragraphs: [
          "Personas mayores de 18 años. Si sabemos que una cuenta es de una persona menor, la eliminamos.",
        ],
      },
      {
        id: "que-es",
        title: "Qué es y qué no es PolyAgreement",
        paragraphs: [
          "Es una herramienta para escribir, ordenar y revisar acuerdos entre personas: de pareja, de amistad, de familia, de convivencia o de trabajo.",
          "No es asesoría legal, psicológica ni médica, y no sustituye una terapia. Los acuerdos que escribas aquí no son contratos legales: para obligaciones legales o económicas usen un contrato y, si hace falta, asesoramiento profesional (más en la {guide}).",
        ],
      },
      {
        id: "cuenta",
        title: "Tu cuenta",
        paragraphs: [
          "Usa datos verdaderos y cuida tu contraseña. Eres responsable de lo que se haga desde tu cuenta. Si crees que alguien entró sin permiso, cambia la contraseña y escríbenos.",
        ],
      },
      {
        id: "contenido",
        title: "Tu contenido",
        items: [
          "Lo que escribes es tuyo. Nos das permiso solo para guardarlo y mostrarlo a las personas con las que lo compartes, y para lo que explica la {privacy}.",
          "Eres responsable de lo que escribes y de tener permiso para mencionar a otras personas. Con las personas externas, usa alias y no anotes datos de salud ni detalles íntimos sin su permiso.",
          "Si eliminas tu cuenta, se borra lo que escribiste, también en los espacios de otras personas.",
        ],
      },
      {
        id: "uso",
        title: "Uso aceptable",
        paragraphs: [
          "No uses PolyAgreement para acosar, amenazar, presionar o controlar a nadie, para publicar contenido ilegal, para subir como foto de perfil imágenes de otras personas sin su permiso o con contenido sexual o violento, para intentar ver datos de otras personas ni para dañar o sobrecargar el servicio. Un acuerdo nunca obliga a nadie: si alguien cambia de opinión, se vuelve a hablar.",
        ],
      },
      {
        id: "ia",
        title: "Funciones con IA",
        paragraphs: [
          "Las funciones con IA son automáticas y pueden equivocarse. Úsalas como sugerencia, no como consejo profesional.",
        ],
      },
      {
        id: "servicio",
        title: "Servicio gratuito y sin garantías",
        paragraphs: [
          "PolyAgreement es gratuito y se ofrece «tal cual». Hacemos lo posible para que funcione bien y para no perder datos, pero no podemos garantizar que esté siempre disponible ni libre de errores. Podemos cambiar o dejar de ofrecer funciones. Si el servicio fuera a cerrar, lo avisaremos con tiempo para que puedas descargar tus espacios en PDF.",
        ],
      },
      {
        id: "responsabilidad",
        title: "Responsabilidad",
        paragraphs: [
          "En la medida en que la ley lo permita, el responsable de PolyAgreement no responde por daños indirectos, por la pérdida de datos ni por las decisiones que las personas tomen a partir de sus acuerdos. Nada de estos términos limita los derechos que la ley de tu país no permite excluir.",
        ],
      },
      {
        id: "baja",
        title: "Baja y suspensión",
        paragraphs: [
          "Puedes eliminar tu cuenta cuando quieras desde Perfil. Podemos suspender o eliminar cuentas que incumplan estos términos, y lo avisaremos cuando sea posible.",
        ],
      },
      {
        id: "cambios",
        title: "Cambios",
        paragraphs: [
          "Si cambiamos estos términos de forma importante, lo avisaremos en la app y, si hace falta, te pediremos aceptarlos de nuevo.",
        ],
      },
      {
        id: "ley",
        title: "Ley aplicable",
        paragraphs: [
          "Estos términos se rigen por las leyes de la República Bolivariana de Venezuela, sin quitarte las protecciones que te dé la ley del país donde vives.",
        ],
      },
      {
        id: "contacto",
        title: "Contacto",
        paragraphs: ["Para cualquier duda o pedido: {email}."],
      },
    ],
  },
};
