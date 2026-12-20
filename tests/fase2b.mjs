// Pruebas propias de la fase 2B: calendario de ayudas.
// Se construye una web aparte con los borradores visibles (como la vista previa), sin tocar _site.
import fs from "node:fs";
import path from "node:path";
import { ayudasDelMes, mesInicial, estado, MESES } from "../src/assets/js/calendario-logica.js";
import { TERRITORIOS, NECESIDADES } from "../src/assets/js/tablero-logica.js";
import { textoNumero } from "../src/assets/js/calendario-textos.js";
import { AxeBuilder } from "@axe-core/playwright";

const WEB = "/tmp/estorkia-2b";
const fijar = async (p, dia) => p.clock.setFixedTime(new Date(`${dia}T11:00:00+01:00`));

export async function fase2b({ anota, nav, sh, OUT, servir, texto, RAIZ, base: baseReal }) {
  const r = sh(`npx @11ty/eleventy --output=${WEB}`, { MOSTRAR_BORRADORES: "1" });
  if (r.status !== 0) { anota("Calendario: web de prueba", false, (r.stdout + r.stderr).slice(-300)); return; }
  const datosReales = JSON.parse(fs.readFileSync("src/_data/ayudas-2027.json", "utf8"));
  // Con los borradores visibles, el navegador trabaja con todas las ayudas.
  const datos = { ...datosReales, ayudas: datosReales.ayudas.map((a) => ({ ...a, publicar: true })) };
  const conAyudas = new Set(datos.ayudas.flatMap((a) => a.meses));
  const { srv, base } = await servir(WEB, 0);
  const leer = (ruta) => fs.readFileSync(path.join(WEB, ruta), "utf8");
  const nuevo = async (ancho = 1280, opciones = {}) => { const c = await nav.newContext({ viewport: { width: ancho, height: 900 }, ...opciones }); const p = await c.newPage(); return { c, p }; };
  const numeros = (p) => p.$$eval(".cal-completo [data-num]", (xs) => xs.map((x) => x.textContent.trim()));
  const elegido = (p) => p.evaluate(() => {
    const a = document.querySelector('.cal-completo [data-casilla][aria-current="true"]');
    const visibles = [...document.querySelectorAll("[data-panel]")].filter((x) => !x.hidden && getComputedStyle(x).display !== "none");
    return { casilla: a?.dataset.casilla || null, paneles: visibles.map((x) => x.id) };
  });

  /* 1 y 2. Números de las doce casillas = ayudasDelMes, para todas las combinaciones de filtros */
  {
    const fallos = []; let combinaciones = 0; const hoy = "2027-01-02";
    const { c, p } = await nuevo(); await fijar(p, hoy);
    for (const t of ["", ...Object.keys(TERRITORIOS)]) for (const n of ["", ...Object.keys(NECESIDADES)]) {
      await p.goto(`${base}/convocatorias/?${new URLSearchParams({ ...(t && { territorio: t }), ...(n && { necesidad: n }) })}`);
      await p.evaluate(() => localStorage.clear());
      const vistos = await numeros(p); combinaciones++;
      MESES.forEach((_, i) => {
        const esperado = textoNumero(ayudasDelMes(datos, i + 1, { hoy, territorio: t ? TERRITORIOS[t] : null, necesidad: n || null }).length, !conAyudas.has(i + 1));
        if (vistos[i] !== esperado) fallos.push(`${t || "todos"}/${n || "todo"}/${MESES[i]}: «${vistos[i]}» y debería ser «${esperado}»`);
      });
    }
    const valores = {};
    for (const t of Object.keys(TERRITORIOS)) {
      await p.goto(`${base}/convocatorias/?territorio=${t}`); const v = await numeros(p);
      valores[t] = [parseInt(v[0]), parseInt(v[11])];
    }
    await c.close();
    const okEncargo = valores.alava.join() === "13,6" && valores.bizkaia.join() === "8,6" && valores.gipuzkoa.join() === "8,6";
    anota("Calendario: números de las 12 casillas = ayudasDelMes en todas las combinaciones de filtros", !fallos.length, fallos.slice(0, 5).join(" | ") || `${combinaciones} combinaciones × 12 meses`);
    anota("Calendario: valores del encargo el 02/01/2027 (Álava 13 y 6, Bizkaia 8 y 6, Gipuzkoa 8 y 6)", okEncargo,
      `Álava ${valores.alava.join(" y ")}, Bizkaia ${valores.bizkaia.join(" y ")}, Gipuzkoa ${valores.gipuzkoa.join(" y ")}`);
  }

  /* 3. Reloj fijado: mes inicial, «Este mes», «Pasado» y estados */
  {
    const fallos = [], resumen = [];
    for (const dia of ["2026-12-28", "2027-01-02", "2027-02-16", "2027-07-01", "2028-01-01"]) {
      const { c, p } = await nuevo(); await fijar(p, dia);
      await p.goto(base + "/convocatorias/");
      const m = mesInicial(dia, datos.anio), e = await elegido(p);
      if (e.casilla !== MESES[m - 1] || e.paneles.join() !== MESES[m - 1]) fallos.push(`${dia}: abre ${e.casilla}/${e.paneles} y debería ${MESES[m - 1]}`);
      const etiquetas = await p.$$eval(".cal-completo [data-etiqueta]", (xs) => xs.map((x) => x.textContent.replace(/^,\s*/, "").trim()));
      const [a, mm] = dia.split("-").map(Number);
      etiquetas.forEach((et, i) => {
        const esperada = a === datos.anio && mm === i + 1 ? "Este mes" : a > datos.anio || (a === datos.anio && i + 1 < mm) ? "Pasado" : "";
        if (et !== esperada) fallos.push(`${dia}: ${MESES[i]} dice «${et}» y debería «${esperada}»`);
      });
      const tarjetas = await p.$$eval(`#${MESES[m - 1]} [data-id]:not([hidden])`, (ls) => ls.map((l) => ({ id: l.dataset.id, txt: l.querySelector("[data-estado] span").textContent })));
      for (const t of tarjetas) {
        const es = estado(datos.ayudas.find((x) => x.id === t.id), dia, datos.anio);
        if (!es) fallos.push(`${dia}: «${t.id}» cerrada y visible`); else if (es.texto !== t.txt) fallos.push(`${dia}: «${t.id}» dice «${t.txt}»`);
      }
      resumen.push(`${dia.split("-").reverse().join("/")} → ${MESES[m - 1]}`);
      await c.close();
    }
    anota("Calendario con el reloj fijado: mes inicial, «Este mes», «Pasado» y plazos", !fallos.length, fallos.slice(0, 5).join(" | ") || resumen.join(", "));
  }

  /* 4, 5, 6 y 13. Dirección por mes, «atrás», dirección inventada, clics rápidos y anclas únicas */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    const errores = []; p.on("pageerror", (e) => errores.push(e.message)); p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
    await p.goto(base + "/convocatorias/#marzo");
    let e = await elegido(p); if (e.casilla !== "marzo" || e.paneles.join() !== "marzo") fallos.push(`entrar por #marzo: ${JSON.stringify(e)}`);
    await p.locator('.cal-completo [data-casilla="mayo"]').click();
    e = await elegido(p); if (e.casilla !== "mayo" || !p.url().endsWith("#mayo")) fallos.push("pulsar mayo");
    if (!(await p.evaluate(() => document.activeElement?.id === "titulo-mayo"))) fallos.push("el foco no va al título del panel");
    await p.goBack(); await p.waitForTimeout(150);
    e = await elegido(p); if (e.casilla !== "marzo" || e.paneles.join() !== "marzo") fallos.push(`«atrás» no vuelve a marzo: ${JSON.stringify(e)}`);
    await p.goForward(); await p.waitForTimeout(150);
    e = await elegido(p); if (e.casilla !== "mayo") fallos.push("«adelante» no vuelve a mayo");
    // Botones del panel: sin dar la vuelta al año.
    await p.goto(base + "/convocatorias/#enero");
    if (await p.locator("#enero [data-ir-mes]").count() !== 1 || await p.locator("#diciembre [data-ir-mes]").count() !== 1) fallos.push("enero o diciembre dan la vuelta al año");
    await p.locator("#enero .nav-sig").click(); e = await elegido(p); if (e.casilla !== "febrero") fallos.push("«Mes siguiente» desde enero");
    // Dirección inventada.
    // Carga nueva (no un simple cambio de ancla en la misma página).
    await p.goto("about:blank"); await p.goto(base + "/convocatorias/#mesfalso"); await p.waitForTimeout(100);
    e = await elegido(p); if (e.casilla !== "enero" || e.paneles.join() !== "enero") fallos.push(`#mesfalso abre ${e.casilla}`);
    // Diez meses muy rápido.
    await p.goto(base + "/convocatorias/");
    const orden = ["junio", "febrero", "noviembre", "abril", "diciembre", "marzo", "septiembre", "enero", "julio", "octubre"];
    for (const m of orden) await p.locator(`.cal-completo [data-casilla="${m}"]`).dispatchEvent("click");
    await p.waitForTimeout(900);
    e = await elegido(p); if (e.casilla !== "octubre" || e.paneles.join() !== "octubre") fallos.push(`tras 10 clics: ${JSON.stringify(e)}`);
    const pos = await p.evaluate(() => { const s = document.querySelector(".cal-completo .cal-ciguena").getBoundingClientRect(), t = document.querySelector('.cal-completo [data-mes="10"]').getBoundingClientRect(); return { dx: Math.abs(s.right - t.right), dy: Math.abs(s.bottom - t.top) }; });
    if (pos.dx > 12 || pos.dy > 40) fallos.push(`la cigüeña no acaba en octubre (${Math.round(pos.dx)}, ${Math.round(pos.dy)})`);
    if (errores.length) fallos.push("errores: " + errores.slice(0, 2).join(" | "));
    await c.close();
    // Anclas: sin repetidas y los meses no chocan con #calendario ni con el listado.
    const ids = [...leer("convocatorias/index.html").matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
    const repetidos = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (repetidos.length) fallos.push(`anclas repetidas: ${[...new Set(repetidos)].slice(0, 4).join(", ")}`);
    if (!ids.includes("calendario") || MESES.some((m) => !ids.includes(m))) fallos.push("faltan #calendario o algún mes");
    anota("Calendario: dirección por mes, «atrás» y «adelante», #mesfalso, 10 clics rápidos y anclas únicas", !fallos.length, fallos.slice(0, 5).join(" | ") || `${ids.length} anclas únicas; la cigüeña y el panel acaban en octubre`);
  }

  /* Filtros: los mismos que el listado, anuncio y territorio recordado */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/"); await p.evaluate(() => localStorage.clear()); await p.reload();
    await p.locator('label.chip:has-text("Gipuzkoa")').click(); await p.waitForTimeout(100);
    const n = parseInt((await numeros(p))[0]);
    const esperado = ayudasDelMes(datos, 1, { hoy: "2027-01-02", territorio: "Gipuzkoa" }).length;
    if (n !== esperado) fallos.push(`casilla de enero ${n} y debería ${esperado}`);
    const visiblesPanel = await p.locator("#enero [data-id]:not([hidden])").count();
    if (visiblesPanel !== Math.min(esperado, 12)) fallos.push(`panel con ${visiblesPanel} tarjetas`);
    const aviso = await p.locator("[data-cal-anuncio]").textContent();
    if (!/Gipuzkoa/.test(aviso) || !/enero/.test(aviso)) fallos.push(`anuncio «${aviso}»`);
    await p.goto(base + "/convocatorias/");
    if (!(await p.locator('input[name=territorio][value="gipuzkoa"]').isChecked()) || parseInt((await numeros(p))[0]) !== esperado) fallos.push("el territorio no se recuerda al volver");
    await p.evaluate(() => localStorage.clear());
    // «Ver las … restantes»: el foco va a la primera nueva.
    await p.goto(base + "/convocatorias/#junio");
    const grupo = p.locator('#junio [data-grupo="esperan"]');
    const antes = await grupo.locator("li:not([hidden])").count();
    const boton = grupo.locator("[data-ver-mas]");
    if (!(await boton.isVisible()) || antes !== 6) fallos.push(`grupo largo con ${antes} visibles y botón ${await boton.isVisible()}`);
    const textoBoton = await boton.textContent(); await boton.click();
    const despues = await grupo.locator("li:not([hidden])").count();
    if (textoBoton.trim() !== `Ver las ${despues - 6} restantes`) fallos.push(`botón «${textoBoton.trim()}» con ${despues} en total`);
    if (!(await p.evaluate(() => document.activeElement?.tagName === "SUMMARY"))) fallos.push("el foco no pasa a las nuevas");
    await c.close();
    anota("Calendario: filtros compartidos con el listado, anuncio, territorio recordado y «Ver las … restantes»", !fallos.length, fallos.join(" | ") || `Gipuzkoa en enero: ${esperado}; recordado al volver; junio pasa de 6 a ${despues}`);
  }

  /* 7. Teclado y nombres accesibles */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/");
    // Nombres accesibles reales (los que lee un lector de pantalla), no el texto del HTML.
    const nombres = [...(await p.locator(".cal-completo .cal-casillas").ariaSnapshot()).matchAll(/link "([^"]+)"/g)].map((x) => x[1]);
    if (!/^Enero, \d+ ayudas, Este mes$/.test(nombres[0])) fallos.push(`enero se llama «${nombres[0]}»`);
    if (!/^Marzo, \d+ ayudas$/.test(nombres[2])) fallos.push(`marzo se llama «${nombres[2]}»`);
    const link = p.getByRole("link", { name: /^Febrero, \d+ ayudas$/ });
    if (await link.count() !== 1) fallos.push("febrero no se encuentra por su nombre accesible");
    if (await p.locator("#enero").getByRole("link", { name: "Mes siguiente: febrero", exact: true, includeHidden: true }).count() !== 1) fallos.push("«Mes siguiente» de enero no se llama «Mes siguiente: febrero»");
    await p.locator('.cal-completo [data-casilla="enero"]').focus();
    await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
    if (!(await p.evaluate(() => document.activeElement?.dataset.casilla === "marzo"))) fallos.push("Tab no recorre las casillas en orden");
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    const e = await elegido(p);
    if (e.casilla !== "marzo" || !(await p.evaluate(() => document.activeElement?.id === "titulo-marzo"))) fallos.push("Intro no abre marzo con el foco en su título");
    const foco = await p.evaluate(() => { const el = document.querySelector('.cal-completo [data-casilla="abril"]'); el.focus(); const s = getComputedStyle(el); return [s.outlineStyle, parseFloat(s.outlineWidth)]; });
    if (foco[0] === "none" || foco[1] < 3) fallos.push(`foco de ${foco[1]} px`);
    const arbol = await p.locator(".cal-completo").ariaSnapshot();
    if (!/link "Enero, \d+ ayudas, Este mes"/.test(arbol) || !/heading "Ayudas de marzo de 2027 en Euskadi" \[level=3\]/.test(arbol)) fallos.push("árbol de accesibilidad");
    await c.close();
    anota("Calendario con teclado: Tab, Intro, foco en el panel y nombres accesibles «Enero, 13 ayudas, Este mes»", !fallos.length, fallos.join(" | ") || `«${nombres[0]}»`);
  }

  /* 8. Sin JavaScript y desde la portada */
  {
    const fallos = [];
    const { c, p } = await nuevo(1280, { javaScriptEnabled: false });
    await p.goto(base + "/convocatorias/");
    const visibles = await p.$$eval("[data-panel]", (ps) => ps.filter((x) => getComputedStyle(x).display !== "none").length);
    if (visibles !== 12) fallos.push(`sin JavaScript se ven ${visibles} meses`);
    const h3 = await p.$$eval("[data-panel] h3", (hs) => hs.map((h) => h.textContent));
    if (h3.length !== 12 || h3[0] !== "Ayudas de enero de 2027 en Euskadi") fallos.push("títulos de los meses");
    const href = await p.locator('.cal-completo [data-casilla="marzo"]').getAttribute("href");
    if (href !== "#marzo") fallos.push(`la casilla enlaza a ${href}`);
    await c.close();
    const { c: c2, p: p2 } = await nuevo(1280); await fijar(p2, "2027-01-02");
    await p2.goto(base + "/");
    await p2.locator('.cal-portada [data-casilla="marzo"]').click(); await p2.waitForLoadState("networkidle"); await p2.waitForTimeout(300);
    const e = await elegido(p2);
    const enVista = await p2.evaluate(() => { const r = document.getElementById("titulo-marzo").getBoundingClientRect(); return r.top >= 60 && r.bottom <= innerHeight; });
    if (!p2.url().endsWith("/convocatorias/#marzo") || e.casilla !== "marzo" || e.paneles.join() !== "marzo" || !enVista) fallos.push(`desde la portada: ${p2.url()} ${JSON.stringify(e)} en vista ${enVista}`);
    await c2.close();
    anota("Calendario sin JavaScript (12 meses legibles) y desde la portada (marzo abierto y a la vista)", !fallos.length, fallos.join(" | ") || "12 secciones con H3; portada → /convocatorias/#marzo");
  }

  /* 9. Cero ayudas publicadas (la web real de ahora) */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    const errores = []; p.on("pageerror", (e) => errores.push(e.message));
    await p.goto(baseReal + "/convocatorias/");
    const nums = await numeros(p);
    if (nums.length !== 12 || nums.some((x) => x !== "En revisión")) fallos.push(`casillas: ${[...new Set(nums)].join(", ")}`);
    if (!(await p.locator("#enero [data-panel-revision]").isVisible())) fallos.push("sin mensaje «Estamos revisando»");
    if (await p.locator("#enero [data-panel-cierre]").isVisible()) fallos.push("cierre visible sin ayudas");
    const portada = await nuevo(); await fijar(portada.p, "2027-01-02"); await portada.p.goto(baseReal + "/");
    const np = await portada.p.$$eval(".cal-portada [data-num]", (xs) => xs.map((x) => x.textContent));
    if (np.length !== 12 || np.some((x) => x !== "En revisión")) fallos.push("portada");
    await portada.c.close();
    if (errores.length) fallos.push(errores.join(" | "));
    await c.close();
    anota("Calendario con cero ayudas publicadas: completo, «En revisión» y «Estamos revisando las ayudas de este mes»", !fallos.length, fallos.join(" | ") || "12 casillas «En revisión», panel con mensaje y «Te llamamos»");
  }

  /* Movimiento reducido: sin vuelo ni entradas; la cigüeña ya posada */
  {
    const fallos = [];
    const { c, p } = await nuevo(1280, { reducedMotion: "reduce" }); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/");
    await p.locator('.cal-completo [data-casilla="agosto"]').click();
    const anim = await p.evaluate(() => document.querySelector(".cal-completo .cal-ciguena").getAnimations().length);
    const ocultas = await p.$$eval(".cal-completo .casilla", (ls) => ls.filter((l) => getComputedStyle(l).opacity !== "1").length);
    if (anim) fallos.push("la cigüeña vuela"); if (ocultas) fallos.push(`${ocultas} casillas ocultas`);
    if (await p.evaluate(() => document.querySelector(".cal").classList.contains("anima"))) fallos.push("entrada animada");
    await c.close();
    anota("Calendario con movimiento reducido: sin vuelo, sin entradas y nada oculto", !fallos.length, fallos.join(" | ") || "cigüeña posada sin animación");
  }

  /* SEO: jerarquía, texto, preguntas visibles = FAQPage, imagen para compartir y enlaces internos */
  {
    const fallos = [];
    const h = leer("convocatorias/index.html"), port = leer("index.html");
    if (!/<h2 id="titulo-calendario">Calendario de ayudas 2027<\/h2>/.test(h)) fallos.push("H2 del calendario");
    if ((h.match(/<h3 id="titulo-[a-z]+" tabindex="-1">Ayudas de [a-z]+ de 2027 en Euskadi<\/h3>/g) || []).length !== 12) fallos.push("H3 por mes");
    const calPortada = port.split('class="cal cal-portada"')[1]?.split("</section>")[0] || "";
    if (!/<h2 id="titulo-calendario">Calendario de ayudas 2027<\/h2>/.test(port) || /<h[3-6]/.test(calPortada)) fallos.push("portada: H2 y meses sin encabezado");
    const parrafos = h.split('id="usar-calendario"')[1].split('<h3')[0];
    const palabras = texto(parrafos.split('<div class="texto">')[1]).split(" ").length;
    if (palabras < 200 || palabras > 300) fallos.push(`texto útil de ${palabras} palabras`);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => JSON.parse(x[1]));
    const faq = ld.find((j) => j["@type"] === "FAQPage");
    const visibles = [...h.split('id="usar-calendario"')[1].matchAll(/<summary>([^<]+)<span[\s\S]*?<\/summary><p>([^<]+)<\/p>/g)].map((x) => [x[1], x[2]]);
    if (!faq || faq.mainEntity.length !== 3 || visibles.length !== 3) fallos.push("tres preguntas y FAQPage");
    else faq.mainEntity.forEach((q, i) => { if (q.name !== visibles[i][0].replace(/&quot;/g, '"') || q.acceptedAnswer.text !== visibles[i][1]) fallos.push(`pregunta ${i + 1} distinta del FAQPage`); });
    if (!ld.some((j) => j["@type"] === "BreadcrumbList")) fallos.push("BreadcrumbList");
    if (/"@type":\s*"Event"/.test(JSON.stringify(ld))) fallos.push("usa Event");
    if (!h.includes('<meta property="og:image" content="https://estorkia.com/assets/img/og-calendario.jpg">')) fallos.push("og:image");
    const og = fs.readFileSync("src/assets/img/og-calendario.jpg"); const ancho = og.readUInt16BE(og.indexOf(Buffer.from([0xff, 0xc0])) + 7), alto = og.readUInt16BE(og.indexOf(Buffer.from([0xff, 0xc0])) + 5);
    if (ancho !== 1200 || alto !== 630) fallos.push(`imagen ${ancho}×${alto}`);
    if (!port.includes('href="/convocatorias/#calendario"')) fallos.push("enlace desde la portada");
    for (const t of ["inversion", "contratacion", "digitalizacion", "energia", "innovacion"]) if (!leer(`tipos-de-ayuda/${t}/index.html`).includes('href="/convocatorias/#calendario"')) fallos.push(`enlace desde ${t}`);
    anota("Calendario y SEO: H2 y H3 por mes, texto, preguntas = FAQPage, sin Event, imagen 1200×630 y enlaces internos", !fallos.length, fallos.join(" | ") || `texto de ${palabras} palabras; 3 preguntas idénticas al FAQPage`);
  }

  /* 10. Capturas a 360, 390, 768, 1024 y 1440 (mes con mucho y con poco), CLS y accesibilidad */
  {
    const fallos = []; let capturas = 0;
    for (const ancho of [360, 390, 768, 1024, 1440]) for (const [ruta, nombre] of [["/convocatorias/#junio", "junio"], ["/convocatorias/#diciembre", "diciembre"], ["/", "portada"]]) {
      const { c, p } = await nuevo(ancho); await fijar(p, "2027-01-02");
      const errores = []; p.on("pageerror", (e) => errores.push(e.message)); p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
      await p.goto(base + ruta, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${nombre} ${ancho}: desplazamiento horizontal`);
      const solapes = await p.$$eval(".cal-rejilla", (rs) => rs.flatMap((r) => { const cs = [...r.children].map((x) => x.getBoundingClientRect()); const f = []; cs.forEach((a, i) => cs.slice(i + 1).forEach((b) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) f.push(1); })); return f; }));
      if (solapes.length) fallos.push(`${nombre} ${ancho}: casillas solapadas`);
      const cortados = await p.$$eval(".casilla-mes", (xs) => xs.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent));
      if (cortados.length) fallos.push(`${nombre} ${ancho}: nombre cortado ${cortados[0]}`);
      if (errores.length) fallos.push(`${nombre} ${ancho}: ${errores[0]}`);
      if (ancho === 390 || ancho === 1440) {
        const ax = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of ax.violations.filter((v) => ["serious", "critical"].includes(v.impact))) fallos.push(`${nombre} ${ancho}: ${v.id}`);
      }
      await p.screenshot({ path: path.join(OUT, "capturas", `fase2b-${nombre}-${ancho}.png`), fullPage: true }); capturas++;
      await c.close();
    }
    // CLS al cargar /convocatorias/ en el móvil.
    const { c, p } = await nuevo(390);
    await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true }); });
    await p.goto(base + "/convocatorias/", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
    const cls = await p.evaluate(() => window.__cls); await c.close();
    if (cls >= 0.05) fallos.push(`CLS ${cls.toFixed(3)}`);
    // Si tablero.js no llega, el hueco reservado para los filtros no se queda en blanco.
    {
      const { c, p } = await nuevo(390); await p.route("**/tablero.js", (r) => r.abort());
      await p.goto(base + "/convocatorias/", { waitUntil: "networkidle" });
      const alto = await p.evaluate(() => document.querySelector("[data-filtros-tablero]").getBoundingClientRect().height); await c.close();
      if (alto > 0) fallos.push(`sin tablero.js los filtros dejan un hueco de ${alto} px`);
    }
    // Si calendario.js no llega, se ve todo como sin JavaScript: 12 meses y todas sus ayudas.
    {
      const { c, p } = await nuevo(390); await p.route("**/calendario.js", (r) => r.abort());
      await p.goto(base + "/convocatorias/", { waitUntil: "networkidle" });
      const r = await p.evaluate(() => ({ paneles: [...document.querySelectorAll(".panel-mes")].filter((x) => x.offsetHeight).length,
        ocultas: [...document.querySelectorAll(".lista-panel>li")].filter((x) => !x.offsetHeight).length })); await c.close();
      if (r.paneles !== 12 || r.ocultas) fallos.push(`sin calendario.js: ${r.paneles} meses a la vista y ${r.ocultas} ayudas ocultas`);
    }
    const hv = sh(`npx html-validate --formatter text "${WEB}/convocatorias/index.html" "${WEB}/index.html"`);
    if (hv.status !== 0) fallos.push("html-validate: " + hv.stdout.split("\n").slice(0, 3).join(" | "));
    anota("Calendario: capturas a 360, 390, 768, 1024 y 1440, sin solapes ni cortes, axe, CLS y HTML", !fallos.length, fallos.slice(0, 6).join(" | ") || `${capturas} capturas en tests/out/capturas; CLS ${cls.toFixed(3)}`);
  }

  /* 12. Impresión: los doce meses en lista, sin casillas, con logotipo y fecha */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/"); await p.emulateMedia({ media: "print" });
    await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
    const r2 = await p.evaluate(() => ({
      meses: [...document.querySelectorAll("[data-panel]")].filter((x) => getComputedStyle(x).display !== "none").length,
      casillas: getComputedStyle(document.querySelector(".cal-casillas")).display,
      cabecera: getComputedStyle(document.querySelector(".cal-impresion")).display,
      abiertos: [...document.querySelectorAll(".mas-info")].every((d) => d.open),
    }));
    if (r2.meses !== 12 || r2.casillas !== "none" || r2.cabecera === "none" || !r2.abiertos) fallos.push(JSON.stringify(r2));
    await p.pdf({ path: path.join(OUT, "calendario-impresion.pdf"), format: "A4", printBackground: false });
    await c.close();
    anota("Calendario impreso: doce meses en lista, sin casillas, con logotipo y fecha (tests/out/calendario-impresion.pdf)", !fallos.length, fallos.join(" | ") || "12 meses, información desplegada");
  }

  srv.close();
}
