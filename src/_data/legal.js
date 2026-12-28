// Textos legales de la web anterior, con los proveedores actuales (GitHub Pages y Formspree).
// Deben revisarlos la asesoría legal antes de publicar (ver informe de la fase 1).
import fs from "node:fs";
const sitio = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8"));
const L = sitio.legal;
const ADS = !!sitio.google_ads; // con Google Ads cambian la política de cookies y la de privacidad
// Fotos del calendario: autor y procedencia, de src/assets/img/calendario/creditos.json.
const CREDITOS = "src/assets/img/calendario/creditos.json";
const fotos = fs.existsSync(CREDITOS) ? Object.entries(JSON.parse(fs.readFileSync(CREDITOS, "utf8"))) : [];
const correo = `<a href="mailto:${sitio.correo}">${sitio.correo}</a>`;
// Si falta el NIF, la frase se escribe sin él (la construcción de producción falla antes de publicar).
const titular = `${L.titular}${L.nif ? `, con NIF ${L.nif}` : ""}${L.domicilio ? `${L.nif ? " y" : ", con"} domicilio en ${L.domicilio}` : ""}`;

export default {
  aviso: [
    ["Quién es el titular de esta web", `<p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico, te informamos de que esta web, estorkia.com, es de ${titular}.</p><p>Puedes escribirnos a ${correo}.</p>`],
    ["Para qué sirve esta web", "<p>Esta web informa sobre los servicios de Estorkia, consultoría de subvenciones para pymes y autónomos, y permite pedir un estudio de ayudas. La información sobre ayudas es orientativa: las condiciones de cada ayuda dependen de su convocatoria oficial.</p>"],
    ["Uso de la web", "<p>Al usar esta web te comprometes a hacerlo de forma lícita y a no dañar su funcionamiento. No nos hacemos responsables del mal uso que se haga de sus contenidos ni de los daños que puedan derivarse de interrupciones técnicas ajenas a nosotros.</p>"],
    ["Propiedad intelectual", "<p>Los textos, el logotipo, el sello, las ilustraciones y el diseño de esta web son de Estorkia o se usan con permiso. No puedes copiarlos ni reutilizarlos sin nuestra autorización por escrito.</p>"],
    ...(fotos.length ? [["Fotografías", `<p>Las fotografías de Vitoria-Gasteiz del calendario son de sus autores y se usan con las licencias de <a href="https://unsplash.com/license">Unsplash</a> y <a href="https://www.pexels.com/license/">Pexels</a>. Están recortadas para que quepan en cada hoja.</p><ul>${fotos.map(([mes, autor]) => `<li>${mes === "portada" ? "Cartel del calendario" : mes[0].toUpperCase() + mes.slice(1)}: ${autor}</li>`).join("")}</ul>`]] : []),
    ["Enlaces a otras webs", "<p>Si enlazamos a otras webs, lo hacemos para darte información útil. No controlamos su contenido y no respondemos de él.</p>"],
    ["Ley aplicable", "<p>Este aviso legal se rige por la ley española. Para cualquier conflicto, las partes se someten a los juzgados y tribunales de Vitoria-Gasteiz, salvo que la ley disponga otra cosa.</p>"],
  ],
  privacidad: [
    ["Quién trata tus datos", `<p>El responsable del tratamiento es ${titular}. Contacto: ${correo}.</p>`],
    ["Qué datos tratamos", "<p>Los que nos das en los formularios o cuando nos escribes: nombre, teléfono, qué quieres hacer, cuándo prefieres que te llamemos, las respuestas del test si lo has hecho y, si quieres darlos, empresa, correo, municipio y lo que nos cuentes de tu proyecto. Si pides un aviso, tu correo y la ayuda que te interesa.</p><p>Con el formulario nos llega también cómo has encontrado la web: la primera página que viste, el nombre de la web de la que vienes y, si el enlace las lleva, las etiquetas de la campaña (utm). Sirve para saber qué anuncios y enlaces funcionan. Si no envías ningún formulario, no nos llega.</p>"],
    ["Para qué los usamos", "<p>Para responder a tu consulta, llamarte cuando nos lo has pedido y preparar el estudio de ayudas que nos pides. Si después nos encargas el trabajo, para gestionar tu expediente. Si pides que te avisemos cuando abra una ayuda o cuando haya novedades en el calendario, usamos tu correo solo para eso. No los usamos para enviarte publicidad.</p>"],
    ["Por qué podemos usarlos", "<p>Porque nos das tu consentimiento al enviar el formulario y, si nos encargas el trabajo, porque es necesario para cumplir el encargo. Los avisos por correo solo se envían si marcas su casilla, y puedes retirar ese permiso cuando quieras escribiéndonos.</p>"],
    ["Cuánto tiempo los guardamos", "<p>Mientras tratemos tu consulta y, si no nos encargas el trabajo, como máximo un año. Los correos de los avisos, hasta que te avisemos o nos pidas borrarlos. Si nos lo encargas, durante el encargo y los plazos que exige la ley.</p>"],
    ["Con quién los compartimos", (ADS ? "<p>Si aceptas las cookies de publicidad, <strong>Google Ireland Limited</strong> (Google Ads) recibe que alguien ha enviado una petición después de ver un anuncio. No le enviamos tu nombre, tu teléfono, tu correo ni lo que escribes.</p>" : "") + "<p>No vendemos tus datos. Para atenderte usamos tres proveedores que actúan como encargados del tratamiento:</p><ul><li><strong>GitHub, Inc.</strong>: aloja esta web.</li><li><strong>Formspree, Inc.</strong>: recibe los formularios que envías desde la web y nos los reenvía por correo.</li><li><strong>Google Ireland Limited</strong> (Google Workspace): nos da el correo profesional, así que guarda los mensajes que nos envías o que te enviamos.</li></ul><p>Algunos de sus servidores pueden estar fuera de la Unión Europea; esas transferencias se amparan en las cláusulas contractuales tipo aprobadas por la Comisión Europea y, en su caso, en el Marco de Privacidad de Datos UE-EE. UU. Si nos encargas el trabajo, presentaremos tu información a la administración que convoca la ayuda.</p>"],
    ["Tus derechos", `<p>Puedes pedirnos acceder a tus datos, corregirlos, borrarlos, limitar su uso, oponerte a él o llevártelos a otro sitio. Escríbenos a ${correo}. Si crees que no los tratamos bien, puedes reclamar ante la Agencia Española de Protección de Datos.</p>`],
  ],
  // Texto por revisar por la asesoría legal (ver docs/medicion.md). Con Google Ads, la lista de cookies y su duración
  // salen de https://business.safety.google/adscookies/ (consultado el 28/12/2026).
  cookies: [
    ["Qué cookies usamos", ADS
      ? "<p>Solo si pulsas «Aceptar», Google Ads pone estas cookies para contar qué peticiones vienen de un anuncio:</p><ul><li><strong>_gcl_au</strong>: la pone Google en esta web. Mide si los anuncios funcionan. Dura 90 días.</li><li><strong>_gcl_aw</strong>: la pone Google en esta web cuando llegas desde un anuncio. Recuerda ese clic. Dura 90 días.</li><li><strong>Conversion</strong>: la pone Google en googleadservices.com. Cuenta la petición que viene de un anuncio. Dura 90 días.</li></ul><p>Si pulsas «Rechazar» o no eliges nada, no se carga nada de Google.</p>"
      : "<p>Ninguna. Esta web no pone cookies, ni de análisis ni de publicidad.</p>"],
    ["Qué se guarda en tu navegador", "<p>Mientras tienes la pestaña abierta (almacenamiento de sesión), tu navegador guarda:</p><ul><li>tus respuestas del test y de «¿Llego a tiempo?» y el código de tu petición, para pasarlos al formulario;</li><li>la primera página que viste, el nombre de la web de la que vienes y las etiquetas de campaña del enlace, para saber cómo nos has encontrado;</li><li>qué pasos has completado, para no contarlos dos veces.</li></ul><p>Se borra al cerrar la pestaña. Las respuestas y el origen solo nos llegan si envías un formulario.</p>" + (ADS ? "<p>También guarda tu elección sobre las cookies durante 6 meses (almacenamiento local).</p>" : "")],
    ["Qué se carga de terceros", "<p>Las tipografías y las imágenes se sirven desde el propio dominio. Cuando envías un formulario, tus datos van a Formspree, que nos los reenvía." + (ADS ? " Si aceptas las cookies de publicidad, se carga también un archivo de Google." : "") + "</p>"],
    ADS ? ["Cómo cambiar de idea", "<p>Pulsa «Preferencias de cookies» al final de cualquier página. Si retiras el permiso, borramos las cookies de publicidad de esta web y Google deja de cargarse.</p>"]
      : ["Si en el futuro añadimos cookies", "<p>Si algún día añadimos cookies que no sean técnicas, por ejemplo para medir visitas, te pediremos permiso antes y actualizaremos esta página.</p>"],
    ["Cómo borrar las cookies", "<p>Puedes ver y borrar las cookies y los datos guardados desde la configuración de tu navegador.</p>"],
  ],
};
