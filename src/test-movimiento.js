// Prueba del motor de movimiento (tarea 02) sobre la página de demostración, que solo existe con
// `python3 src/build.py --demo` (la escena «demo» no se publica).
// Comprueba: reducir movimiento (no se pide nada de vendor/ y nada queda oculto), sin JS, con vendor/ bloqueado,
// la carga de GSAP después de «load», el montaje perezoso de la escena, Lenis solo con puntero fino y
// el cambio en caliente de la preferencia (se desmonta todo y se vuelve a montar).
// Uso: node src/test-movimiento.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { ROOT, serve } = require('./test/servidor.js');

const URL = 'http://estorkia.test/demo-movimiento/';
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };

// Elementos dentro de <main> con opacidad 0 o visibility hidden (lo que el CSS o GSAP hayan escondido)
const hiddenCount = (p) => p.evaluate(() => [...document.querySelectorAll('main, main *')]
  .filter((e) => { const s = getComputedStyle(e); return parseFloat(s.opacity) < 0.05 || s.visibility === 'hidden'; }).length);
// Estado de la escena demo en la fracción f de su recorrido fijado: trazo (DrawSVG), punto (MotionPath) y 1.ª tarjeta
async function progreso(p, f) {
  await p.evaluate((f) => { const s = ScrollTrigger.getAll()[0]; scrollTo(0, s.start + (s.end - s.start) * f); }, f);
  await p.waitForTimeout(1500); // scrub 0,6 s
  return p.evaluate(() => {
    const l = document.querySelector('.demo-line'), d = document.querySelector('.demo-dot');
    return { dash: l.style.strokeDasharray, dot: d.getAttribute('transform') || d.style.transform, card: getComputedStyle(document.querySelector('.demo-card')).opacity };
  });
}
const avanza = (a, b) => !!a.dash && !!b.dash && a.dash !== b.dash && !!b.dot && a.dot !== b.dot;
// Recorre la página de arriba abajo y vuelve arriba
const recorrer = (p) => p.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
  scrollTo(0, 0); await new Promise((r) => setTimeout(r, 100));
});
const motionOn = (p) => p.evaluate(() => document.documentElement.classList.contains('motion-on'));

async function abrir(b, opts = {}, preparar) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const requested = [];
  ctx.on('request', (r) => requested.push(r.url()));
  await ctx.route('http://estorkia.test/**', serve);
  if (preparar) await preparar(ctx); // después: en Playwright manda la última ruta registrada
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'load' });
  return { ctx, p, requested, errs };
}

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'demo-movimiento/index.html'))) {
    ok(false, 'falta la demo: genera public/ con «python3 src/build.py --demo»');
    process.exit(1);
  }
  const b = await chromium.launch();

  // 1) reducir movimiento: nada de vendor/, nada oculto, sin motion-on
  {
    const { ctx, p, requested, errs } = await abrir(b, { reducedMotion: 'reduce' });
    await p.waitForTimeout(2500); await recorrer(p);
    ok(!requested.some((u) => /vendor\//.test(u)), 'reducido: no se descarga vendor/');
    ok(!requested.some((u) => /\/js\/(motion\/(cargar|scroll)|scenes\/)/.test(u)), 'reducido: tampoco se piden cargar.js, scroll.js ni escenas');
    ok(await hiddenCount(p) === 0, 'reducido: nada con opacity 0 o visibility hidden dentro de main');
    ok(!(await motionOn(p)), 'reducido: sin la clase motion-on');
    ok(errs.length === 0, `reducido: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }

  // 2) sin JS (punto de revisión 4)
  {
    const { ctx, p } = await abrir(b, { javaScriptEnabled: false });
    await p.waitForTimeout(500);
    ok(await hiddenCount(p) === 0, 'sin JS: nada oculto');
    await ctx.close();
  }

  // 3) vendor/ bloqueado (punto de revisión 4)
  {
    const { ctx, p, errs } = await abrir(b, {}, (c) => c.route('**/assets/vendor/**', (r) => r.abort()));
    await p.waitForTimeout(3000); await recorrer(p);
    ok(await hiddenCount(p) === 0 && errs.length === 0, `vendor bloqueado: nada oculto y sin errores sin capturar ${errs.join(' | ')}`);
    ok(!(await motionOn(p)), 'vendor bloqueado: sin la clase motion-on');
    await ctx.close();
  }

  // 4) con movimiento, escritorio (puntero fino)
  {
    const { ctx, p, requested, errs } = await abrir(b);
    await p.waitForFunction(() => document.documentElement.classList.contains('motion-on'), null, { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => typeof gsap === 'object' && !!ScrollTrigger), 'con movimiento: GSAP cargado después de load');
    ok(await p.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const v = performance.getEntriesByType('resource').filter((e) => /\/vendor\//.test(e.name));
      return v.length > 0 && v.every((e) => e.startTime >= nav.loadEventEnd);
    }), 'con movimiento: vendor/ se pide después de load');
    ok(await p.evaluate(() => typeof gsap === 'object' && !!gsap.plugins.drawSVG && !!gsap.plugins.motionPath && ScrollTrigger.isTouch !== undefined), 'con movimiento: DrawSVGPlugin y MotionPathPlugin registrados');
    ok(await motionOn(p), 'con movimiento: clase motion-on en <html>');
    ok(await p.evaluate(() => !document.querySelector('[data-scene="demo"]').dataset.mounted), 'escena perezosa: no se monta lejos de la vista');
    ok(await p.evaluate(() => document.documentElement.classList.contains('lenis') && !!document.querySelector('link[href*="lenis.css"]')), 'escritorio: Lenis activo y lenis.css cargado');
    await p.evaluate(() => document.querySelector('[data-scene="demo"]').scrollIntoView());
    await p.waitForFunction(() => !!document.querySelector('[data-scene="demo"]').dataset.mounted, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelector('[data-scene="demo"]').dataset.mounted === 'escritorio'), 'escena montada al acercarse, con ctx.mobile = false');
    await p.waitForTimeout(300);
    ok(await hiddenCount(p) > 0, 'control positivo: al empezar la escena, las tarjetas están ocultas (hiddenCount las detecta)');
    ok(await p.evaluate(() => !!document.querySelector('.pin-spacer') && ScrollTrigger.getAll().length > 0), 'escena: fijada con ScrollTrigger');
    ok(requested.some((u) => /\/scenes\/demo\.js\?v=[0-9a-f]{8}$/.test(u)), 'escena: demo.js se pide con ?v=');
    // al avanzar el scroll, el trazo se dibuja (DrawSVG) y el punto recorre la curva (MotionPath)
    {
      const a = await progreso(p, 0.25), z = await progreso(p, 0.75);
      ok(avanza(a, z), `escena: DrawSVG y MotionPath avanzan con el scroll (${a.dash} → ${z.dash})`);
    }

    // 5) cambio en caliente (punto de revisión 3)
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.documentElement.classList.contains('motion-on') && !document.querySelector('.pin-spacer')), 'cambio en caliente: escenas desmontadas');
    ok(await p.evaluate(() => !document.documentElement.classList.contains('lenis') && !document.querySelector('link[href*="lenis.css"]') && ScrollTrigger.getAll().length === 0), 'cambio en caliente: Lenis destruido, lenis.css retirado y sin ScrollTriggers');
    ok(await hiddenCount(p) === 0, 'cambio en caliente: nada oculto');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.waitForFunction(() => document.documentElement.classList.contains('motion-on') && !!document.querySelector('[data-scene="demo"]').dataset.mounted, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => document.documentElement.classList.contains('motion-on') && !!document.querySelector('.pin-spacer')), 'cambio en caliente: al volver a permitir movimiento se monta de nuevo');
    {
      const a = await progreso(p, 0.25), z = await progreso(p, 0.75);
      ok(avanza(a, z), `cambio en caliente: tras volver a montar, el scrub sigue el scroll (${a.dash} → ${z.dash})`);
    }
    ok(errs.length === 0, `con movimiento: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }

  // 5b) carrera: se activa «reducir movimiento» después de DOMContentLoaded y antes de «load» + ocio.
  // La carga de la página se retrasa 1,5 s (logotipo de la cabecera) para que el cambio llegue a tiempo.
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const requested = []; const errs = [];
    ctx.on('request', (r) => requested.push(r.url()));
    await ctx.route('http://estorkia.test/**', serve);
    await ctx.route('**/assets/img/estorkia.svg', async (r) => { await new Promise((z) => setTimeout(z, 1500)); return serve(r); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    const antesDeLoad = await p.evaluate(() => document.readyState !== 'complete');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForLoadState('load'); await p.waitForTimeout(3000);
    ok(antesDeLoad && !requested.some((u) => /vendor\//.test(u)), 'carrera: reducido antes de «load» + ocio → no se pide nada de vendor/');
    ok(!(await motionOn(p)) && await hiddenCount(p) === 0 && errs.length === 0, `carrera: sin motion-on, nada oculto y sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }

  // 6) móvil (puntero grueso): sin Lenis ni lenis.css, ctx.mobile = true
  {
    const { ctx, p, requested, errs } = await abrir(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.waitForFunction(() => document.documentElement.classList.contains('motion-on'), null, { timeout: 8000 }).catch(() => {});
    await p.evaluate(() => document.querySelector('[data-scene="demo"]').scrollIntoView());
    await p.waitForFunction(() => !!document.querySelector('[data-scene="demo"]').dataset.mounted, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelector('[data-scene="demo"]').dataset.mounted === 'movil'), 'móvil: escena montada con ctx.mobile = true');
    ok(!requested.some((u) => /lenis/.test(u)) && await p.evaluate(() => !document.documentElement.classList.contains('lenis')), 'móvil: sin Lenis (scroll nativo) y sin pedir sus archivos');
    ok(errs.length === 0, `móvil: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }

  // 7) una página sin escenas no carga el motor
  {
    const ctx = await b.newContext(); const requested = [];
    ctx.on('request', (r) => requested.push(r.url()));
    await ctx.route('http://estorkia.test/**', serve);
    const p = await ctx.newPage(); await p.goto('http://estorkia.test/contacto/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    ok(!requested.some((u) => /vendor\//.test(u)) && !(await motionOn(p)), 'página sin escenas: no se descarga vendor/');
    await ctx.close();
  }

  await b.close();
  console.log(fails ? `${fails} fallos` : 'todo ok');
  process.exit(fails ? 1 : 0);
})();
