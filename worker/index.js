/**
 * Worker de estorkia.com: sirve la web estática de public/ y atiende el formulario.
 * Solo las rutas /api/* pasan por aquí primero (ver run_worker_first en wrangler.jsonc);
 * el resto lo sirve Cloudflare directamente, con _headers, _redirects y 404.html.
 *
 * Tarea semanal (triggers.crons en wrangler.jsonc): una consulta de solo lectura a Brevo con la
 * clave del formulario, para que Brevo no la desactive por 90 días sin uso.
 */
import { onRequestPost, onRequestGet } from './contacto.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contacto' || pathname === '/api/contacto/') {
      if (request.method === 'POST') return onRequestPost({ request, env });
      if (request.method === 'GET' || request.method === 'HEAD') return onRequestGet({ request });
      return new Response('Método no permitido', { status: 405, headers: { allow: 'GET, HEAD, POST' } });
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(keepBrevoKeyAlive(env));
  },
};

export async function keepBrevoKeyAlive(env) {
  if (!env.BREVO_API_KEY) {
    console.error('Comprobación semanal: falta BREVO_API_KEY en Cloudflare.');
    return false;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=7', {
    headers: { 'api-key': env.BREVO_API_KEY, accept: 'application/json' },
  }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
  if (!res.ok) {
    console.error('Comprobación semanal: Brevo respondió', res.status, (await res.text()).slice(0, 300),
      '— revisa la clave en Brevo y en Cloudflare, el formulario puede no estar enviando emails.');
    return false;
  }
  console.log('Comprobación semanal: la clave de Brevo funciona.');
  return true;
}
