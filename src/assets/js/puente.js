// Escena de «De tu proyecto al cobro», dibujada en un lienzo 2D, sin librerías.
// Los papeles vuelan sobre el agua y se colocan hasta formar el puente; la cigüeña lo cruza con el proyecto en el pico.
// No se mueve sola: la mueve quien baja por la página, y al parar se para.
// EstorkiaPuente(lienzo, { marco, alMover(avance) }) → { objetivo(avance), fija(avance, segundos) }; el puente se construye entre 0 y 1.
window.EstorkiaPuente = function (lienzo, ajustes) {
  "use strict";
  const equis = (f) => ox + f * ow; // los pasos se reparten a lo ancho de ajustes.marco
  const g = lienzo.getContext("2d"); if (!g) return null;
  const C = { noche: "#14243a", marino: "#1d3557", coral: "#e76f51", teja: "#b4462a", crema: "#f7f4ee", cielo: "#a8c5da" };
  const mez = (a, b, t) => a + (b - a) * t, corta = (x) => Math.min(1, Math.max(0, x)), suave = (x) => { x = corta(x); return x * x * (3 - 2 * x); };
  let sem = 11; const azar = () => { sem = (sem * 16807) % 2147483647; return (sem - 1) / 2147483646; }, entre = (a, b) => a + azar() * (b - a);
  const tono = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return `rgb(${x.map((v, i) => Math.round(mez(v, y[i], t))).join()})`; };

  let ox = 0, ow = 0, espejo, folio, W = 0, H = 0, D = 1, U = 1, movil = false, agua = 0, tabla = 0, fondo, ciudad, piezas = [], sueltos = [], X0 = 0, X1 = 0;
  let r = null, p = 0, meta = 0, t = 0, antes = 0, id = 0;
  const nubes = Array.from({ length: 9 }, () => ({ x: azar(), y: entre(.08, .5), w: entre(.1, .24), v: entre(.002, .006), a: entre(.1, .32) }));
  const trozos = Array.from({ length: 70 }, (_, i) => ({ a: entre(-3.1, 0), r: entre(.5, 2.7), g: entre(2, 6), d: entre(0, 6), c: [C.crema, C.coral, "#ffd08a", C.cielo][i % 4] }));
  const arco = (x) => { const u = (x - (X0 + X1) / 2) / ((X1 - X0) / 2); return tabla - Math.max(0, 1 - u * u) * (tabla * (movil ? .7 : .74)); };

  const nuevo = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const k = c.getContext("2d"); k.scale(D, D); return [c, k]; };
  function monte(k, base, alto, f, s, color) {
    k.fillStyle = color; k.beginPath(); k.moveTo(-60, agua); for (let x = -60; x <= W + 60; x += 6) { const v = x / (movil ? 420 : 760) * f + s; k.lineTo(x, agua - base - alto * (Math.sin(v) * .5 + Math.sin(v * 2.3 + 1) * .28 + Math.sin(v * 5.1 + 2) * .12 + Math.sin(v * 13) * .03 + .5)); } k.lineTo(W + 60, agua); k.fill();
  }
  function decorado() {
    let k; [fondo, k] = nuevo(W, agua);
    const c = k.createLinearGradient(0, 0, 0, agua); [[0, C.marino], [.34, "#3f5680"], [.58, "#a06b80"], [.78, C.coral], [1, "#ffc38a"]].forEach((x) => c.addColorStop(...x)); k.fillStyle = c; k.fillRect(0, 0, W, agua);
    k.fillStyle = C.crema; for (let i = 0; i < 46; i++) { k.globalAlpha = entre(.15, .7); k.beginPath(); k.arc(azar() * W, azar() * agua * .3, entre(.5, 1.3), 0, 7); k.fill(); }
    const sx = equis(.46), sy = agua - 34 * U, r = 74 * U; // el sol, medio hundido, con aros planos
    [[3.4, .1], [2.5, .13], [1.7, .2]].forEach(([m, a]) => { k.globalAlpha = a; k.fillStyle = "#ffe0ae"; k.beginPath(); k.arc(sx, sy, r * m, 0, 7); k.fill(); }); k.globalAlpha = 1; k.fillStyle = "#fff0cf"; k.beginPath(); k.arc(sx, sy, r, 0, 7); k.fill();
    // Vitoria: tejados, ventanas con luz y las torres
    [ciudad, k] = nuevo(W + 120, agua); const c0 = equis(movil ? .74 : .8), fin = W + 110;
    const casa = (x, w, h, col, tej) => { const y = agua - h; k.fillStyle = col; k.fillRect(x, y, w, h); k.fillStyle = tej; k.beginPath(); k.moveTo(x - 2 * U, y); k.lineTo(x + w / 2, y - w * .36); k.lineTo(x + w + 2 * U, y); k.fill(); for (let a = y + 9 * U; a < agua - 9 * U; a += 13 * U) for (let b = x + 5 * U; b < x + w - 7 * U; b += 10 * U) { const l = azar(); k.fillStyle = l > .42 ? (l > .75 ? "#ffd89b" : "#f2a269") : "rgba(20,36,58,.35)"; k.fillRect(b, a, 4 * U, 6.5 * U); } };
    const torre = (x, w, h, col) => { const y = agua - h; k.fillStyle = col; k.fillRect(x - w / 2, y, w, h); k.fillRect(x - w * .62, y - 3 * U, w * 1.24, 5 * U); k.fillRect(x - w * .38, y - w * .8, w * .76, w * .8); k.fillStyle = C.noche; k.beginPath(); k.moveTo(x - w * .46, y - w * .8); k.lineTo(x, y - w * 2.7); k.lineTo(x + w * .46, y - w * .8); k.fill(); k.fillRect(x - .8 * U, y - w * 3.1, 1.6 * U, w * .5); k.fillStyle = "#ffd89b"; for (const b of [-.2, .2]) { k.beginPath(); k.arc(x + b * w, y + w * .5, w * .1, Math.PI, 0); k.fillRect(x + b * w - w * .1, y + w * .5, w * .2, w * .32); k.fill(); } k.beginPath(); k.arc(x, y - w * .4, w * .13, 0, 7); k.fill(); };
    for (let x = c0 + 30 * U; x < fin; x += entre(15, 24) * U) casa(x, entre(22, 32) * U, entre(56, 104) * U, "#4a5a7c", "#6d4351");
    torre(c0 + 72 * U, 25 * U, 152 * U, "#6b6580"); torre(c0 + 176 * U, 22 * U, 128 * U, "#6b6580"); torre(c0 + 300 * U, 27 * U, 164 * U, "#6b6580");
    for (let x = c0 - 6 * U; x < fin; x += entre(20, 30) * U) casa(x, entre(28, 40) * U, entre(30, 66) * U, ["#2f466d", "#38507a", "#294062"][Math.floor(azar() * 3)], ["#a2452f", "#8f3d2b", "#b8543a"][Math.floor(azar() * 3)]);
    k.fillStyle = C.noche; k.beginPath(); k.moveTo(c0 - 46 * U, agua); k.quadraticCurveTo(c0 - 16 * U, agua - 11 * U, c0 + 26 * U, agua - 12 * U); k.lineTo(fin + 10, agua - 12 * U); k.lineTo(fin + 10, agua); k.fill();
  }
  function obra() { // cada pieza del puente sale siendo un papel
    piezas = []; const paso = (movil ? 11 : 15) * U, izq = movil ? -20 : Math.min(-20, X0 - 200), der = movil ? W + 20 : W + 20;
    const mete = (x, y, w, h, r, c, o) => piezas.push({ x, y, w, h, r, c, o });
    for (const x of [X0 + 34 * U, equis(.375), equis(.625), X1 - 34 * U]) for (let y = tabla + 14 * U, i = 0; y < agua + 4 * U; y += 13 * U, i++) mete(x, y + 5 * U, (24 + i * 2.5) * U, 12.4 * U, 0, i % 2 ? "#d8c3ab" : "#e8d8c4", 0);
    const n = Math.round((X1 - X0) / ((movil ? 26 : 34) * U)); for (let i = 1; i < n; i++) { const x = mez(X0, X1, i / n), a = arco(x); mete(x, (a + tabla) / 2, 2.6 * U, tabla - a, 0, "#f3947a", 1); }
    const m = movil ? 40 : 64; for (let i = 0; i <= m; i++) { const x = mez(X0, X1, i / m), r = Math.atan2(arco(x + 1) - arco(x - 1), 2); mete(x, arco(x), (X1 - X0) / m / Math.max(.3, Math.cos(r)) * 1.08, 12 * U, r, i % 2 ? C.coral : "#ec7d60", 2); }
    for (let x = izq; x <= der; x += paso) { mete(x, tabla + 5 * U, paso * 1.04, 13 * U, 0, C.coral, 3); if (!movil) mete(x, tabla - 9 * U, 1.6 * U, 14 * U, 0, "#f6b7a4", 3); }
    piezas.forEach((q) => { q.a = entre(0, 6.28); q.rx = entre(.1, 1); q.cy = entre(.1, .72); q.v = entre(.08, .25) * (azar() > .3 ? 1 : -1); q.g = entre(.5, 1.7); q.d = azar(); q.gi = entre(-3, 3); });
    sueltos = Array.from({ length: movil ? 22 : 46 }, () => ({ a: entre(0, 6.28), rx: entre(.2, 1.1), cy: entre(.06, .8), v: entre(.06, .2), g: entre(.5, 1.5), d: azar(), s: entre(.8, 1.7) }));
  }
  function mide() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return; W = w; H = h; D = Math.min(w > 760 ? 1.5 : 2, devicePixelRatio || 1); const m = ajustes.marco.getBoundingClientRect(); ox = m.left - lienzo.getBoundingClientRect().left; ow = m.width; lienzo.width = Math.round(W * D); lienzo.height = Math.round(H * D);
    movil = W <= 760; U = movil ? H / 430 : H / 560; tabla = H * .64; agua = H * .82; X0 = equis(movil ? .02 : .035); X1 = equis(movil ? .98 : .965); sem = 11; decorado(); obra(); papel();
    espejo = document.createElement("canvas"); espejo.width = Math.ceil(W / 2); espejo.height = Math.ceil(agua / 2);
  }

  function papel() { // la hoja escrita se dibuja una vez y luego se estampa
    const w = 30 * U, h = 42 * U; let k; [folio, k] = nuevo(w, h); k.fillStyle = "#fffaf0"; k.fillRect(0, 0, w, h); k.fillStyle = C.coral; k.fillRect(w * .16, h * .12, w * .34, h * .07); k.fillStyle = "#aab6c6"; for (let i = 0; i < 5; i++) k.fillRect(w * .16, h * .3 + i * h * .12, w * (i % 2 ? .52 : .68), h * .04);
  }
  function hoja(x, y, w, h, r, giro) { // un papel que da vueltas en el aire
    const c = Math.cos(giro); g.save(); g.translate(x, y); g.rotate(r); g.scale(Math.max(.08, Math.abs(c)), 1); if (c > 0) g.drawImage(folio, -w / 2, -h / 2, w, h); else { g.fillStyle = "#d9d3cf"; g.fillRect(-w / 2, -h / 2, w, h); } g.restore();
  }
  const pluma = (x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v]; g.moveTo(x, y); g.bezierCurveTo(...P(l * .3, -w), ...P(l * .85, -w * .9), ...P(l, 0)); g.bezierCurveTo(...P(l * .85, w * .75), ...P(l * .3, w), x, y); };
  function ala(f, cerca) { // el ala: brazo y mano se pliegan por separado; plumas negras detrás, coberteras blancas delante
    const a = Math.sin(f) * .95 + .28, b = Math.sin(f - .85) * 1.05 + .2, L = cerca ? 62 : 55, br = .46, pt = (s) => { const u = Math.min(s, br), v = Math.max(0, s - br); return [9 - u * 4 - v * 22 - (cerca ? 0 : -5), -5 - L * (Math.sin(a) * u + Math.sin(b) * v) - (cerca ? 0 : 1)]; };
    g.save(); g.fillStyle = cerca ? C.noche : "#2c3d57"; g.beginPath();
    for (let i = 0; i <= 15; i++) { const s = i / 15, [x, y] = pt(s), dir = s < br ? a : b, k = Math.pow(s, 2.2); pluma(x, y, Math.PI + Math.sign(dir || 1) * k * Math.min(1.25, Math.abs(Math.sin(dir)) * 1.5), mez(26, 31, Math.sin(s * 3)), 2.9); } g.fill();
    g.fillStyle = cerca ? "#ffffff" : "#d5dbe4"; g.beginPath(); const N = 14; for (let i = 0; i <= N; i++) { const [x, y] = pt(i / N * .97); i ? g.lineTo(x + 1.5, y) : g.moveTo(x + 1.5, y); } for (let i = N; i >= 0; i--) { const s = i / N * .97, [x, y] = pt(s), w = mez(18, 4, Math.pow(s, 1.4)); g.quadraticCurveTo(x - w - 3, y + 1.5, x - w, y - .4); } g.closePath(); g.fill(); g.restore();
  }
  function ciguena(x, y, e, giro) {
    const f = t * 6.2, sube = Math.sin(f) * 2.4; g.save(); g.translate(x, y + sube * e); g.rotate(giro); g.scale(e, e); g.lineCap = "round"; g.lineJoin = "round";
    ala(f, false);
    g.strokeStyle = "#e2553a"; g.lineWidth = 2; for (const d of [0, 2.4]) { g.beginPath(); g.moveTo(-20, 3 + d); g.lineTo(-52, 6.5 + d + Math.sin(f - 1) * .8); g.lineTo(-59, 5 + d); g.stroke(); }
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(-37, -1); g.bezierCurveTo(-24, -10, 4, -13, 18, -7.5); g.bezierCurveTo(28, -5, 36, -8.5, 44, -10); g.bezierCurveTo(47, -14, 55, -14, 57, -9.5); g.bezierCurveTo(57, -5.5, 52, -4.5, 47, -4.8); g.bezierCurveTo(38, -2, 30, 2.5, 21, 5.5); g.bezierCurveTo(8, 11.5, -14, 9.5, -37, -1); g.fill();
    g.fillStyle = "rgba(168,197,218,.5)"; g.beginPath(); g.moveTo(-34, .5); g.bezierCurveTo(-14, 6, 8, 6.5, 24, 1.5); g.bezierCurveTo(10, 11.5, -14, 9.5, -34, .5); g.fill();
    g.fillStyle = "#e2553a"; g.beginPath(); g.moveTo(55.5, -11.5); g.lineTo(84, -5.6); g.lineTo(55.5, -5.8); g.fill(); g.fillStyle = C.noche; g.beginPath(); g.arc(51.6, -10, 1.35, 0, 7); g.fill();
    g.save(); g.translate(78, -6); g.rotate(Math.sin(t * 2.4) * .16 + .1); g.strokeStyle = "#e2553a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, 11); g.moveTo(0, 0); g.lineTo(7, 11); g.stroke(); // el proyecto, colgado del pico
    g.fillStyle = "#fffaf0"; g.fillRect(-12, 10, 24, 32); g.fillStyle = C.coral; g.fillRect(-8, 14.5, 10, 2.6); for (let i = 0; i < 4; i++) { g.fillStyle = p * 4 > i + .8 ? C.teja : "#c4ccd6"; g.fillRect(-8, 21 + i * 4.6, i % 2 ? 12 : 16, 2); } g.restore();
    ala(f, true); g.restore();
  }

  function dibuja() {
    if (!W) return; g.setTransform(D, 0, 0, D, 0, 0); const dx = (p - .5) * 26 * U;
    g.drawImage(fondo, 0, 0, W, agua);
    nubes.forEach((n) => { const w = n.w * Math.max(W, 700), x = ((n.x + t * n.v) % 1.3 - .15) * W - dx * .3, y = n.y * agua, h = w * .055; g.globalAlpha = n.a; g.fillStyle = n.y > .3 ? "#ffd9b8" : "#c9d3e4"; g.beginPath(); g.roundRect(x, y, w, h, h); g.roundRect(x + w * .18, y - h * .8, w * .5, h, h); g.roundRect(x + w * .34, y + h * .8, w * .56, h, h); g.fill(); }); g.globalAlpha = 1;
    g.save(); g.translate(-dx * .5, 0); monte(g, 30 * U, 100 * U, 1, 2.2, "#c0676a"); g.translate(-dx * .5, 0); monte(g, 14 * U, 78 * U, 1.5, 5.1, "#7d5a78"); g.translate(-dx * .4, 0); monte(g, 0, 50 * U, 2.1, 1.3, "#43527a"); g.restore();
    g.drawImage(ciudad, -dx * .4 - 10, 0, W + 120, agua);

    const vuela = suave(p * 4), xc = p < .25 ? mez(-.16, .125, vuela) : .125 + .25 * (p * 4 - 1), frente = equis(xc) + (movil ? 70 : 170) * U + (p > .75 ? (p - .75) * 4 * W * .4 : 0);
    const cx = mez(equis(.55), equis(.8), p), orden = [];
    piezas.forEach((q) => { const k = suave((frente - q.x - q.d * 70 * U) / (190 * U)); if (k >= 1) { g.fillStyle = q.c; if (q.r) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.restore(); } else g.fillRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h); } else orden.push([q, k]); });
    const pw = 15 * U, ph = 21 * U;
    for (const [q, k] of orden) {
      const a = q.a + t * q.v, x0 = cx + Math.cos(a) * q.rx * (movil ? W * .62 : W * .42), y0 = q.cy * tabla * 1.05 + Math.sin(a * 1.7 + q.d * 6) * 16 * U, gi = t * q.g + q.d * 6;
      if (k <= 0) { hoja(x0, y0, pw, ph, q.gi + t * .2 * q.g, gi); continue; }
      const x = mez(x0, q.x, k), y = mez(y0, q.y, k) - Math.sin(k * Math.PI) * 60 * U, r = mez(q.gi, q.r, k), kt = suave((k - .72) / .28), w = mez(pw, q.w, kt), h = mez(ph, q.h, kt), c = mez(Math.max(.1, Math.abs(Math.cos(gi))), 1, k);
      g.save(); g.translate(x, y); g.rotate(r); g.scale(c, 1); g.fillStyle = k > .45 ? tono("#fffaf0", q.c[0] === "#" ? q.c : C.coral, suave((k - .45) / .5)) : "#fffaf0"; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    }
    sueltos.forEach((s, i) => { const v = i % 6 ? 1 - suave((p - .55) / .4) : 1 - .6 * p; if (v < .02) return; const a = s.a + t * s.v; hoja(cx + Math.cos(a) * s.rx * W * .5, s.cy * tabla + Math.sin(a * 2) * 14 * U, pw * s.s * v, ph * s.s * v, s.a + t * .3 * s.g, t * s.g + s.d * 6); });
    const alto = tabla - (movil ? 118 : 132) * U - Math.sin(corta(p * 4 / 4) * Math.PI) * 26 * U + Math.sin(t * 1.1) * 5 * U;
    ciguena(equis(xc) - (p > .75 ? (p - .75) * 4 * 215 * U : 0), alto - (p > .75 ? (p - .75) * 4 * (movil ? 6 : 12) * U : 0), (movil ? 1.02 : 1.38) * U, -.06 + Math.sin(t * .9) * .03);
    const b = suave((p - .9) / .1); if (b > 0) trozos.forEach((c) => { const R = c.r * 78 * U * b, x = equis(.875) + Math.cos(c.a) * R, y = tabla - 96 * U + Math.sin(c.a) * R + Math.sin(t * 1.2 + c.d) * 4 * U; if (y > tabla - 6) return; g.save(); g.translate(x, y); g.rotate(c.d + t * .6); g.scale(1, Math.cos(t * c.g * .5 + c.d)); g.globalAlpha = b; g.fillStyle = c.c; g.fillRect(-3.4 * U, -5 * U, 6.8 * U, 10 * U); g.restore(); });

    // El agua: lo de arriba del revés, en tiras que ondulan
    const e = espejo.getContext("2d"); e.drawImage(lienzo, 0, 0, W * D, agua * D, 0, 0, espejo.width, espejo.height);
    const alt = H - agua, tira = 3; for (let y = 0; y < alt; y += tira) { const u = y / alt, o = Math.sin(y * .32 / U + t * 2.2) * (1 + u * 7) * U + Math.sin(y * .11 / U - t * 1.3) * u * 5 * U, sy = Math.max(0, agua - (y + tira) * 2.1); g.drawImage(espejo, 0, sy / 2, W / 2, tira * 1.05, o - 8, agua + y, W + 16, tira + .6); }
    const c = g.createLinearGradient(0, agua, 0, H); c.addColorStop(0, "rgba(29,53,87,.12)"); c.addColorStop(.6, "rgba(29,53,87,.5)"); c.addColorStop(1, C.marino); g.fillStyle = c; g.fillRect(0, agua, W, alt + 1);
    g.fillStyle = "#ffe0b0"; const sx = equis(.46); for (let i = 0; i < 13; i++) { const u = i / 13, w = (90 - u * 50) * U * (.6 + .4 * Math.sin(t * 1.7 + i * 2.1)); g.globalAlpha = .5 * (1 - u); g.beginPath(); g.roundRect(sx - w / 2 + Math.sin(t + i) * 8 * U, agua + 4 * U + u * alt * .85, w, 2 * U, U); g.fill(); } g.globalAlpha = 1;
  }
  // El tiempo de la escena (alas, papeles, agua) también sale del avance: r sigue a la página con suavidad y luego descansa.
  const pon = (x) => { r = x; p = corta(r); t = 4 + r * 13; };
  function cuadro(ahora) {
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; const d = meta - r;
    if (Math.abs(d) < .0006) { pon(meta); id = 0; } else { pon(r + d * (1 - Math.exp(-dt * 8))); id = requestAnimationFrame(cuadro); }
    dibuja(); if (ajustes.alMover) ajustes.alMover(p);
  }
  mide(); dibuja(); new ResizeObserver(() => { if (lienzo.clientWidth !== W || lienzo.clientHeight !== H) { mide(); dibuja(); } }).observe(lienzo);
  return {
    objetivo(a) { meta = a; if (r === null) { pon(a); dibuja(); if (ajustes.alMover) ajustes.alMover(p); } else if (!id && a !== r) { antes = performance.now(); id = requestAnimationFrame(cuadro); } },
    fija(a, s) { p = a; t = s; dibuja(); }
  };
};
