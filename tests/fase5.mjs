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
  s.srv.close();
}
