// Pruebas propias de la fase 3: «¿Llego a tiempo?», avisos por correo, datos opcionales, páginas locales y página para anuncios.
import fs from "node:fs";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";

const COPIA = "/tmp/estorkia-f3-copia";
const LOCALES = ["subvenciones-para-contratar-en-vitoria", "subvenciones-comercio-hosteleria-alava", "subvenciones-autonomos-alava", "subvenciones-industria-alava"];
const MENSAJES = {
  empezado: "Puede que todavía haya opciones. Depende de cada ayuda y lo miramos contigo.",
  pronto: "Espera un momento. Muchas ayudas hay que pedirlas antes de empezar.",
  duda: "Te ayudamos a aclararlo en una llamada corta.",
  tiempo: "Estás a tiempo de mirarlo. Antes de pagar o firmar, habla con nosotros.",
};

export async function fase3({ anota, nav, sh, OUT, servir, texto }) {
  // Copia del proyecto para construir la web con otros datos sin tocar los reales.
  const construir = (nombre, cambiar) => {
    const dir = `${COPIA}-${nombre}`;
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (const x of ["src", "lib", "encargos", "eleventy.config.js", "package.json"]) fs.cpSync(x, path.join(dir, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync("node_modules"), path.join(dir, "node_modules"));
    const f = path.join(dir, "src/_data/sitio.json"), s = JSON.parse(fs.readFileSync(f, "utf8"));
    cambiar(s); fs.writeFileSync(f, JSON.stringify(s));
    const r = sh(`cd ${dir} && npx @11ty/eleventy --quiet`, { MOSTRAR_BORRADORES: "1" });
    if (r.status !== 0) throw new Error((r.stdout + r.stderr).slice(-400));
    return path.join(dir, "_site");
  };
  const vacia = construir("null", (s) => { s.reservas = s.pdf_calendario = s.google_ads = s.formspree = null; s.socios.forEach((x) => { x.foto = x.frase = null; }); });
  const llena = construir("todo", (s) => {
    s.reservas = "https://reservas.example/estorkia"; s.pdf_calendario = "/assets/calendario.pdf"; s.formspree = "prueba123";
    s.socios.forEach((x) => { x.foto = "/assets/img/sello-300.png"; x.frase = "Frase de prueba de un socio."; });
  });
  const V = await servir(vacia, 0), L = await servir(llena, 0);
  const abrir = async (ancho = 1280, op = {}) => { const c = await nav.newContext({ viewport: { width: ancho, height: 900 }, reducedMotion: "reduce", ...op }); return { c, p: await c.newPage() }; };
  const axe = async (p, donde, fallos) => { const a = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze(); for (const v of a.violations.filter((x) => ["serious", "critical"].includes(x.impact))) fallos.push(`${donde}: ${v.id} ${v.nodes[0].target}`); };

  /* 1. «¿Llego a tiempo?»: todas las combinaciones */
  {
    const fallos = []; let n = 0; const { c, p } = await abrir();
    await p.goto(`${V.base}/llego-a-tiempo/`);
    const valores = (campo) => p.$$eval(`input[name=${campo}]`, (l) => l.map((x) => x.value));
    const [ques, cuandos, hechos] = [await valores("llego_que"), await valores("llego_cuando"), await valores("llego_hecho")];
    for (const q of ques) for (const cu of cuandos) for (const h of hechos) {
      const debe = h === "si" ? MENSAJES.empezado : cu === "menos-un-mes" ? MENSAJES.pronto : h === "no-lo-se" ? MENSAJES.duda : MENSAJES.tiempo;
      for (const [k, v] of [["que", q], ["cuando", cu], ["hecho", h]]) { await p.locator(`input[name=llego_${k}][value="${v}"]`).check(); await p.locator("[data-llego-siguiente]").click(); }
      const visto = await p.$$eval("[data-caso]", (l) => l.filter((x) => x.checkVisibility()).map((x) => x.textContent.trim()));
      if (visto.length !== 1 || visto[0] !== debe) fallos.push(`${q}/${cu}/${h}: «${visto}»`);
      if (!(await p.getByText("Esto es una orientación. Mandan las bases de cada ayuda.").isVisible())) fallos.push("falta la orientación");
      n++; await p.locator("[data-llego-reiniciar]").click();
    }
    if (ques.length !== 5 || n !== 5 * cuandos.length * 3) fallos.push(`${n} combinaciones`);
    // Sin contestar no avanza, y las respuestas llegan a los dos formularios sin pasar por la dirección.
    await p.locator("[data-llego-siguiente]").click();
    if (!(await p.locator("[data-llego-error]").isVisible())) fallos.push("sin respuesta no avisa");
    for (const [k, v] of [["que", "contratar"], ["cuando", "menos-un-mes"], ["hecho", "no"]]) { await p.locator(`input[name=llego_${k}][value="${v}"]`).check(); await p.locator("[data-llego-siguiente]").click(); }
    await axe(p, "/llego-a-tiempo/ con resultado", fallos);
    await p.goto(`${V.base}/contacto/`);
    for (const f of ["estudio", "te-llamamos"]) if (!(await p.locator(`main form[name=${f}] [data-llego]`).inputValue()).startsWith("Contratar a alguien · Empieza: En menos de un mes")) fallos.push(`las respuestas no llegan a ${f}`);
    if (await p.locator("#k-que").inputValue() !== "contratar") fallos.push("no elige «Contratar» en el formulario");
    if (new URL(p.url()).search) fallos.push("respuestas en la dirección");
    await c.close();
    anota("«¿Llego a tiempo?»: todas las combinaciones dan el mensaje de la tabla", !fallos.length, fallos.slice(0, 6).join(" | ") || `${n} combinaciones; las respuestas pasan a los dos formularios`);
  }

  /* 2. Avísame cuando abra */
  {
    const fallos = [], enviados = []; const { c, p } = await abrir();
    await p.route("https://formspree.io/**", (r) => { enviados.push(r.request().postData() || ""); r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
    await p.goto(`${L.base}/convocatorias/`);
    const campo = (cuerpo, n) => (cuerpo.match(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`)) || [])[1];
    const botones = p.locator("#tablero [data-avisame]"), total = await botones.count(), url = p.url();
    const previstas = await p.locator('#tablero [data-tipo="prevista"]').count();
    if (total !== previstas || !total) fallos.push(`${total} botones para ${previstas} previstas`);
    if (await p.locator('#tablero [data-tipo="abierta"] [data-avisame]').count()) fallos.push("botón en una ayuda ya abierta");
    if (await p.locator('form[name="avisame"]').count() !== 1) fallos.push("debe haber un único formulario");
    const elegidas = [botones.first(), botones.nth(total - 1), p.locator("[data-panel]:not([hidden]) [data-avisame]").first()];
    for (const [i, b] of elegidas.entries()) {
      if (i === 2 && !(await b.count())) await p.locator("[data-panel]:not([hidden]) [data-ir-mes]").last().click();
      const cod = await b.getAttribute("data-avisame"), nom = await b.getAttribute("data-nombre");
      await b.click(); const d = p.locator("#dialogo-aviso");
      if (await d.locator("[name=consentimiento]").isChecked()) fallos.push("la casilla sale marcada");
      await d.locator("[name=email]").fill("prueba@example.com");
      const antes = enviados.length; await d.locator("button[type=submit]").click(); await p.waitForTimeout(150);
      if (enviados.length !== antes || !(await d.locator("#avisame-si-error").isVisible())) fallos.push("sin consentimiento se envía o no avisa");
      if (i === 0) await axe(p, "aviso con error", fallos);
      await d.locator("[name=consentimiento]").check(); await d.locator("button[type=submit]").click();
      await d.locator("[data-confirmacion]").waitFor({ state: "visible" });
      const e = enviados.at(-1);
      if (campo(e, "ayuda_codigo") !== cod || Buffer.from(campo(e, "ayuda_nombre") || "", "latin1").toString() !== nom && campo(e, "ayuda_nombre") !== nom) fallos.push(`viaja ${campo(e, "ayuda_codigo")} y debía ${cod}`);
      if (campo(e, "formulario") !== "avisame" || campo(e, "consentimiento") !== "Sí" && !e.includes("consentimiento")) fallos.push("formulario o consentimiento");
      if (p.url().split("#")[0] !== url.split("#")[0]) fallos.push("cambia de página");
      await p.keyboard.press("Escape");
      if (!(await b.evaluate((x) => x === document.activeElement))) fallos.push("el foco no vuelve al botón");
    }
    // Novedades: su propio consentimiento.
    await p.locator(".novedades summary").click(); await p.locator("#novedades-correo").fill("a@example.com");
    const antes = enviados.length; await p.locator('form[name=novedades] button[type=submit]').click(); await p.waitForTimeout(150);
    if (enviados.length !== antes) fallos.push("novedades sin consentimiento se envía");
    await p.locator("#novedades-si").check(); await p.locator('form[name=novedades] button[type=submit]').click();
    await p.locator('[data-confirmacion="novedades"]').waitFor({ state: "visible" });
    await c.close();
    const s = await abrir(390, { javaScriptEnabled: false }); await s.p.goto(`${V.base}/convocatorias/`);
    if (!(await s.p.locator("#avisame-ayuda").isVisible()) || !(await s.p.locator("form[name=avisame] button[type=submit]").isVisible())) fallos.push("sin JavaScript no se puede pedir el aviso");
    await s.c.close();
    anota("«Avísame cuando abra»: sin consentimiento no se envía y viaja la ayuda correcta", !fallos.length, fallos.join(" | ") || `${total} previstas, probado desde tres tarjetas; novedades aparte; funciona sin JavaScript`);
  }

  /* 3. sitio.json vacío y lleno */
  {
    const fallos = [];
    const lee = (d, r) => fs.readFileSync(path.join(d, r), "utf8");
    if (/data-reserva|Elige hora/.test(lee(vacia, "contacto/index.html") + lee(vacia, "gracias/index.html"))) fallos.push("sin enlace sale la reserva");
    for (const r of ["contacto/index.html", "gracias/index.html"]) if (!/<a[^>]*href="https:\/\/reservas\.example\/estorkia" target="_blank" rel="noopener"/.test(lee(llena, r))) fallos.push(`${r}: falta la reserva`);
    if (/<iframe/.test(lee(llena, "contacto/index.html"))) fallos.push("hay algo incrustado");
    if (!/href="\/assets\/calendario\.pdf" download/.test(lee(llena, "convocatorias/index.html")) || /data-imprimir/.test(lee(llena, "convocatorias/index.html"))) fallos.push("PDF del calendario");
    if (!/data-imprimir/.test(lee(vacia, "convocatorias/index.html"))) fallos.push("sin PDF falta el botón de imprimir");
    for (const r of ["index.html", "sobre-nosotros/index.html"]) { if ((lee(llena, r).match(/Frase de prueba/g) || []).length !== 3) fallos.push(`${r}: frases`); if (/<blockquote|\bnull\b|undefined/.test(texto(lee(vacia, r)) + (lee(vacia, r).match(/<blockquote/) || ""))) fallos.push(`${r}: hueco sin datos`); }
    for (const [d, b, n] of [[vacia, V.base, "vacia"], [llena, L.base, "llena"]]) for (const ancho of [390, 1440]) {
      const { c, p } = await abrir(ancho);
      for (const r of ["/", "/contacto/", "/convocatorias/", "/sobre-nosotros/"]) {
        await p.goto(b + r); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${n} ${r} a ${ancho}: desborda`);
        await p.screenshot({ path: path.join(OUT, "capturas", `f3-${n}${r.replace(/\//g, "_")}${ancho}.png`), fullPage: true });
      }
      if (n === "vacia") { await p.goto(b + "/convocatorias/"); await p.evaluate(() => { window.imprimio = 0; window.print = () => { window.imprimio++; }; }); await p.locator("[data-imprimir]").click(); if (!(await p.evaluate(() => window.imprimio))) fallos.push("el botón no imprime"); }
      await c.close();
    }
    anota("Con sitio.json vacío y lleno, las dos versiones se ven completas", !fallos.length, fallos.join(" | ") || "reserva, PDF, fotos y frases aparecen solo cuando hay dato");
  }

  /* 4. Páginas locales */
  {
    const fallos = [], propias = {}, detalle = [];
    for (const s of LOCALES) {
      const h = fs.readFileSync(path.join(vacia, s, "index.html"), "utf8");
      const t = texto(h.split('<main id="contenido">')[1].split('<section class="seccion llamada-final')[0].replace(/<nav[\s\S]*?<\/nav>|<ul class="ayudas-resultado[\s\S]*?<\/ul>/g, " "));
      propias[s] = t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
      const distintas = new Set(propias[s]).size; detalle.push(`${propias[s].length} palabras`);
      if (propias[s].length < 400) fallos.push(`${s}: ${propias[s].length} palabras`);
      if (distintas < 250) fallos.push(`${s}: solo ${distintas} palabras diferentes`);
      if (!h.includes('href="/convocatorias/#calendario"') || !/href="\/tipos-de-ayuda\/[a-z]+\/"/.test(h.split('<main id="contenido">')[1])) fallos.push(`${s}: enlaces`);
      const ids = [...h.matchAll(/href="\/convocatorias\/#conv-([^"]+)"/g)].map((m) => m[1]), conv = fs.readFileSync(path.join(vacia, "convocatorias/index.html"), "utf8");
      if (!ids.length) fallos.push(`${s}: sin ayudas`); for (const id of ids) if (!conv.includes(`id="conv-${id}"`)) fallos.push(`${s}: ${id} no está en el listado`);
      if (!h.includes('"FAQPage"')) fallos.push(`${s}: FAQPage`);
    }
    // Parecido: parte de los grupos de cuatro palabras seguidas que se repiten en otra página.
    const grupos = (l) => new Set(l.slice(0, -3).map((_, i) => l.slice(i, i + 4).join(" "))); let peor = 0;
    for (const a of LOCALES) for (const b of LOCALES) if (a < b) { const A = grupos(propias[a]), B = grupos(propias[b]); const x = [...A].filter((g) => B.has(g)).length / Math.min(A.size, B.size); peor = Math.max(peor, x); if (x > 0.3) fallos.push(`${a} y ${b}: ${(x * 100).toFixed(0)} %`); }
    anota("Páginas locales: 400 palabras propias, parecido ≤ 30 % y enlaces correctos", !fallos.length, fallos.join(" | ") || `${detalle.join(", ")}; parecido máximo ${(peor * 100).toFixed(1)} %`);
  }

  /* 5. /estudio/ para anuncios */
  {
    const fallos = [], h = fs.readFileSync(path.join(vacia, "estudio/index.html"), "utf8");
    if (!h.includes('content="noindex')) fallos.push("sin noindex");
    if (fs.readFileSync(path.join(vacia, "sitemap.xml"), "utf8").includes("/estudio/")) fallos.push("está en el sitemap");
    const { c, p } = await abrir(390); await p.goto(`${V.base}/estudio/`);
    const permitidos = /^(#.*|\/(aviso-legal|privacidad|cookies)\/|mailto:.*)$/;
    const marca = async (n, v) => { await p.locator(`input[name=${n}][value="${v}"]`).first().check(); await p.locator("[data-test-siguiente]").click(); };
    await marca("sector", "comercio"); await marca("planes", "contratar"); await marca("zona", "Álava"); await marca("inversion", "no-lo-se"); await marca("cuando", "este-anio");
    if (!(await p.locator("[data-test-ayudas] li").count())) fallos.push("el test no da resultado");
    const enlaces = await p.$$eval("a[href]", (l) => l.map((a) => a.getAttribute("href")));
    for (const e of enlaces) if (!permitidos.test(e)) fallos.push(`enlace que distrae: ${e}`);
    if (await p.locator(".menu,.barra-movil").count()) fallos.push("tiene menú o barra");
    if (!(await p.locator("form[name=te-llamamos] [data-test]").inputValue()).startsWith("Comercio u hostelería")) fallos.push("las respuestas no llegan a «Te llamamos»");
    if (await p.locator(".preguntas details").count() !== 3) fallos.push("no son tres preguntas");
    await axe(p, "/estudio/", fallos); await c.close();
    anota("/estudio/: noindex, fuera del sitemap y sin enlaces que distraigan", !fallos.length, fallos.join(" | ") || `${enlaces.length} enlaces, todos internos de la página o legales`);
  }

  /* 6. Documento de ejemplo y un solo botón principal por pantalla */
  {
    const fallos = []; const { c, p } = await abrir(1440); await p.goto(`${V.base}/`);
    const hojas = p.locator("[data-hoja-doc]"), visibles = () => hojas.evaluateAll((l) => l.filter((x) => x.checkVisibility()).map((x) => x.dataset.hojaDoc).join());
    const nombres = await hojas.evaluateAll((l) => l.map((x) => x.dataset.hojaDoc));
    if (nombres.length !== 4 || await p.locator("[data-hoja-doc] .etiqueta-ficticio").count() !== 4) fallos.push("cuatro hojas con su etiqueta");
    await p.locator("[data-doc-sig]").click(); if (await visibles() !== nombres[1]) fallos.push("botón siguiente");
    await p.keyboard.press("End"); if (await visibles() !== nombres[3]) fallos.push("tecla Fin");
    await p.keyboard.press("ArrowLeft"); if (await visibles() !== nombres[2]) fallos.push("flecha izquierda");
    const doc = await p.locator("[data-documento]").evaluate((d) => d.textContent); if (/\d+\s?€|euros/.test(doc)) fallos.push("importes en el ejemplo");
    // Recorre la portada pantalla a pantalla: como mucho un botón principal del contenido a la vista.
    for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
      await p.setViewportSize({ width: ancho, height: alto }); await p.goto(`${V.base}/`);
      if (ancho === 390) {
        const f = await p.locator("[data-documento]").evaluate((d) => { const h = [...d.querySelectorAll("[data-hoja-doc]")].map((x) => x.getBoundingClientRect()); return { fila: h.every((r) => Math.abs(r.top - h[0].top) < 2), asoma: h[1].left < innerWidth - 10, desliza: d.scrollWidth > d.clientWidth, teclado: d.tabIndex === 0, pagina: document.documentElement.scrollWidth <= innerWidth }; });
        if (await visibles() !== nombres.join() || !Object.values(f).every(Boolean)) fallos.push("en el móvil las hojas no se deslizan: " + JSON.stringify(f));
      }
      const altoTotal = await p.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < altoTotal; y += Math.round(alto / 3)) {
        const n = await p.evaluate((y) => { scrollTo(0, y); return [...document.querySelectorAll("main .boton-coral,main .boton-principal")].filter((b) => { const r = b.getBoundingClientRect(); return b.checkVisibility() && r.top >= 60 && r.bottom <= innerHeight - 10; }).map((b) => b.textContent.trim()); }, y);
        if (n.length > 1) fallos.push(`a ${ancho} px, altura ${y}: ${n.join(" + ")}`);
      }
    }
    await c.close();
    anota("Estudio de ejemplo con teclado y un solo botón principal por pantalla en la portada", !fallos.length, fallos.slice(0, 5).join(" | ") || "4 hojas; 1440 y 390 px");
  }
  V.srv.close(); L.srv.close();
}
