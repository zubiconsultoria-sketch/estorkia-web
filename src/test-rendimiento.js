// Presupuesto de rendimiento de laboratorio (docs/rediseno/PLAN.md, «Presupuesto de rendimiento»).
// Por cada página de public/, a 390 × 844: suma el gzip de lo que se descarga hasta «load» + 3 s,
// mide el CLS recorriendo toda la página y, con la CPU a 4×, el INP (duración máxima de eventos) al usar el test.
// Uso: node src/test-rendimiento.js [ruta,ruta…]   (sin argumentos, todas las páginas)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { ROOT, serve } = require('./test/servidor.js');

let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };
const KB = (n) => Math.round(n / 102.4) / 10;
const TEXT = /\.(html|css|js|mjs|svg|json|xml|txt)$/;

// Presupuesto por tipo de página (KB gzip; la ilustración en línea es el SVG dentro del HTML)
const B = {
  home: { js: 120, css: 16, svg: 25, total: 190 },
  como: { js: 70, css: 16, svg: 8, total: 110 },
  menor: { js: 45, css: 16, svg: 4, total: 80 }, // tipos de ayuda, contacto, gracias, enlaces y 404
  legal: { js: 10, css: 16, svg: 2, total: 45 }, // 2 KB: el puente mini del page-hero común
};
// La demo del motor (solo con build.py --demo) se mide como la portada: es la página con escenas de referencia
const budgetOf = (r) => r === '/' || r === '/demo-movimiento/' ? ['home', B.home]
  : r === '/como-funciona/' ? ['como', B.como]
  : /^\/(aviso-legal|privacidad|cookies)\/$/.test(r) ? ['legal', B.legal]
  : ['menor', B.menor];

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const pages = walk(ROOT).filter((f) => f.endsWith('.html')).map((f) => '/' + path.relative(ROOT, f).replace(/index\.html$/, ''))
  .filter((r) => !process.argv[2] || process.argv[2].split(',').includes(r)).sort();

async function medir(b, route) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const bytes = { js: 0, css: 0, total: 0 };
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== 'http://estorkia.test') return r.abort(); // fuentes de Google: fuera de la medida
    const f = path.join(ROOT, decodeURIComponent(u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname));
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      const raw = fs.readFileSync(f), n = TEXT.test(f) ? zlib.gzipSync(raw).length : raw.length;
      bytes.total += n;
      if (/\.m?js$/.test(f)) bytes.js += n;
      if (f.endsWith('.css')) bytes.css += n;
    }
    return serve(r);
  });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    window.__cls = 0; window.__inp = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__inp = Math.max(window.__inp, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  const page404 = route === '/404.html';
  await p.goto('http://estorkia.test' + route, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  // CLS: recorrer toda la página
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  await p.waitForTimeout(300);
  const svg = await p.evaluate(() => { const z = [...document.querySelectorAll('body svg')].filter((s) => !s.closest('header, footer, .site-header, .site-footer, .mobile-menu')).map((s) => s.outerHTML).join(''); return z; });
  // INP: con la CPU a 4×, usar el test de ayudas si la página lo tiene
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let quiz = null; // pasos del test antes y después de los clics: si no avanza, el INP no ha medido nada
  if (await p.$('[data-finder] .quiz-form')) {
    const step = () => p.evaluate(() => Number(document.querySelector('[data-finder] .quiz-step:not([hidden])')?.dataset.step ?? -1));
    quiz = { from: await step() };
    for (let i = 0; i < 4; i++) {
      await p.locator('[data-finder] .quiz-step:not([hidden]) input').first().check({ force: true });
      await p.locator('[data-finder] [data-next]').click();
      await p.waitForTimeout(150);
    }
    quiz.to = await step();
  }
  const m = await p.evaluate(() => ({ cls: window.__cls, inp: window.__inp }));
  await ctx.close();
  return { js: bytes.js, css: bytes.css, total: bytes.total, svg: zlib.gzipSync(Buffer.from(svg)).length, cls: m.cls, inp: m.inp, quiz, page404 };
}

// JS (gzip) descargado hasta «load» + 3 s sin «reducir movimiento», a 1440 × 900 con puntero fino: el peor caso,
// con GSAP, ScrollTrigger, plugins y Lenis si la página tiene escenas (el motor los pide después de «load»).
async function jsConMovimiento(b, route) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  let js = 0;
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== 'http://estorkia.test') return r.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname));
    if (/\.m?js$/.test(f) && fs.existsSync(f)) js += zlib.gzipSync(fs.readFileSync(f)).length;
    return serve(r);
  });
  const p = await ctx.newPage();
  await p.goto('http://estorkia.test' + route, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await ctx.close();
  return js;
}

(async () => {
  ok(!fs.existsSync(path.join(ROOT, 'assets/site.js')), 'site.js ya no existe (todo su JS está en js/ui/)');
  // Todo import relativo de public/assets/js lleva ?v= (si no, la caché de 7 días podría mezclar módulos)
  const imp = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\1/g;
  const sinHuella = walk(path.join(ROOT, 'assets/js')).filter((f) => f.endsWith('.js'))
    .flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(imp)].filter((m) => !/\?v=[0-9a-f]{8}$/.test(m[2])).map((m) => `${path.relative(ROOT, f)}: ${m[2]}`));
  ok(!sinHuella.length, `imports de JS con ?v= (${sinHuella.join('; ') || 'todos'})`);
  const b = await chromium.launch();
  for (const r of pages) {
    const [, lim] = budgetOf(r), x = await medir(b, r);
    const cls = Math.round(x.cls * 1000) / 1000;
    ok(KB(x.js) <= lim.js, `${r}: JS inicial ${KB(x.js)} KB ≤ ${lim.js}`);
    ok(KB(x.css) <= lim.css, `${r}: CSS ${KB(x.css)} KB ≤ ${lim.css}`);
    ok(KB(x.svg) <= lim.svg, `${r}: ilustración en línea ${KB(x.svg)} KB ≤ ${lim.svg}`);
    ok(KB(x.total) <= lim.total, `${r}: total sin fuentes ${KB(x.total)} KB ≤ ${lim.total}`);
    ok(cls < 0.05, `${r}: CLS ${cls} < 0,05`);
    ok(x.inp < 200, `${r}: INP de laboratorio ${Math.round(x.inp)} ms < 200`);
    if (x.quiz) ok(x.quiz.to === x.quiz.from + 4, `${r}: el test avanza con los clics del INP (paso ${x.quiz.from} → ${x.quiz.to})`);
    const jsMov = await jsConMovimiento(b, r);
    ok(KB(jsMov) <= lim.js, `${r}: JS inicial con movimiento permitido ${KB(jsMov)} KB ≤ ${lim.js}`);
  }
  await b.close();
  console.log(fails ? `${fails} fallos` : 'todo ok');
  process.exit(fails ? 1 : 0);
})();
