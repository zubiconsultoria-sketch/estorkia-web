/**
 * Formulario «Reserva tu llamada» (/contacto/) → email a Estorkia.
 * La usa worker/index.js para responder en /api/contacto.
 *
 * Las claves NO van aquí: se ponen en Cloudflare → Workers & Pages → estorkia-web → Settings → Variables and Secrets.
 *   BREVO_API_KEY  (secreto)  clave de la API de Brevo para enviar el email
 *   CONTACT_FROM   remitente verificado en Brevo, p. ej. web@estorkia.com
 *   CONTACT_TO     quién recibe las solicitudes (por defecto estorkia@estorkia.com)
 *
 * Con JavaScript, la web llama con «Accept: application/json» y recibe JSON.
 * Sin JavaScript, el navegador envía el formulario normal y le redirigimos a /gracias/.
 */

const FIELDS = [
  ['nombre', 'Nombre'],
  ['empresa', 'Empresa'],
  ['telefono', 'Teléfono'],
  ['email', 'Email'],
  ['territorio', 'Dónde está la empresa'],
  ['tipo', 'Qué quiere financiar'],
  ['dia', 'Día para llamar'],
  ['franja', 'Franja'],
  ['mensaje', 'Proyecto'],
];
const REQUIRED = ['nombre', 'empresa', 'telefono', 'email', 'territorio', 'privacidad'];
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const PHONE_RE = /^[0-9 +()\-.]{9,25}$/;

const clean = (v, max = 300) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);
const oneLine = (v) => v.replace(/[\n\t]+/g, ' ');
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function reply(request, ok, status, message) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  if (wantsJson) {
    return new Response(JSON.stringify({ ok, message }), {
      status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  if (ok) return Response.redirect(new URL('/gracias/', request.url).toString(), 303);
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>No se ha podido enviar · Estorkia</title><body style="font-family:system-ui,sans-serif;background:#F7F4EE;color:#14243A;max-width:36rem;margin:4rem auto;padding:0 1rem"><h1>No se ha podido enviar</h1><p>${esc(message)}</p><p><a href="/contacto/" style="color:#B4462A">Volver al formulario</a></p></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

export async function onRequestPost({ request, env }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(request, false, 400, 'No hemos podido leer el formulario. Vuelve a intentarlo.');
  }

  // Trampa para robots: si alguien rellena el campo oculto, fingimos que todo ha ido bien.
  if (clean(form.get('bot-field'))) return reply(request, true, 200, 'Recibido.');

  const data = Object.fromEntries(FIELDS.map(([k]) => [k, clean(form.get(k), k === 'mensaje' ? 5000 : 300)]));
  data.privacidad = clean(form.get('privacidad'));

  const missing = REQUIRED.filter((k) => !data[k]);
  if (missing.length) return reply(request, false, 422, 'Faltan datos obligatorios. Revisa el formulario.');
  if (!EMAIL_RE.test(data.email)) return reply(request, false, 422, 'El email no parece correcto.');
  if (!PHONE_RE.test(data.telefono)) return reply(request, false, 422, 'El teléfono no parece correcto.');

  if (!env.BREVO_API_KEY || !env.CONTACT_FROM) {
    console.error('Formulario: faltan las variables BREVO_API_KEY o CONTACT_FROM en Cloudflare.');
    return reply(request, false, 500, 'No se ha podido enviar. Inténtalo de nuevo en un momento.');
  }

  const rows = FIELDS.filter(([k]) => data[k]);
  const text = rows.map(([k, label]) => `${label}: ${data[k]}`).join('\n') + '\n\nHa aceptado la política de privacidad.';
  const html = `<h2 style="font-family:sans-serif">Nueva solicitud de llamada</h2><table cellpadding="6" style="font-family:sans-serif;border-collapse:collapse">${rows
    .map(([k, label]) => `<tr><th align="left" valign="top">${esc(label)}</th><td>${esc(data[k]).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table><p style="font-family:sans-serif;color:#555">Ha aceptado la política de privacidad. Responde a este email para escribirle directamente.</p>`;

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Web Estorkia', email: env.CONTACT_FROM },
      to: [{ email: env.CONTACT_TO || 'estorkia@estorkia.com' }],
      replyTo: { email: data.email, name: oneLine(data.nombre) },
      subject: oneLine(`Formulario WEB · ${data.nombre} (${data.empresa})`).slice(0, 180),
      textContent: text,
      htmlContent: html,
    }),
  }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));

  if (!res.ok) {
    console.error('Formulario: Brevo respondió', res.status, (await res.text()).slice(0, 300));
    return reply(request, false, 502, 'No se ha podido enviar. Inténtalo de nuevo en un momento.');
  }
  return reply(request, true, 200, 'Recibido.');
}

// Si alguien abre /api/contacto en el navegador, le llevamos al formulario.
export function onRequestGet({ request }) {
  return Response.redirect(new URL('/contacto/', request.url).toString(), 302);
}
