// Revisión final: política de contenido puesta y sin estorbar, y fotos del calendario con su autor.
import fs from "node:fs";
import path from "node:path";

export async function fase5({ anota, nav, sh, servir }) {
  /* 1. Con todas las ayudas publicadas y la política puesta, el navegador no bloquea nada de casa. */
  const datos = JSON.parse(fs.readFileSync("src/_data/ayudas-2027.json", "utf8")), tmp = "/tmp/estorkia-f5-ayudas.json", dir = "/tmp/estorkia-f5";
  fs.writeFileSync(tmp, JSON.stringify({ ...datos, ayudas: datos.ayudas.map((a) => ({ ...a, publicar: true })) }));
  const r = sh(`npx @11ty/eleventy --quiet --output=${dir}`, { AYUDAS_ARCHIVO: tmp, HOY: "2027-01-02", MOSTRAR_BORRADORES: "1" });
  if (r.status !== 0) throw new Error((r.stdout + r.stderr).slice(-400));
  const s = await servir(dir, 0), fallos = [];
  const paginas = fs.globSync("**/*.html", { cwd: dir }).filter((f) => !/http-equiv="refresh"/.test(fs.readFileSync(path.join(dir, f), "utf8")));
  for (const f of paginas) if (!fs.readFileSync(path.join(dir, f), "utf8").includes('http-equiv="Content-Security-Policy"')) fallos.push(`${f}: sin política`);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const c = await nav.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
    p.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) fallos.push(`${p.url()} ${w}: ${m.text().slice(0, 160)}`); });
    p.on("pageerror", (e) => fallos.push(`${p.url()} ${w}: ${e}`));
    for (const f of paginas) { await p.goto(s.base + "/" + f.replace(/index\.html$/, "")); await p.waitForTimeout(80); }
    await p.goto(s.base + "/"); await p.waitForTimeout(1500);
    const v = await p.evaluate(() => { const e = document.querySelector("video"); return e ? { t: e.currentTime, err: e.error && e.error.message } : null; });
    if (!v || v.err) fallos.push(`vídeo ${w}: ${JSON.stringify(v)}`);
    await p.goto(s.base + "/convocatorias/"); await p.locator("[data-ir-mes]:visible").last().click(); await p.waitForTimeout(600);
    await c.close();
  }
  /* 2. Un guion colado en la página no se ejecuta: la política hace su trabajo. */
  const p = await nav.newPage(); await p.goto(s.base + "/");
  if (await p.evaluate(() => { const g = document.createElement("script"); g.textContent = "window.colado=1"; document.head.append(g); return !!window.colado; })) fallos.push("un guion ajeno se ejecuta");
  await p.close();
  anota("Política de contenido en todas las páginas, sin bloquear nada propio y cortando guiones ajenos", !fallos.length, fallos.slice(0, 5).join(" | ") || `${paginas.length} páginas a 1440 y 390, vídeo y cambio de mes`);

  /* 3. Cada foto del calendario tiene autor en su hoja o en el aviso legal, y carga. */
  const mal = [], carpeta = "src/assets/img/calendario", cred = JSON.parse(fs.readFileSync(`${carpeta}/creditos.json`, "utf8"));
  const aviso = fs.readFileSync(path.join(dir, "aviso-legal/index.html"), "utf8");
  const fotos = fs.readdirSync(carpeta).filter((f) => f.endsWith("-800.avif")).map((f) => f.replace("-800.avif", ""));
  for (const k of fotos) { if (!cred[k]) mal.push(`${k} sin autor`); else if (!aviso.includes(cred[k])) mal.push(`${k}: autor fuera del aviso legal`); }
  if (fotos.length !== 13) mal.push(`${fotos.length} fotos en vez de 13`);
  anota("Fotos del calendario: doce meses y cartel, todas con su autor", !mal.length, mal.join(" | ") || "13 fotos");

  /* En el móvil: nombres de mes enteros en los botones, etiquetas sin estirar y foto con altura para verse. */
  const cortes = [];
  for (const w of [360, 390]) {
    const p = await nav.newPage({ viewport: { width: w, height: 800 }, reducedMotion: "reduce" });
    for (const m of fotos.filter((f) => f !== "portada")) {
      await p.goto("about:blank"); await p.goto(`${s.base}/convocatorias/#${m}`); await p.locator(`#${m} .hoja`).waitFor({ state: "visible" });
      cortes.push(...await p.evaluate((m) => {
        const q = (x) => [...document.querySelectorAll(`#${m} ${x}`)], r = [];
        for (const e of q(".hoja-ir span")) if (e.scrollWidth > e.clientWidth) r.push(`botón «${e.textContent}» cortado`);
        const altos = q(".hoja-esperan a").map((e) => { const x = document.createRange(); x.selectNodeContents(e); return e.offsetHeight - Math.max(26, x.getBoundingClientRect().height); });
        if (altos.some((a) => a > 14)) r.push(`etiqueta estirada ${Math.round(Math.max(...altos))} px`);
        if (q(".hoja-foto")[0].offsetHeight < 200) r.push("foto demasiado baja");
        return r;
      }, m).then((l) => l.map((x) => `${m} ${w}: ${x}`)));
    }
    await p.close();
  }
  anota("Calendario en el móvil: botones enteros, etiquetas sin estirar y foto visible en los doce meses", !cortes.length, cortes.slice(0, 5).join(" | ") || "360 y 390 px");

  /* Quien no sabe qué quiere hacer también llega al final del test y al formulario. */
  {
    const f = [], p = await nav.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }); await p.goto(`${s.base}/`);
    const sig = () => p.locator("[data-test-siguiente]").click(), op = (n, v) => p.locator(`[data-test-caja] input[name=${n}][value="${v}"]`).first();
    await op("sector", "servicios").check(); await sig();
    await op("planes", "contratar").check(); await op("planes", "no-lo-se").check();
    if (await op("planes", "contratar").isChecked()) f.push("«Todavía no lo sé» convive con otra respuesta");
    await op("planes", "energia").check(); if (await op("planes", "no-lo-se").isChecked()) f.push("no se quita al elegir otra");
    await op("planes", "no-lo-se").check(); await sig();
    await op("zona", "Álava").check(); await sig(); await op("inversion", "no-lo-se").check(); await sig(); await op("cuando", "no-lo-se").check(); await sig();
    const n = await p.locator("[data-test-tipos] > li").count(); if (n !== 5) f.push(`${n} tipos de ayuda en el resultado`);
    if (await p.locator('form[data-formulario="estudio"] select').first().inputValue() !== "nolose") f.push("el formulario no recoge «Todavía no lo sé»");
    await p.close(); anota("Test: quien todavía no lo sabe llega al resultado y al formulario", !f.length, f.join(" | ") || "cinco tipos de ayuda");
  }

  /* 4. Cada tipo de ayuda cuenta solo las suyas, y nadie filtra con «selectattr» (en Nunjucks no compara). */
  const cuentas = [], ids = new Set(JSON.parse(fs.readFileSync("src/_data/destacadas.json", "utf8")).ids);
  const { default: tipos } = await import("../src/_data/tipos.js");
  const tablero = fs.readFileSync(path.join(dir, "convocatorias/index.html"), "utf8");
  for (const t of tipos) {
    const n = datos.ayudas.filter((a) => ids.has(a.id) && a.necesidad === t.necesidad && tablero.includes(`id="conv-${a.id}"`)).length;
    const m = fs.readFileSync(path.join(dir, `tipos-de-ayuda/${t.slug}/index.html`), "utf8").match(/(\d+) convocatorias? destacadas? para/);
    if (Number(m ? m[1] : 0) !== n) cuentas.push(`${t.slug}: dice ${m && m[1]}, son ${n}`);
  }
  for (const f of fs.globSync("src/**/*.njk")) if (/(select|reject)attr\(/.test(fs.readFileSync(f, "utf8"))) cuentas.push(`${f}: usa selectattr`);
  anota("Tipos de ayuda: cada página cuenta solo sus convocatorias", !cuentas.length, cuentas.join(" | ") || `${tipos.length} tipos`);

  /* 5. Portada nueva (28/12/2026): el puente, la barra que se aparta, el menú y los formularios cortos. */
  {
    const f = [], movil = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const caja = (p, sel) => p.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { arriba: r.top, abajo: r.bottom, alto: r.height }; });
    // La letra de los titulares es la del kit, no la de reserva
    let c = await nav.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(); await p.goto(s.base + "/", { waitUntil: "networkidle" });
    if (!await p.evaluate(async () => { await document.fonts.ready; const fam = getComputedStyle(document.querySelector("h1")).fontFamily.split(",")[0].replace(/"/g, ""); return [...document.fonts].some((x) => x.family.replace(/"/g, "") === fam && x.status === "loaded"); })) f.push("los titulares salen con la letra de reserva");
    // La escena se queda fija y el puente avanza y retrocede con la página; si nadie baja, no se mueve nada
    const lee = (q, n) => q.evaluate((n) => { const e = document.querySelector(".cruce-escena"), r = document.querySelector(`[data-cruce-paso="${n}"]`).getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - (parseFloat(getComputedStyle(e).top) + e.offsetHeight + innerHeight - document.querySelector(".barra-movil").offsetHeight) / 2, behavior: "instant" }); }, n);
    const llega = (q, n) => q.waitForFunction((x) => document.querySelector(".con-escena") && document.querySelector("[data-cruce]").dataset.paso === x, String(n), { timeout: 8000 }).then(() => true, () => false);
    const recorre = async (q, quien) => {
      const tapa = () => q.evaluate(() => { const e = document.querySelector(".cruce-escena").getBoundingClientRect(), c = document.querySelector(".cabecera").getBoundingClientRect(); return { top: Math.round(e.top - c.bottom), abajo: e.bottom }; });
      for (const n of [1, 2, 3, 4, 2, 4]) { await lee(q, n); if (!await llega(q, n)) f.push(`${quien}: el puente no llega al paso ${n}`); const e = await tapa(), t = await caja(q, `[data-cruce-paso="${n}"] h3`); if (Math.abs(e.top) > 2) f.push(`${quien}: la escena no se queda fija en el paso ${n} (${e.top})`); if (t.arriba < e.abajo) f.push(`${quien}: la escena tapa el paso ${n}`); }
    };
    await recorre(p, "ordenador");
    const dibujo = () => p.locator("[data-cruce-lienzo]").evaluate((e) => { const r = e.getBoundingClientRect(), d = e.getContext("2d").getImageData(0, 0, e.width, e.height).data; let h = 0, coral = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i]) | 0; if (d[i] === 231 && d[i + 1] === 111 && d[i + 2] === 81) coral++; } return { h, coral, bordes: r.left <= 0 && r.right >= document.documentElement.clientWidth }; });
    const d4 = await dibujo(); if (!d4.bordes) f.push("la escena no llega a los dos bordes"); if (d4.coral < 5000) f.push("no se ve el puente: " + d4.coral);
    if (!await p.locator(".cruce-meta").evaluate((e) => new Promise((s) => setTimeout(() => s(e.getBoundingClientRect().width > 100), 900)))) f.push("no sale el sello al llegar");
    const q1 = await dibujo(); await p.waitForTimeout(500); if (q1.h !== (await dibujo()).h) f.push("la escena se mueve sola");
    const logo = await p.locator(".cabecera .logo img").evaluate((i) => ({ src: i.currentSrc, ok: i.naturalWidth >= 128 })); if (!logo.ok || !/sello-300/.test(logo.src)) f.push("la cabecera no lleva el sello");
    if (await p.locator(".puente-mini").count()) f.push("vuelve el puente pequeño de los organismos");
    await c.close();
    // Móvil: el puente avanza al bajar y retrocede al subir
    c = await nav.newContext(movil); p = await c.newPage(); await p.goto(s.base + "/");
    await recorre(p, "móvil");
    // Barra fija: apartada con el botón de portada, el test o un formulario a la vista; puesta en lo demás
    const barra = () => p.locator(".barra-movil").isVisible(), en = async (sel) => { await p.evaluate((x) => document.querySelector(x).scrollIntoView({ block: "center" }), sel); await p.waitForTimeout(600); return barra(); };
    if (!await en("#como h2")) f.push("la barra no sale en «Cómo trabajamos»");
    if (await en("[data-test-caja]")) f.push("la barra sale sobre el test");
    if (await en("#estudio form")) f.push("la barra sale sobre el formulario");
    // «Pide tu estudio» llega a los campos, y el botón de enviar cabe en una línea
    await p.goto("about:blank"); await p.goto(s.base + "/#estudio"); await p.waitForTimeout(500);
    if ((await caja(p, "#e-nombre")).abajo > 844) f.push("en el móvil no se llega a los campos");
    if ((await caja(p, "#estudio button[type=submit]")).alto > 54) f.push("el botón de enviar ocupa dos líneas");
    // Menú: dice «Cerrar» mientras está abierto
    await p.click(".boton-menu"); if ((await p.textContent(".boton-menu")).trim() !== "Cerrar") f.push("el menú abierto no dice «Cerrar»");
    await p.keyboard.press("Escape"); if ((await p.textContent(".boton-menu")).trim() !== "Menú") f.push("el menú cerrado no dice «Menú»");
    // Los dos formularios cortos envían lo que ya se sabe
    const enviados = []; await p.route("https://formspree.io/**", (r) => { enviados.push(r.request().postDataBuffer().toString("utf8")); r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
    const deVerdad = () => p.evaluate(() => document.querySelectorAll("form[data-simulado]").forEach((x) => x.removeAttribute("data-simulado")));
    const rellena = async (form) => { await deVerdad(); await form.locator("[name=empresa]").fill("Empresa de prueba"); await form.locator("[name=nombre]").fill("Prueba"); await form.locator("[name=telefono]").fill("600123456"); await form.locator("[name=email]").fill("prueba@example.com"); await form.locator("button[type=submit]").click(); await p.waitForURL("**/gracias/", { timeout: 5000 }).catch(() => f.push("no llega a /gracias/")); };
    await p.goto(s.base + "/#test"); await p.reload();
    for (const [n, v] of [["sector", "industria"], ["planes", "energia"], ["zona", "Álava"], ["inversion", "no-lo-se"], ["cuando", "este-anio"]]) { await p.locator(`input[name=${n}][value="${v}"]`).first().check({ force: true }); await p.click("[data-test-siguiente]"); }
    await rellena(p.locator("form[name=estudio-test]"));
    if (!/name="Qué quiere hacer"\r\n\r\nAhorrar energía o instalar renovables/.test(enviados[0] || "") || !/name="Petición"\r\n\r\nEstudio personalizado\r\n/.test(enviados[0] || "") || !/Industria/.test(enviados[0] || "") || !/name="email"\r\n\r\nprueba@example\.com/.test(enviados[0] || "")) f.push("el envío del test no lleva lo contestado");
    // El correo sale ordenado, con nombres claros, sin vacíos y con quién escribe en el asunto
    const nombres = [...(enviados[0] || "").matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
    if (nombres.slice(0, 7).join("|") !== "_subject|Petición|Empresa|Nombre|Teléfono|email|Qué quiere hacer") f.push("orden del correo: " + nombres.join("|"));
    if (/name="[^"]+"\r\n\r\n\r\n/.test(enviados[0] || "")) f.push("el correo lleva campos vacíos");
    if (!(enviados[0] || "").includes("Estudio personalizado: Empresa de prueba, Prueba")) f.push("el asunto no dice quién escribe");
    await p.goto(s.base + "/convocatorias/");
    const boton = p.locator("[data-encaje]:visible").first(), ayuda = await boton.getAttribute("data-encaje"), dlg = p.locator("#dialogo-encaje");
    await boton.click(); if (await p.evaluate(() => document.activeElement.id) !== "y-empresa" || !(await dlg.textContent()).includes(ayuda)) f.push("«¿Me encaja?» no abre con la ayuda puesta");
    await p.keyboard.press("Escape"); if (!await boton.evaluate((b) => b === document.activeElement)) f.push("«¿Me encaja?»: el foco no vuelve");
    await boton.click(); await rellena(dlg.locator("form"));
    if (!(enviados[1] || "").includes(ayuda) || !/name="Empresa"\r\n\r\nEmpresa de prueba/.test(enviados[1] || "") || !/name="email"\r\n\r\nprueba@example\.com/.test(enviados[1] || "")) f.push("«¿Me encaja?» no envía qué ayuda es"); if (/\?|%/.test(p.url())) f.push("datos en la dirección");
    await c.close();
    // Movimiento reducido: el puente entero y quieto
    c = await nav.newContext({ ...movil, reducedMotion: "reduce" }); p = await c.newPage(); await p.goto(s.base + "/");
    if (await p.locator(".por-cruzar,.por-entrar").count()) f.push("con movimiento reducido hay algo escondido"); await c.close();
    anota("Portada nueva: puente animado, barra que se aparta, menú «Cerrar» y formularios cortos con lo contestado", !f.length, f.slice(0, 6).join(" | ") || `${enviados.length} envíos simulados, 390 y 1440 px`);
  }
  s.srv.close();
}
