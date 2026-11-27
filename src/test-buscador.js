// Prueba del test «¿Qué ayudas encajan con tu empresa?» solo con teclado.
// Uso: node src/test-buscador.js   (sirve public/ por http con Playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', 'public');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FALLA'} ${msg}`); if (!cond) fails++; };

async function page(b, consent) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route('http://estorkia.test/**', (r) => {
    const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
    fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message + ' @' + p.url().replace('http://estorkia.test', '').slice(0, 30) + ' ' + String(e.stack || '').split('\n').slice(0, 2).join(' ')));
  await p.addInitScript((consent) => {
    window.__events = [];
    window.dataLayer = { push: () => {} }; // no es un array: no debe usarse
    window.gtag = (...a) => window.__events.push(a);
    if (consent) window.estorkiaConsent = { analytics: true };
  }, consent);
  await p.goto('http://estorkia.test/#buscador');
  return { ctx, p, errs };
}

async function answer(p, keys) { for (const k of keys) await p.keyboard.press(k); }

(async () => {
  const b = await chromium.launch();

  // 1) sin consentimiento: flujo completo con teclado
  const { ctx, p, errs } = await page(b, false);
  const step = () => p.$eval('.quiz-step:not([hidden]) .quiz-q', (e) => e.textContent.trim());
  ok((await step()).includes('¿Eres autónomo o empresa?'), 'empieza en la pregunta 1');
  ok((await p.textContent('.quiz-count')) === 'Pregunta 1 de 5', 'progreso 1 de 5');
  // enviar sin responder: error visible y foco en la primera opción
  await p.focus('.quiz-step:not([hidden]) input');
  await p.keyboard.press('Enter');
  ok(await p.isVisible('#err-forma'), 'sin respuesta: aparece el aviso');
  // P1: Empresa (flecha abajo selecciona la segunda opción del grupo)
  await answer(p, ['ArrowDown', 'Enter']);
  ok((await step()).includes('¿Cuántas personas sois?'), 'Enter con respuesta: pasa a la pregunta 2');
  ok(await p.evaluate(() => document.activeElement.classList.contains('quiz-q')), 'el foco va al enunciado de la nueva pregunta');
  ok(await p.isVisible('[data-back]'), 'aparece el botón Atrás');
  // Atrás y vuelta
  await p.click('[data-back]');
  ok((await step()).includes('autónomo'), 'Atrás vuelve a la pregunta 1');
  ok(await p.$eval('input[name=forma][value=empresa]', (i) => i.checked), 'Atrás conserva la respuesta');
  await p.focus('.quiz-step:not([hidden]) input:checked'); await p.keyboard.press('Enter');
  // P2: 2–9
  await p.focus('.quiz-step:not([hidden]) input'); await answer(p, ['ArrowDown', 'Enter']);
  // P3: Vitoria-Gasteiz
  await p.focus('.quiz-step:not([hidden]) input'); await answer(p, ['Space', 'Enter']);
  ok((await p.textContent('.quiz-count')) === 'Pregunta 4 de 5', 'progreso 4 de 5');
  // P4: varias (maquinaria + digitalizarte) con Tab y Espacio
  await p.focus('.quiz-step:not([hidden]) input'); await answer(p, ['Space', 'Tab', 'Tab', 'Space', 'Enter']);
  // P5: Ya he empezado (cuarta opción)
  await p.focus('.quiz-step:not([hidden]) input'); await answer(p, ['ArrowDown', 'ArrowDown', 'ArrowDown']);
  ok((await p.textContent('[data-next]')).includes('Ver resultado'), 'en la última pregunta el botón dice «Ver resultado»');
  await p.keyboard.press('Enter');
  ok(await p.isVisible('.quiz-result'), 'muestra el resultado');
  const types = await p.$$eval('.quiz-types strong', (s) => s.map((x) => x.textContent));
  ok(JSON.stringify(types) === JSON.stringify(['Inversión', 'Digitalización']), 'tipos del resultado: ' + types.join(', '));
  ok((await p.textContent('.quiz-orient')).includes('Esto es una orientación. En el estudio te decimos qué ayudas concretas puedes pedir y cuánto.'), 'texto de orientación');
  ok(await p.isVisible('[data-r=extra]'), '«Ya he empezado» muestra el aviso de pedir antes de empezar');
  ok(await p.evaluate(() => document.activeElement.classList.contains('quiz-result')), 'el foco va al resultado');
  ok((await p.textContent('.quiz-count')) === 'Resultado', 'progreso: resultado');
  const events = await p.evaluate(() => window.__events.length);
  ok(events === 0, 'sin consentimiento no se envía ningún evento');
  const cookies = await ctx.cookies();
  const storage = await p.evaluate(() => localStorage.length + sessionStorage.length);
  ok(cookies.length === 0 && storage === 0, 'no escribe cookies ni almacenamiento');
  const priceWords = await p.evaluate(() => /€|%|honorari|precio|tarifa/i.test(document.querySelector('#buscador').innerText));
  ok(!priceWords, 'el buscador no habla de precios ni porcentajes');

  // CTA → formulario con las respuestas
  await p.click('[data-r=cta]');
  await p.waitForURL(/contacto/);
  await p.waitForTimeout(300);
  const msg = await p.inputValue('textarea[name=mensaje]');
  ok(msg.includes('¿Eres autónomo o empresa? Empresa') && msg.includes('Digitalizarte') && msg.includes('Ya he empezado') && msg.includes('Inversión, Digitalización'), 'el mensaje llega con las respuestas');
  ok((await p.inputValue('select[name=territorio]')) === 'Álava', 'Vitoria-Gasteiz → territorio Álava');
  ok(await p.isVisible('.form-prefill'), 'aviso de respuestas añadidas');
  await p.focus('#f-nombre');
  ok(!p.url().includes('#'), 'al empezar a escribir, las respuestas salen de la URL');
  ok(errs.length === 0, 'sin errores de JavaScript ' + errs.join(' | '));
  await ctx.close();

  // 2) con consentimiento: un solo evento test_completado, sin datos personales
  const s2 = await page(b, true);
  const q = s2.p;
  for (const [sel, keys] of [['forma', ['Space']], ['personas', ['Space']], ['zona', ['ArrowDown', 'ArrowDown']], ['planes', ['Tab', 'Space']], ['cuando', ['Space']]]) {
    await q.focus(`.quiz-step:not([hidden]) input[name=${sel}]`); await answer(q, keys); await q.keyboard.press('Enter');
  }
  const ev = await q.evaluate(() => window.__events);
  ok(ev.length === 1 && ev[0][1] === 'test_completado', 'con consentimiento: envía test_completado');
  ok(ev[0] && ev[0][2].tipos === 'contratacion' && !('mensaje' in ev[0][2]), 'el evento lleva solo datos del test: ' + JSON.stringify(ev[0] && ev[0][2]));
  const cta2 = await q.getAttribute('[data-r=cta]', 'href');
  ok(!cta2.includes('territorio='), 'resto de Euskadi: no presupone territorio');
  ok(cta2.includes('tipo=Contrataci'), 'un solo tipo: se preselecciona en el formulario');
  // repetir
  await q.click('[data-restart]');
  ok((await q.textContent('.quiz-count')) === 'Pregunta 1 de 5' && !(await q.$eval('input[name=forma][value=autonomo]', (i) => i.checked)), 'Repetir el test vuelve al principio y borra las respuestas');
  await s2.ctx.close();

  // 3) sin JavaScript: el test se oculta y se ofrece el contacto
  const ctx3 = await b.newContext({ javaScriptEnabled: false });
  await ctx3.route('http://estorkia.test/**', (r) => { const u = new URL(r.request().url()); let f = path.join(ROOT, u.pathname); if (u.pathname.endsWith('/')) f = path.join(f, 'index.html'); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'text/plain' }) : r.fulfill({ status: 404, body: '' }); });
  const p3 = await ctx3.newPage(); await p3.goto('http://estorkia.test/');
  ok(!(await p3.isVisible('.quiz-form')) && (await p3.isVisible('.quiz-noscript')), 'sin JavaScript: aviso y enlace al contacto');
  await ctx3.close();

  await b.close();
  console.log(fails ? `${fails} pruebas fallan` : 'todas las pruebas pasan');
  process.exit(fails ? 1 : 0);
})();
