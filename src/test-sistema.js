// Prueba del sistema visual común (tarea 05): tokens, escala, foco, hover, ritmo de secciones y page-hero.
// Uso: node src/test-sistema.js
const { chromium } = require('playwright');
const { serve } = require('./test/servidor.js');
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };
const URL = (r) => 'http://estorkia.test' + r;

(async () => {
  const b = await chromium.launch();
  const open = async (w, h, route, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ...opts });
    await ctx.route('http://estorkia.test/**', serve);
    const p = await ctx.newPage(); p.reqs = []; p.errs = [];
    p.on('request', (r) => p.reqs.push(r.url())); p.on('pageerror', (e) => p.errs.push(e.message));
    await p.goto(URL(route)); await p.waitForTimeout(1300);
    return p;
  };
  const d = await open(1440, 900, '/como-funciona/', { reducedMotion: 'no-preference' });

  // tokens
  const tok = await d.evaluate(() => { const s = getComputedStyle(document.documentElement); return ['--ease', '--t-fast', '--t', '--t-slow', '--r-btn', '--r-card', '--r-hero', '--pad-section', '--focus'].map((k) => s.getPropertyValue(k).trim()); });
  ok(tok.join("|").replace(/ /g, "") === "cubic-bezier(.16,1,.3,1)|200ms|300ms|400ms|10px|18px|24px|120px|3pxsolid#B4462A", "tokens de :root " + tok.join("|"));

  // fondo y escala
  ok(await d.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(247, 244, 238)', 'fondo crema');
  const fs1 = await d.evaluate(() => [...['h1', 'main section:not(.page-hero) h2'].map((s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize)), getComputedStyle(document.querySelector('h1')).letterSpacing]);
  ok(Math.abs(fs1[0] - 86.4) < .1 && fs1[1] === 60, `titulares a 1440: h1 ${fs1[0]}px, h2 ${fs1[1]}px`);
  ok(Math.abs(parseFloat(fs1[2]) / fs1[0] + 0.035) < 0.002, 'h1 con tracking -0,035 em');

  // foco
  await d.keyboard.press('Tab'); await d.keyboard.press('Tab');
  await d.focus('.btn-primary'); await d.keyboard.press('Shift+Tab'); await d.keyboard.press('Tab');
  const f = await d.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`; });
  ok(f === '3px solid rgb(180, 70, 42)', 'foco de 3 px en #B4462A: ' + f);

  // hover
  const tr = async (p, sel) => { await p.hover(sel); await p.waitForTimeout(500); return p.evaluate((s) => getComputedStyle(document.querySelector(s)).transform, sel); };
  const t = await open(1440, 900, '/tipos-de-ayuda/', { reducedMotion: 'no-preference' });
  ok(await tr(t, 'a.card') === 'matrix(1, 0, 0, 1, 0, -2)', 'tarjeta enlazada sube 2 px');
  ok(await t.evaluate(() => getComputedStyle(document.querySelector('a.card')).borderTopColor) === 'rgb(29, 53, 87)', 'tarjeta con borde marino al pasar');
  ok(await tr(t, 'main .btn') === 'matrix(1, 0, 0, 1, 0, -1)', 'botón sube 1 px');
  await t.evaluate(() => addEventListener('click', (e) => e.preventDefault(), true)); await t.mouse.down(); await t.waitForTimeout(400);
  ok(await t.evaluate(() => getComputedStyle(document.querySelector('main .btn')).transform) === 'matrix(0.98, 0, 0, 0.98, 0, 1)', 'botón baja 1 px y escala 0,98 al pulsar');
  await t.mouse.up();
  ok(await t.evaluate(() => { const l = document.querySelector('.link'); return !l || getComputedStyle(l).transitionDuration.includes('0.3s'); }), '.link subraya a var(--t)');
  ok(t.reqs.every((u) => !/vendor\//.test(u)), 'una página interior sin escenas no carga vendor/');

  // ritmo de secciones
  const pad = (p) => p.evaluate(() => { const s = [...document.querySelectorAll('main > section')].filter((x) => !x.matches('.page-hero, .deep, .band, .hero, .promise')); return s.map((x) => getComputedStyle(x).paddingTop + '/' + getComputedStyle(x).paddingBottom); });
  const pd = await pad(d);
  ok(pd.length > 0 && pd.every((v) => v === '120px/120px'), 'padding de sección 120 px a 1440: ' + pd.join(' '));
  const m = await open(390, 844, '/como-funciona/');
  const pm = await pad(m);
  ok(pm.length > 0 && pm.every((v) => v === '64px/64px'), 'padding de sección 64 px a 390: ' + pm.join(' '));
  ok(await m.evaluate(() => parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)) === 40, 'h1 móvil a 40 px');

  // page-hero con puente mini
  const ph = await d.evaluate(() => { const s = document.querySelector('.page-hero svg.puente-mini'); const r = s && s.getBoundingClientRect(); const h = document.querySelector('.page-hero h1').getBoundingClientRect(); return s && { aria: s.getAttribute('aria-hidden'), onRight: r.left > h.left + 300, w: r.width, op: getComputedStyle(s.querySelector('.arch')).strokeDashoffset }; });
  ok(ph && ph.aria === 'true' && ph.onRight && ph.w > 300, 'page-hero: puente mini a la derecha, aria-hidden ' + JSON.stringify(ph));
  const mh = await m.evaluate(() => { const s = document.querySelector('.page-hero svg.puente-mini').getBoundingClientRect(); const h = document.querySelector('.page-hero .lead').getBoundingClientRect(); return s.top >= h.bottom - 1 && s.right <= innerWidth; });
  ok(mh, 'page-hero móvil: el puente va bajo el texto y cabe');
  await d.waitForTimeout(600);
  ok(await d.evaluate(() => getComputedStyle(document.querySelector('.page-hero .arch')).strokeDashoffset) === '0px', 'el puente queda dibujado tras ≤ 900 ms');
  // reducir movimiento: estático y completo desde el primer pintado
  const r = await open(1440, 900, '/contacto/', { reducedMotion: 'reduce' });
  const rs = await r.evaluate(() => { const a = document.querySelector('.page-hero .arch'), s = document.querySelector('.page-hero .stork-stand'); return [getComputedStyle(a).strokeDashoffset, getComputedStyle(s || a).opacity, document.querySelector('.puente-mini').getAnimations({ subtree: true }).length]; });
  ok(rs[0] === '0px' && rs[1] === '1' && rs[2] === 0, 'reducir movimiento: puente completo y sin animaciones ' + rs);
  // páginas legales: sin ilustración ni movimiento
  const lg = await open(1440, 900, '/aviso-legal/', { reducedMotion: 'no-preference' });
  ok(await lg.evaluate(() => !document.querySelector('.ph-art, .puente-mini') && document.getAnimations().length === 0), 'legal: sin puente mini y sin animaciones');
  // foco en el pie: contraste sobre oscuro
  await lg.focus('.site-footer ul a');
  ok(await lg.evaluate(() => getComputedStyle(document.activeElement).outlineColor) === 'rgb(231, 111, 81)', 'foco del pie en coral claro #E76F51');
  // logo con nombre de transición
  ok(await d.evaluate(() => getComputedStyle(document.querySelector('.brand')).viewTransitionName) === 'logo', 'el logo lleva view-transition-name: logo');
  ok(![d, m, r, t].some((p) => p.errs.length), 'sin errores de JavaScript');
  await b.close();
  console.log(fails ? `\n${fails} fallos` : '\ntodo ok'); process.exit(fails ? 1 : 0);
})();
