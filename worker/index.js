/**
 * Worker de estorkia.com: sirve la web estática de public/ y atiende el formulario.
 * Solo las rutas /api/* pasan por aquí primero (ver run_worker_first en wrangler.jsonc);
 * el resto lo sirve Cloudflare directamente, con _headers, _redirects y 404.html.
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
};
