// Estados de cada escena por posición de scroll (un caso por escena; las tareas siguientes añaden las suyas).
// Uso: node src/test-escenas.js [carpeta-capturas]   (con carpeta: capturas de cada escena a 0, 25, 50, 75 y 100 %)
// Exporta stateAt(page, sectionSelector, progress) para reutilizarla.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { serve } = require('./test/servidor.js');

/* Lleva el scroll a la fracción `progress` (0..1) del recorrido de la escena de la sección y lee su estado.
   Con el motor montado, el recorrido es el del ScrollTrigger de la escena (el primero cuyo trigger está dentro de
   la sección); sin motor (reducido), de cuando la sección toca el borde de arriba a cuando sale por arriba.
   Devuelve los data-* de la sección y, en coordenadas de su ilustración (0 arriba, 1 abajo):
     storkY     centro vertical de la cigüeña que más se ve (posada o en vuelo)
     standOp / flyOp   opacidad efectiva de cada cigüeña (0 si no se pinta)
     depth      { "0.2": ty, "0.5": ty, "1": ty }: desplazamiento vertical medio de las capas [data-depth] en unidades del lienzo SVG
     textTransform     transform calculado del primer titular
     textTop    posición del primer titular en el documento (px): si el texto no se mueve, no cambia con el scroll
     flyRot     giro de la cigüeña en vuelo según GSAP (null sin motor) */
async function stateAt(page, sectionSelector, progress) {
  await page.evaluate(({ sel, f }) => {
    const sec = document.querySelector(sel);
    const st = window.ScrollTrigger && ScrollTrigger.getAll().find((s) => s.trigger && sec.contains(s.trigger));
    let y;
    if (st) y = st.start + (st.end - st.start) * f;
    else { const top = sec.getBoundingClientRect().top + scrollY; y = top + sec.offsetHeight * f; }
    scrollTo(0, Math.max(0, y));
  }, { sel: sectionSelector, f: progress });
  await page.waitForTimeout(1400); // el scrub va con retraso (≤ 0,6 s) y Lenis suaviza
  return page.evaluate((sel) => {
    const sec = document.querySelector(sel);
    const stand = sec.querySelector('.stork-stand'), fly = sec.querySelector('.stork-fly');
    const art = (stand || fly)?.ownerSVGElement || sec.querySelector('svg[aria-hidden]') || sec;
    const box = art.getBoundingClientRect();
    const opacity = (el) => {
      let op = 1;
      for (let e = el; e && e !== sec.parentElement; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.display === 'none' || s.visibility === 'hidden') return 0;
        op *= parseFloat(s.opacity);
      }
      return op;
    };
    const standOp = stand ? opacity(stand) : 0, flyOp = fly ? opacity(fly) : 0;
    const best = flyOp > standOp ? fly : stand;
    let storkY = null;
    if (best) { const r = best.getBoundingClientRect(); storkY = (r.top + r.height / 2 - box.top) / box.height; }
    const depth = {};
    for (const g of sec.querySelectorAll('[data-depth]')) {
      const m = g.transform && g.transform.baseVal.consolidate();
      const ty = m ? m.matrix.f : new DOMMatrix(getComputedStyle(g).transform === 'none' ? undefined : getComputedStyle(g).transform).f;
      (depth[g.dataset.depth] ||= []).push(ty);
    }
    for (const k in depth) depth[k] = depth[k].reduce((a, b) => a + b, 0) / depth[k].length;
    const h = sec.querySelector('h1, h2');
    const flyRot = fly && window.gsap ? Number(gsap.getProperty(fly, 'rotation')) : null;
    return { ...sec.dataset, storkY, standOp, flyOp, depth, flyRot, scrollY,
      textTransform: h ? getComputedStyle(h).transform : null, textTop: h ? h.getBoundingClientRect().top + scrollY : null };
  }, sectionSelector);
}

const textTransform = (p, sel) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).transform, sel);

module.exports = { stateAt };

if (require.main === module) (async () => {
  const SHOTS = process.argv[2];
  let fails = 0;
  const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLA'} ${m}`); if (!c) fails++; };
  const b = await chromium.launch();
  const abrir = async (opts) => {
    const ctx = await b.newContext(opts);
    await ctx.route('http://estorkia.test/**', serve);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    return { ctx, p, errs };
  };
  const shoot = async (p, sel, n) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const f of [0, 0.25, 0.5, 0.75, 1]) { await stateAt(p, sel, f); await p.screenshot({ path: path.join(SHOTS, `${n}-${Math.round(f * 100)}.png`) }); }
  };

  // ── E1 hero: la cigüeña despega con el sobre y las capas se desplazan; el texto no se mueve ──
  for (const [w, h, n] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    const { ctx, p, errs } = await abrir({ viewport: { width: w, height: h } });
    await p.goto('http://estorkia.test/', { waitUntil: 'load' });
    await p.waitForFunction(() => document.documentElement.classList.contains('motion-on') && window.ScrollTrigger
      && ScrollTrigger.getAll().some((s) => document.querySelector('.hero').contains(s.trigger)), null, { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelector('.hero').dataset.scene === 'hero'), `${n} hero: la sección lleva data-scene="hero"`);
    const s0 = await stateAt(p, '.hero', 0), s5 = await stateAt(p, '.hero', 0.5), s1 = await stateAt(p, '.hero', 1);
    ok(s0.standOp > 0.99 && s0.flyOp < 0.01, `${n} hero: al principio solo se ve la cigüeña posada (posada ${s0.standOp.toFixed(2)}, en vuelo ${s0.flyOp.toFixed(2)})`);
    ok(s5.standOp > 0.99, `${n} hero: a mitad del recorrido sigue posada (el despegue es en el 60-100 %)`);
    ok(s1.flyOp > 0.99 && s1.standOp < 0.01, `${n} hero: al final vuela (en vuelo ${s1.flyOp.toFixed(2)}, posada ${s1.standOp.toFixed(2)})`);
    ok(s1.storkY < s0.storkY, `hero: la cigüeña despega con el scroll (${n}: ${s0.storkY?.toFixed(2)} → ${s1.storkY?.toFixed(2)})`);
    const d0 = s0.depth, d1 = s1.depth;
    ok(d1['1'] < d1['0.5'] && d1['0.5'] < d1['0.2'] && d1['0.2'] < 0 && Math.abs(d0['1']) < 0.5,
      `${n} hero: las capas suben más cuanto más cerca (0,2: ${d1['0.2']?.toFixed(1)}, 0,5: ${d1['0.5']?.toFixed(1)}, 1: ${d1['1']?.toFixed(1)} u. del lienzo)`);
    ok(await textTransform(p, '.hero h1') === 'none' && s5.textTransform === 'none' && s1.textTransform === 'none'
      && Math.abs(s5.textTop - s0.textTop) < 0.5 && Math.abs(s1.textTop - s0.textTop) < 0.5,
      `${n} hero: el texto no se mueve con el scroll (H1 en el documento: ${s0.textTop} / ${s5.textTop} / ${s1.textTop} px)`);
    await shoot(p, '.hero', `hero-${n}`);
    ok(errs.length === 0, `${n} hero: sin errores de JavaScript ${errs.join(' | ')}`);
    await ctx.close();
  }
  // La garantía (la promesa) cabe en el primer pantallazo en escritorios bajos
  for (const [w, h] of [[1440, 900], [1280, 800]]) {
    const { ctx, p } = await abrir({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await p.goto('http://estorkia.test/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    const pill = await p.evaluate(() => Math.round(document.querySelector('.hero-fact').getBoundingClientRect().bottom));
    ok(pill <= h, `${w}×${h} hero: la garantía cabe en el primer pantallazo (borde inferior ${pill} ≤ ${h})`);
    await ctx.close();
  }
  // El motor puede montar mientras la intro está a medias (o con el scroll restaurado al recargar): la escena no
  // debe leer sus valores de partida de las animaciones de la intro
  for (const [w, h, n] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    for (const [desde, nombre] of [[1500, 'recargando con el scroll más abajo'], [0, 'recargando arriba, con la intro']]) {
      const { ctx, p, errs } = await abrir({ viewport: { width: w, height: h } });
      await p.goto('http://estorkia.test/', { waitUntil: 'load' });
      await p.waitForTimeout(800);
      await p.evaluate((y) => scrollTo(0, y), desde); await p.waitForTimeout(400);
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => document.documentElement.classList.contains('motion-on') && !document.documentElement.classList.contains('with-splash')
        && ScrollTrigger.getAll().some((s) => document.querySelector('.hero').contains(s.trigger)), null, { timeout: 8000 }).catch(() => {});
      const a = await stateAt(p, '.hero', 0), m = await stateAt(p, '.hero', 0.6), z = await stateAt(p, '.hero', 0);
      ok(a.standOp > 0.99 && a.flyOp < 0.01 && z.standOp > 0.99 && z.flyOp < 0.01 && m.flyRot !== null && Math.abs(m.flyRot) < 0.5,
        `${n} hero ${nombre}: al volver arriba la cigüeña está posada (${a.standOp.toFixed(2)}, ${z.standOp.toFixed(2)}) y al 60 % el vuelo empieza sin giro (${m.flyRot?.toFixed(2)}°)`);
      ok(errs.length === 0, `${n} hero ${nombre}: sin errores de JavaScript ${errs.join(' | ')}`);
      await ctx.close();
    }
  }
  // reducido: ilustración fija, la cigüeña posada; nada se mueve
  {
    const { ctx, p } = await abrir({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await p.goto('http://estorkia.test/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const s0 = await stateAt(p, '.hero', 0), s1 = await stateAt(p, '.hero', 1);
    ok(s1.standOp > 0.99 && s1.flyOp === 0 && Math.abs(s0.storkY - s1.storkY) < 1e-4 && Math.abs(s1.depth['1']) < 0.01, 'reducido hero: ilustración fija con la cigüeña posada');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} pruebas fallan` : 'todas las pruebas pasan');
  process.exit(fails ? 1 : 0);
})();
