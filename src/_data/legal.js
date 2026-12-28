// Textos legales de la web anterior, con los proveedores actuales (GitHub Pages y Formspree).
// Deben revisarlos la asesoría legal antes de publicar (ver informe de la fase 1).
import fs from "node:fs";
const sitio = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8"));
const L = sitio.legal;
const correo = `<a href="mailto:${sitio.correo}">${sitio.correo}</a>`;
// Si falta el NIF, la frase se escribe sin él (la construcción de producción falla antes de publicar).
const titular = `${L.titular}${L.nif ? `, con NIF ${L.nif}` : ""}${L.domicilio ? ` y domicilio en ${L.domicilio}` : ""}`;

export default {
  aviso: [
    ["Quién es el titular de esta web", `<p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico, te informamos de que esta web, estorkia.com, es de ${titular}.</p><p>Puedes escribirnos a ${correo}.</p>`],
    ["Para qué sirve esta web", "<p>Esta web informa sobre los servicios de Estorkia, consultoría de subvenciones para pymes y autónomos, y permite pedir un estudio de ayudas. La información sobre ayudas es orientativa: las condiciones de cada ayuda dependen de su convocatoria oficial.</p>"],
    ["Uso de la web", "<p>Al usar esta web te comprometes a hacerlo de forma lícita y a no dañar su funcionamiento. No nos hacemos responsables del mal uso que se haga de sus contenidos ni de los daños que puedan derivarse de interrupciones técnicas ajenas a nosotros.</p>"],
    ["Propiedad intelectual", "<p>Los textos, el logotipo, el sello, las ilustraciones y el diseño de esta web son de Estorkia o se usan con permiso. No puedes copiarlos ni reutilizarlos sin nuestra autorización por escrito.</p>"],
    ["Enlaces a otras webs", "<p>Si enlazamos a otras webs, lo hacemos para darte información útil. No controlamos su contenido y no respondemos de él.</p>"],
    ["Ley aplicable", "<p>Este aviso legal se rige por la ley española. Para cualquier conflicto, las partes se someten a los juzgados y tribunales de Vitoria-Gasteiz, salvo que la ley disponga otra cosa.</p>"],
  ],
  privacidad: [
    ["Quién trata tus datos", `<p>El responsable del tratamiento es ${titular}. Contacto: ${correo}.</p>`],
    ["Qué datos tratamos", "<p>Los que nos das en los formularios o cuando nos escribes: nombre, teléfono, qué quieres hacer, cuándo prefieres que te llamemos, las respuestas del test si lo has hecho y, si quieres darlos, empresa, correo, municipio y lo que nos cuentes de tu proyecto. Si pides un aviso, tu correo y la ayuda que te interesa.</p>"],
    ["Para qué los usamos", "<p>Para responder a tu consulta, llamarte cuando nos lo has pedido y preparar el estudio de ayudas que nos pides. Si después nos encargas el trabajo, para gestionar tu expediente. Si pides que te avisemos cuando abra una ayuda o cuando haya novedades en el calendario, usamos tu correo solo para eso. No los usamos para enviarte publicidad.</p>"],
    ["Por qué podemos usarlos", "<p>Porque nos das tu consentimiento al enviar el formulario y, si nos encargas el trabajo, porque es necesario para cumplir el encargo. Los avisos por correo solo se envían si marcas su casilla, y puedes retirar ese permiso cuando quieras escribiéndonos.</p>"],
    ["Cuánto tiempo los guardamos", "<p>Mientras tratemos tu consulta y, si no nos encargas el trabajo, como máximo un año. Los correos de los avisos, hasta que te avisemos o nos pidas borrarlos. Si nos lo encargas, durante el encargo y los plazos que exige la ley.</p>"],
    ["Con quién los compartimos", "<p>No vendemos tus datos. Para atenderte usamos tres proveedores que actúan como encargados del tratamiento:</p><ul><li><strong>GitHub, Inc.</strong>: aloja esta web.</li><li><strong>Formspree, Inc.</strong>: recibe los formularios que envías desde la web y nos los reenvía por correo.</li><li><strong>Google Ireland Limited</strong> (Google Workspace): nos da el correo profesional, así que guarda los mensajes que nos envías o que te enviamos.</li></ul><p>Algunos de sus servidores pueden estar fuera de la Unión Europea; esas transferencias se amparan en las cláusulas contractuales tipo aprobadas por la Comisión Europea y, en su caso, en el Marco de Privacidad de Datos UE-EE. UU. Si nos encargas el trabajo, presentaremos tu información a la administración que convoca la ayuda.</p>"],
    ["Tus derechos", `<p>Puedes pedirnos acceder a tus datos, corregirlos, borrarlos, limitar su uso, oponerte a él o llevártelos a otro sitio. Escríbenos a ${correo}. Si crees que no los tratamos bien, puedes reclamar ante la Agencia Española de Protección de Datos.</p>`],
  ],
  cookies: [
    ["Qué cookies usamos", "<p>Ninguna de análisis ni de publicidad. Esta web no instala cookies propias para seguirte.</p>"],
    ["Qué se guarda en tu navegador", "<p>Si haces el test, usas «¿Llego a tiempo?» o envías el formulario de estudio, tu navegador guarda tus respuestas y un código de envío solo mientras tienes la web abierta (almacenamiento de sesión), para pasarlos al formulario. Se borran al cerrar la pestaña y no nos llegan salvo que envíes el formulario.</p>"],
    ["Qué se carga de terceros", "<p>Las tipografías y las imágenes se sirven desde el propio dominio. Cuando envías un formulario, tus datos van a Formspree, que nos los reenvía.</p>"],
    ["Si en el futuro añadimos cookies", "<p>Si algún día añadimos cookies que no sean técnicas, por ejemplo para medir visitas, te pediremos permiso antes y actualizaremos esta página.</p>"],
    ["Cómo borrar las cookies", "<p>Puedes ver y borrar las cookies y los datos guardados desde la configuración de tu navegador.</p>"],
  ],
};
