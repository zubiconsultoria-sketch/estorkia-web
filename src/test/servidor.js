// Servidor de pruebas compartido: sirve public/ dentro de Playwright (rutas con carpeta → index.html).
// Uso: await ctx.route('http://estorkia.test/**', serve);
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', 'public');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

// Ruta pedida → archivo de public/ (una ruta acabada en «/» es su index.html)
const resolve = (p) => { let f = path.join(ROOT, decodeURIComponent(p)); if (p.endsWith('/')) f = path.join(f, 'index.html'); return f; };

function serve(route) {
  const u = new URL(route.request().url()); const f = resolve(u.pathname);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'no existe' });
  return route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' });
}

module.exports = { ROOT, serve, resolve };
