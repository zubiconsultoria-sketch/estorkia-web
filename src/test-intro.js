// Prueba de la intro de la portada (la cigüeña que cruza y abre la página).
// Uso: node src/test-intro.js [carpeta-capturas]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', 'public');
const SHOTS = process.argv[2];
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };
const serve = (r) => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f = path.join(f, 'index.html'); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'text/plain' }) : r.fulfill({ status: 404, body: '' }); };
const visible = (p) => p.evaluate(() => { const s = document.querySelector('.splash'); return !!s && getComputedStyle(s).display !== 'none'; });

(async () => {
  const b = await chromium.launch();
  for (const [w, h, n] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.route('http://estorkia.test/**', serve);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    // 1) llegada desde fuera: sale la intro
    await p.goto('http://estorkia.test/', { waitUntil: 'commit' });
    await p.waitForSelector('.splash');
    ok(await visible(p), `${n}: al llegar desde fuera se ve la intro`);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.splash')).pointerEvents === 'none'), `${n}: la intro no bloquea clics`);
    ok(await p.evaluate(() => document.querySelector('h1').getBoundingClientRect().height > 0), `${n}: el titular ya está pintado debajo del telón`);
    if (SHOTS) {
      await p.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
      for (const t of [400, 1300, 2000, 2700, 3400]) {
        await p.evaluate((t) => document.getAnimations().forEach((a) => { a.currentTime = t; }), t);
        await p.waitForTimeout(120);
        await p.screenshot({ path: path.join(SHOTS, `intro-${n}-${t}.png`) });
      }
      await p.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    }
    await p.waitForTimeout(5200);
    ok(!(await p.$('.splash')), `${n}: al terminar, el telón desaparece del todo`);
    ok(await p.evaluate(() => !document.documentElement.classList.contains('with-splash')), `${n}: la página queda en su estado normal`);
    // 2) volver a la portada desde otra página: no se repite
    await p.click('.site-header a[href="contacto/"], .site-header a.nav-cta').catch(() => {});
    await p.goto('http://estorkia.test/contacto/');
    await p.click('a.brand');
    await p.waitForURL('http://estorkia.test/');
    ok(!(await visible(p)), `${n}: al volver a la portada desde otra página no se repite`);
    // 2b) al recargar la portada sí vuelve a salir
    await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.splash');
    ok(await visible(p), `${n}: al recargar la portada vuelve a salir`);
    await p.waitForTimeout(5200);
    // 3) nada guardado
    ok((await ctx.cookies()).length === 0 && (await p.evaluate(() => localStorage.length + sessionStorage.length)) === 0, `${n}: no guarda cookies ni almacenamiento`);
    ok(errs.length === 0, `${n}: sin errores de JavaScript ${errs.join(' | ')}`);
    await ctx.close();
  }
  // 4) Esc la salta
  const ctx = await b.newContext(); await ctx.route('http://estorkia.test/**', serve);
  const p = await ctx.newPage(); await p.goto('http://estorkia.test/'); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok(!(await p.$('.splash')), 'Esc salta la intro');
  await ctx.close();
  // 5) con «reducir movimiento» no sale
  const ctx2 = await b.newContext({ reducedMotion: 'reduce' }); await ctx2.route('http://estorkia.test/**', serve);
  const p2 = await ctx2.newPage(); await p2.goto('http://estorkia.test/'); await p2.waitForTimeout(300);
  ok(!(await visible(p2)), 'con «reducir movimiento» no sale la intro');
  await ctx2.close();
  // 6) otras páginas no la llevan
  const ctx3 = await b.newContext(); await ctx3.route('http://estorkia.test/**', serve);
  const p3 = await ctx3.newPage(); await p3.goto('http://estorkia.test/como-funciona/'); await p3.waitForTimeout(300);
  ok(!(await p3.$('.splash')), 'las páginas interiores no llevan intro');
  await ctx3.close();
  await b.close();
  console.log(fails ? `${fails} pruebas fallan` : 'todas las pruebas pasan');
  process.exit(fails ? 1 : 0);
})();
