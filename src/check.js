// Revisión de public/: sirve el sitio por http (rutas con carpeta → index.html), recorre cada página
// a 1440 y 390 px y comprueba errores, desbordes, H1, enlaces internos, alt, tamaño táctil y JSON-LD.
// Uso: node src/check.js [carpeta-capturas] [solo-estas-rutas,separadas,por-comas]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', 'public');
const SHOTS = process.argv[2] || path.resolve(__dirname, '..', 'shots');
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const pages = walk(ROOT).filter((f) => f.endsWith('.html')).map((f) => '/' + path.relative(ROOT, f).replace(/index\.html$/, ''));
const resolve = (p) => { let f = path.join(ROOT, decodeURIComponent(p)); if (p.endsWith('/')) f = path.join(f, 'index.html'); return f; };
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const rows = [];
  for (const [w, h, n] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.route('http://estorkia.test/**', (r) => {
      const u = new URL(r.request().url()); const f = resolve(u.pathname);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'no existe' });
      r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' });
    });
    for (const pg of pages) {
      if (ONLY && !ONLY.includes(pg)) continue;
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(m.text()); });
      p.on('requestfailed', (r) => { if (r.url().startsWith('http://estorkia.test')) errs.push('fallo ' + r.url()); });
      const res = await p.goto('http://estorkia.test' + pg, { waitUntil: 'load' });
      await p.waitForTimeout(400);
      const info = await p.evaluate(() => {
        const abs = [...document.querySelectorAll('a[href]')].filter((a) => a.origin === location.origin).map((a) => a.pathname);
        const noAlt = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
        const small = [...document.querySelectorAll('a, button, input:not([type=hidden]), select, summary, textarea')].filter((el) => {
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false;
          if (el.matches('input[type=checkbox]')) return false;
          if (el.closest('p, label, .crumbs, .footer-bottom, blockquote')) return false; // enlaces dentro de texto: excepción WCAG 2.5.8
          return r.height < 44 || r.width < 24;
        }).map((el) => (el.textContent || el.name || el.tagName).trim().slice(0, 28));
        const noindex = !!document.querySelector('meta[name=robots][content*=noindex]');
        let ld = 0; document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { JSON.parse(s.textContent); ld++; });
        return { title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content || '', canon: (document.querySelector('link[rel=canonical]') || {}).href, h1: document.querySelectorAll('h1').length, overflow: document.documentElement.scrollWidth - innerWidth, abs, noAlt, small, ld, noindex };
      });
      const broken = [...new Set(info.abs)].filter((x) => { const f = resolve(x); return !fs.existsSync(f) || fs.statSync(f).isDirectory(); });
      rows.push({ n, pg, status: res.status(), errs, h1: info.h1, title: info.title.length, desc: info.desc.length, overflow: info.overflow, broken, noAlt: info.noAlt, small: info.small.slice(0, 5), ld: info.ld, noindex: info.noindex });
      await p.screenshot({ path: path.join(SHOTS, `${n}${pg.replace(/\//g, '_') || '_'}.png`), fullPage: true });
      await p.close();
    }
    await ctx.close();
  }
  let bad = 0;
  for (const r of rows) {
    const issues = [r.errs.length && 'errores', r.h1 !== 1 && 'h1', r.overflow > 0 && 'desborde', r.broken.length && 'enlaces', r.noAlt && 'alt', r.small.length && 'tacto', !r.ld && !r.noindex && 'json-ld', !r.noindex && (r.desc < 70 || r.desc > 165) && 'descripción'].filter(Boolean);
    if (issues.length) bad++;
    console.log(`${r.n} ${r.pg.padEnd(36)} ${issues.length ? 'REVISAR: ' + issues.join(', ') + ' ' + JSON.stringify({ errs: r.errs, broken: r.broken, small: r.small, desc: r.desc }) : 'ok'}`);
  }
  console.log(bad ? `${bad} filas con avisos` : 'todo ok');
  await b.close();
})();
