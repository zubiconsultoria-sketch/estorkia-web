// Prueba de la intro de la portada (E0): un velo marino sobre la ilustración del hero se abre mientras la cigüeña
// da un aleteo y se posa en el muelle con el sobre. Total ≤ 900 ms; cualquier gesto la termina; el H1 se ve desde
// el primer fotograma; con «reducir movimiento» no existe. Solo sale al llegar desde fuera o al recargar.
// En móvil la ilustración va debajo del texto: si no está a la vista al arrancar, la intro termina en el acto.
// Uso: node src/test-intro.js [carpeta-capturas]   (con carpeta: fotogramas de la intro a 0…900 ms, escritorio y tableta)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { serve } = require('./test/servidor.js');
const SHOTS = process.argv[2];
const HOME = 'http://estorkia.test/';
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };

// Antes de que cargue nada: FCP, el estado del H1 en su primer fotograma, el elemento LCP y cuándo se quita with-splash
const SONDA = () => {
  window.__intro = { fcp: null, h1: null, lcp: null, fin: null, decl: null, visto: false };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__intro.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) window.__intro.lcp = e.element ? e.element.tagName + (e.element.id ? '#' + e.element.id : '') : null; }).observe({ type: 'largest-contentful-paint', buffered: true });
  // with-splash lo pone SPLASH_GATE mientras se lee <head>: se anota cuándo se quita después de haber estado
  new MutationObserver(() => {
    const on = !!document.documentElement && document.documentElement.classList.contains('with-splash'), i = window.__intro;
    if (on) i.visto = true; else if (i.visto && i.fin === null) i.fin = performance.now();
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
  const frame = () => {
    const h1 = document.querySelector('h1');
    if (!h1 || !document.querySelector('.hero-art')) return requestAnimationFrame(frame);
    const r = h1.getBoundingClientRect();
    let op = 1; for (let e = h1; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 40));
    // la duración declarada de la intro: el final más tardío de sus animaciones CSS (nombre «intro…»)
    const anims = document.getAnimations().filter((a) => /^intro/.test(a.animationName || ''));
    const decl = anims.length ? Math.max(...anims.map((a) => a.effect.getComputedTiming().endTime)) : null;
    window.__intro.h1 = { t: performance.now(), h: r.height, op, vis: getComputedStyle(h1).visibility, encima: !!hit && h1.contains(hit), splash: document.documentElement.classList.contains('with-splash') };
    window.__intro.decl = decl;
  };
  requestAnimationFrame(frame);
};

// ¿Se ve la intro? html.with-splash y el velo (::after de .hero-art) pintado
const visible = (p) => p.evaluate(() => {
  const a = document.querySelector('.hero-art');
  if (!a || !document.documentElement.classList.contains('with-splash')) return false;
  const s = getComputedStyle(a, '::after');
  return s.content !== 'none' && s.display !== 'none';
});
const introMs = async (p) => {
  await p.waitForFunction(() => window.__intro && window.__intro.fin !== null && window.__intro.fcp !== null, null, { timeout: 4000 }).catch(() => {});
  return p.evaluate(() => { const i = window.__intro; return i.fin === null || i.fcp === null ? Infinity : Math.round(i.fin - i.fcp); });
};
const h1Painted = (p) => p.evaluate(() => { const h = window.__intro.h1; return !!h && h.splash && h.h > 0 && h.op === 1 && h.vis === 'visible' && h.encima; });
// Estado final de la ilustración: la cigüeña posada se ve y el velo ya no
const finalState = (p) => p.evaluate(() => {
  const a = document.querySelector('.hero-art'), s = a.querySelector('.stork-stand');
  let op = 1; for (let e = s; e && e !== a; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
  return !!s && !document.documentElement.classList.contains('with-splash') && getComputedStyle(a, '::after').content === 'none' && op > 0.99;
});

async function abrir(b, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.route('http://estorkia.test/**', serve);
  await ctx.addInitScript(SONDA);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  return { ctx, p, errs };
}

// Un gesto termina la intro: con las animaciones en pausa (no puede acabar sola) y antes del respaldo de seguridad
async function endsOn(b, gesto, opts = {}) {
  const { ctx, p } = await abrir(b, opts);
  await p.goto(HOME, { waitUntil: 'domcontentloaded' });
  if (!(await visible(p))) { await ctx.close(); return false; }
  await p.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  const box = await p.evaluate(() => { const r = document.querySelector('.hero-art').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (gesto === 'wheel') { await p.mouse.move(box.x, box.y); await p.mouse.wheel(0, 40); }
  if (gesto === 'keydown') await p.keyboard.press('Shift');
  if (gesto === 'pointerdown') { await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.up(); }
  if (gesto === 'touchstart') await p.touchscreen.tap(box.x, box.y);
  await p.waitForTimeout(120);
  const r = await finalState(p);
  await ctx.close();
  return r;
}

(async () => {
  const b = await chromium.launch();
  for (const [w, h, n] of [[1440, 900, 'd'], [1024, 768, 't']]) {
    const { ctx, p, errs } = await abrir(b, { viewport: { width: w, height: h } });
    // 1) llegada desde fuera: sale la intro, corta, sin tapar el H1
    await p.goto(HOME, { waitUntil: 'domcontentloaded' });
    ok(await visible(p), `${n}: al llegar desde fuera se ve la intro (velo sobre la ilustración)`);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.hero-art'), '::after').pointerEvents === 'none'), `${n}: el velo no bloquea clics`);
    ok(!(await p.$('.splash')), `${n}: ya no existe el telón antiguo (.splash)`);
    ok(await h1Painted(p), `${n}: el H1 está pintado, opaco y sin nada encima en el primer fotograma`);
    const decl = await p.evaluate(() => window.__intro.decl);
    ok(decl !== null && decl <= 900, `${n}: las animaciones de la intro declaran ${decl} ms ≤ 900`);
    const ms = await introMs(p);
    ok(ms <= 900, `${n}: la intro dura ${ms} ms ≤ 900 (del primer pintado a quitar with-splash)`);
    await p.waitForLoadState('load'); await p.waitForTimeout(600);
    ok(await finalState(p), `${n}: al terminar queda la cigüeña posada y sin velo`);
    const lcp = await p.evaluate(() => window.__intro.lcp);
    ok(lcp === 'H1#hero-title', `${n}: el elemento LCP es el H1 (${lcp})`);
    // 2) volver a la portada desde otra página: no se repite
    await p.goto('http://estorkia.test/contacto/');
    await p.click('a.brand');
    await p.waitForURL(HOME);
    ok(!(await visible(p)), `${n}: al volver a la portada desde otra página no se repite`);
    // 2b) al recargar la portada sí vuelve a salir
    await p.reload({ waitUntil: 'domcontentloaded' });
    ok(await visible(p), `${n}: al recargar la portada vuelve a salir`);
    await p.waitForTimeout(1200);
    // 2c) llegar desde un buscador, ir a otra página y volver con «atrás»: no se repite
    await p.goto(HOME, { waitUntil: 'load', referer: 'https://www.google.com/' });
    await p.waitForTimeout(1200);
    await p.click('.site-header a[href="contacto/"]');
    await p.waitForURL('http://estorkia.test/contacto/');
    await p.goBack({ waitUntil: 'domcontentloaded' });
    ok(!(await visible(p)) && await p.evaluate(() => !document.documentElement.classList.contains('with-splash')), `${n}: al volver con «atrás» no se repite`);
    // 3) nada guardado
    ok((await ctx.cookies()).length === 0 && (await p.evaluate(() => localStorage.length + sessionStorage.length)) === 0, `${n}: no guarda cookies ni almacenamiento`);
    ok(errs.length === 0, `${n}: sin errores de JavaScript ${errs.join(' | ')}`);
    await ctx.close();
  }
  // 1b) móvil: la ilustración va debajo del texto y no se ve al llegar; la intro no tendría público y no sale
  {
    const { ctx, p, errs } = await abrir(b, { viewport: { width: 390, height: 844 } });
    await p.goto(HOME, { waitUntil: 'domcontentloaded' });
    ok(await p.evaluate(() => document.querySelector('.hero-art').getBoundingClientRect().top > innerHeight * 0.6), 'm: la ilustración empieza por debajo del primer pantallazo');
    ok(!(await visible(p)), 'm: con la ilustración fuera de la vista la intro termina en el acto (no se ve el velo)');
    ok(await h1Painted(p), 'm: el H1 está pintado, opaco y sin nada encima en el primer fotograma');
    const ms = await introMs(p);
    ok(ms <= 100, `m: with-splash se quita enseguida (${ms} ms tras el primer pintado)`);
    await p.waitForLoadState('load'); await p.waitForTimeout(300);
    ok(await finalState(p), 'm: la cigüeña está posada y sin velo');
    const lcp = await p.evaluate(() => window.__intro.lcp);
    ok(lcp === 'H1#hero-title', `m: el elemento LCP es el H1 (${lcp})`);
    ok(errs.length === 0, `m: sin errores de JavaScript ${errs.join(' | ')}`);
    await ctx.close();
  }
  // 4) cualquier gesto la termina al instante
  ok(await endsOn(b, 'wheel') && await endsOn(b, 'keydown'), 'cualquier gesto la termina (rueda y tecla)');
  ok(await endsOn(b, 'pointerdown'), 'un clic (pointerdown) la termina');
  ok(await endsOn(b, 'touchstart', { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), 'un toque (touchstart) la termina');
  // 5) con «reducir movimiento» no hay intro y la cigüeña ya está posada
  {
    const { ctx, p } = await abrir(b, { reducedMotion: 'reduce' });
    await p.goto(HOME, { waitUntil: 'domcontentloaded' });
    ok(!(await visible(p)), 'reducido: no hay intro');
    await p.waitForTimeout(300);
    ok(await finalState(p), 'reducido: la cigüeña está posada desde el principio');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.hero-art .stork-fly')).display === 'none' || getComputedStyle(document.querySelector('.hero-art .stork-fly').parentElement).display === 'none'), 'reducido: la cigüeña en vuelo no se pinta');
    await ctx.close();
  }
  // 6) otras páginas no la llevan
  {
    const { ctx, p } = await abrir(b);
    await p.goto('http://estorkia.test/como-funciona/'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.documentElement.classList.contains('with-splash')), 'las páginas interiores no llevan intro');
    await ctx.close();
  }
  // 7) fotogramas de la intro (animaciones en pausa y saltando en el tiempo)
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const [w, h, n] of [[1440, 900, 'd'], [1024, 768, 't']]) {
      const { ctx, p } = await abrir(b, { viewport: { width: w, height: h } });
      await p.goto(HOME, { waitUntil: 'domcontentloaded' });
      await p.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
      await p.evaluate(() => document.fonts.ready);
      for (const t of [0, 150, 300, 450, 600, 750, 900]) {
        await p.evaluate((t) => document.getAnimations().forEach((a) => { a.currentTime = t; }), t);
        await p.waitForTimeout(80);
        await p.screenshot({ path: path.join(SHOTS, `intro-${n}-${String(t).padStart(3, '0')}.png`) });
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? `${fails} pruebas fallan` : 'todas las pruebas pasan');
  process.exit(fails ? 1 : 0);
})();
