// Protocolo de verificación de la web de Estorkia. Una sola orden: npm test
// Todo seguido. «npm test» (tests/paralelo.mjs) hace las mismas comprobaciones repartidas en partes a la vez.
// SIN_FASES=1: solo la parte general. RAPIDO=1 npm test se salta Lighthouse (tarda varios minutos).
import fs from "node:fs";
import path from "node:path";
import { exec, execSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { servir } from "./servidor.mjs";
import { fase2 } from "./fase2.mjs";
import { fase2b } from "./fase2b.mjs";
import { fase3 } from "./fase3.mjs";
import { fase4 } from "./fase4.mjs";
import { lighthouse } from "./lighthouse.mjs";

const require = createRequire(import.meta.url);
const cargar = (n) => { try { return require(n); } catch (_) { return require(path.join("/opt/node-tools/node_modules", n)); } };
const { chromium } = cargar("playwright");
const { AxeBuilder } = require("@axe-core/playwright");

const RAIZ = path.resolve("_site");
const OUT = path.resolve("tests/out");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "capturas"), { recursive: true });

const resultados = [];
const anota = (nombre, ok, detalle = "") => { resultados.push({ nombre, ok, detalle }); console.log(`${ok ? "✔" : "✘"} ${nombre}${detalle ? " — " + detalle : ""}`); };
const sh = (cmd, env = {}) => spawnSync(cmd, { shell: true, encoding: "utf8", env: { ...process.env, ...env } });
// Asíncrona: para herramientas que piden páginas a nuestro propio servidor (no bloquea el proceso que lo sirve).
const sha = (cmd, env = {}) => new Promise((ok) => exec(cmd, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, ...env } }, (e, stdout, stderr) => ok({ status: e ? e.code || 1 : 0, stdout, stderr })));

/* 1. Construcción desde cero ─────────────────────────────── */
fs.rmSync(RAIZ, { recursive: true, force: true });
{
  const r = sh("npx @11ty/eleventy");
  const salida = (r.stdout + r.stderr);
  const avisos = salida.split("\n").filter((l) => !/Writing|Copied|Wrote/.test(l) && /warn|error/i.test(l));
  anota("Construcción desde cero", r.status === 0 && !avisos.length, avisos.length ? avisos.join(" | ") : salida.trim().split("\n").pop());
}
{
  const r = sh("npx @11ty/eleventy --output=/tmp/estorkia-prod", { ENTORNO: "produccion" });
  const msg = (r.stdout + r.stderr);
  const sitio = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8"));
  const debeFallar = !sitio.formspree || !sitio.legal.nif || !sitio.legal.domicilio || /^\[.*\]\s*$/m.test(fs.readFileSync("encargos/archivos/sobre-nosotros.md", "utf8"));
  const claro = msg.includes("No se puede publicar todavía");
  anota("Producción se para si faltan datos", debeFallar ? (r.status !== 0 && claro) : r.status === 0,
    debeFallar ? [...new Set((msg.match(/  - .+/g) || []).map((s) => s.trim()))].join(" | ") : "sin datos pendientes");
  if (!debeFallar) {
    const fallos = [], destino = `action="https://formspree.io/f/${sitio.formspree}"`;
    for (const x of ["index.html", "contacto/index.html", "estudio/index.html", "convocatorias/index.html", "gracias/index.html"]) {
      const formularios = (d) => fs.readFileSync(path.join(d, x), "utf8").match(/<form[^>]*data-formulario[^>]*>/g) || [];
      if (!formularios("/tmp/estorkia-prod").length || formularios("/tmp/estorkia-prod").some((f) => f.includes("data-simulado") || !f.includes(destino))) fallos.push(`${x}: en producción no envía al formulario de Estorkia`);
      if (formularios(RAIZ).some((f) => !f.includes("data-simulado"))) fallos.push(`${x}: la vista previa enviaría de verdad`);
    }
    anota("Los formularios envían a Formspree solo en la web publicada", !fallos.length, fallos.join(" | ") || "5 páginas revisadas");
  }
  const r2 = sh("npx @11ty/eleventy --output=/tmp/estorkia-prod", { ENTORNO: "produccion", MOSTRAR_BORRADORES: "1" });
  anota("Producción se para con MOSTRAR_BORRADORES", r2.status !== 0 && (r2.stdout + r2.stderr).includes("MOSTRAR_BORRADORES"));
}

/* Páginas ────────────────────────────────────────────────── */
const sitemap = fs.readFileSync(path.join(RAIZ, "sitemap.xml"), "utf8");
const indexables = [...sitemap.matchAll(/<loc>https:\/\/estorkia\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
const noIndexables = ["/gracias/", "/enlaces/", "/estudio/"];
const paginas = [...indexables, ...noIndexables, "/404.html"];
const archivoDe = (r) => path.join(RAIZ, r.endsWith("/") ? r + "index.html" : r);
const html = Object.fromEntries(paginas.map((r) => [r, fs.readFileSync(archivoDe(r), "utf8")]));
const texto = (h) => h.replace(/<\/?(em|strong|b|i)>/g, "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<template[\s\S]*?<\/template>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/* 2. SEO estático ────────────────────────────────────────── */
{
  const titulos = {}, descs = {}, h1s = {}; const fallos = [];
  for (const r of paginas) {
    const h = html[r];
    const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
    const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
    const h1 = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/g) || []);
    if (h1.length !== 1) fallos.push(`${r}: ${h1.length} H1`);
    if (indexables.includes(r)) {
      if (t.length < 50 || t.length > 60) fallos.push(`${r}: título de ${t.length} caracteres`);
      if (d.length < 120 || d.length > 155) fallos.push(`${r}: descripción de ${d.length} caracteres`);
      if (!h.includes(`<link rel="canonical" href="https://estorkia.com${r}">`)) fallos.push(`${r}: canónica`);
      if (!/og:image" content="https:\/\/estorkia.com/.test(h) || !h.includes("twitter:card")) fallos.push(`${r}: Open Graph o X`);
    } else if (!h.includes('content="noindex')) fallos.push(`${r}: le falta noindex`);
    (titulos[t] ||= []).push(r); (descs[d] ||= []).push(r); (h1s[texto(h1[0] || "")] ||= []).push(r);
  }
  for (const [k, v] of [...Object.entries(titulos), ...Object.entries(descs), ...Object.entries(h1s)]) if (v.length > 1) fallos.push(`repetido en ${v.join(", ")}: «${k.slice(0, 40)}»`);
  anota("Títulos, descripciones y H1 únicos y con la medida", !fallos.length, fallos.join(" | ") || `${paginas.length} páginas`);

  const ld = []; const fallosLd = [];
  for (const r of paginas) for (const m of html[r].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); ld.push([r, j]); } catch (e) { fallosLd.push(`${r}: JSON-LD no válido`); }
  }
  const tipos = (r) => ld.filter(([p]) => p === r).map(([, j]) => j["@type"] || (j["@graph"] || []).map((g) => g["@type"]).join("+"));
  if (!tipos("/").join().includes("ProfessionalService")) fallosLd.push("/ sin ProfessionalService");
  for (const r of indexables.filter((x) => x !== "/")) if (!tipos(r).includes("BreadcrumbList")) fallosLd.push(`${r} sin BreadcrumbList`);
  if (!tipos("/sobre-nosotros/").includes("AboutPage")) fallosLd.push("sobre-nosotros sin AboutPage");
  const todo = JSON.stringify(ld);
  if (/telephone|priceRange|"price"/.test(todo)) fallosLd.push("datos estructurados con teléfono o precio");
  for (const [r, j] of ld) if (j["@type"] === "FAQPage") {
    const t = texto(html[r]);
    for (const q of j.mainEntity) if (!t.includes(q.name) || !t.includes(q.acceptedAnswer.text)) fallosLd.push(`${r}: pregunta del FAQPage que no se ve igual: ${q.name}`);
  }
  const sobre = ld.find(([r, j]) => j["@type"] === "AboutPage");
  if (!sobre || sobre[1].mainEntity.founder) fallosLd.push("Sobre nosotros: falta o nombra a los socios");
  anota("Datos estructurados (JSON-LD)", !fallosLd.length, fallosLd.join(" | ") || `${ld.length} bloques válidos`);

  const robots = fs.readFileSync(path.join(RAIZ, "robots.txt"), "utf8");
  const okSitemap = !indexables.some((r) => noIndexables.includes(r)) && robots.includes("Sitemap: https://estorkia.com/sitemap.xml") && !/Disallow: \/(gracias|enlaces)/.test(robots);
  anota("Sitemap solo con indexables y robots.txt", okSitemap, `${indexables.length} direcciones en el sitemap`);

  const palabras = (r) => texto(html[r].split('<main id="contenido">')[1].split("</main>")[0]).split(" ").length;
  const tiposPag = indexables.filter((r) => /^\/tipos-de-ayuda\/.+\//.test(r));
  const cortas = tiposPag.map((r) => [r, palabras(r)]);
  anota("Páginas de tipo de ayuda con 350 palabras o más", cortas.every(([, n]) => n >= 350), cortas.map(([r, n]) => `${r.split("/")[2]} ${n}`).join(", "));
}

/* 3. Formularios para Formspree ──────────────────────────── */
{
  const fallos = [];
  const esperados = { "/": ["estudio"], "/contacto/": ["estudio"], "/gracias/": ["estudio-detalles"] };
  for (const [r, nombres] of Object.entries(esperados)) for (const n of nombres) {
    const m = html[r].match(new RegExp(`<form[^>]*name="${n}"[^>]*>([\\s\\S]*?)</form>`));
    if (!m) { fallos.push(`${r}: falta el formulario ${n}`); continue; }
    if (!/method="POST"/.test(m[0]) || !/action="https:\/\/formspree\.io\/f\//.test(m[0])) fallos.push(`${r} ${n}: método o destino`);
    if (!m[1].includes(`name="formulario" value="${n}"`)) fallos.push(`${r} ${n}: campo oculto formulario`);
    if (!m[1].includes('name="_gotcha"')) fallos.push(`${r} ${n}: campo trampa`);
  }
  anota("Formularios listos para Formspree", !fallos.length, fallos.join(" | ") || "estudio y estudio-detalles con campo oculto y trampa");
}

/* 4. Palabras vetadas ─────────────────────────────────────── */
{
  const vetadas = [/cuesta|coste|pagas|precio|tarifa|honorario|gratis|garantía|garantizad|a éxito|whatsapp|pendiente|lorem/gi, /\bTODO\b/g];
  // Revisadas a mano: no hablan de lo que paga el cliente ni son marcadores visibles en producción.
  const revisadas = [
    [/cuesta justificar después/, "dificultad de justificar, no dinero"],
    [/Pendiente de los socios/, "cinta pedida por el encargo; solo en la vista previa, la producción no se construye mientras siga"],
    [/\[POR QUÉ EMPEZAMOS/, "párrafo entre corchetes de sobre-nosotros.md, con la cinta; solo en la vista previa"],
    [/las facturas de luz o gas/, "no es la palabra vetada"],
  ];
  const hallazgos = [];
  const archivos = execSync(`find ${RAIZ} -name "*.html" -o -name "*.txt" -o -name "*.xml" -o -name "*.webmanifest"`).toString().trim().split("\n");
  for (const f of archivos) {
    const t = texto(fs.readFileSync(f, "utf8")) + " " + (fs.readFileSync(f, "utf8").match(/content="[^"]*"|alt="[^"]*"|aria-label="[^"]*"/g) || []).join(" ");
    for (const m of vetadas.flatMap((re) => [...t.matchAll(re)])) {
      const ctx = t.slice(Math.max(0, m.index - 60), m.index + 60);
      const ok = revisadas.find(([re]) => re.test(ctx));
      hallazgos.push({ archivo: path.relative(RAIZ, f), palabra: m[0], ctx, revisada: ok ? ok[1] : null });
    }
  }
  fs.writeFileSync(path.join(OUT, "palabras-vetadas.json"), JSON.stringify(hallazgos, null, 1));
  const sinRevisar = hallazgos.filter((h) => !h.revisada);
  anota("Palabras vetadas", !sinRevisar.length, sinRevisar.length ? sinRevisar.map((h) => `${h.archivo}: «${h.ctx}»`).join(" | ") : `${hallazgos.length} apariciones, todas revisadas`);
}

/* 5. Sobre nosotros, palabra por palabra ─────────────────── */
{
  const md = fs.readFileSync("encargos/archivos/sobre-nosotros.md", "utf8");
  const secc = (t) => md.split(`## ${t}`)[1].split("\n## ")[0];
  const limpio = (s) => s.replace(/\*\*?/g, "").replace(/\s+/g, " ").trim();
  const web = texto(html["/sobre-nosotros/"]);
  const parrafos = [...secc("Cómo empezamos y por qué").split(/\n\s*\n/)].map(limpio).filter(Boolean);
  const falta = parrafos.filter((p) => !web.includes(p));
  // Decisión del 28/12/2026: los nombres de los socios no salen en ninguna página, ni en los datos ocultos.
  const nombran = execSync(`grep -rlE "Andreas|Jorge|Nicolás|Te atiende quien lleva" ${RAIZ} --include=*.html --include=*.txt --include=*.xml --include=*.js --include=*.webmanifest || true`).toString().trim()
    .split("\n").filter((f) => f && !/\/(aviso-legal|privacidad)\/index\.html$/.test(f)).join(" "); // el titular sí sale en los textos legales: lo exige la ley
  const { legal } = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8"));
  for (const r of ["/aviso-legal/", "/privacidad/"]) if (!texto(html[r]).includes(`${legal.titular}, con NIF ${legal.nif} y domicilio en ${legal.domicilio}`) || /sociedad civil/i.test(html[r])) falta.push(`${r}: titular`);
  const h = html["/sobre-nosotros/"];
  const principal = texto(h.split('<main id="contenido">')[1].split("</main>")[0]);
  const orden = ["Sobre nosotros", "Tres socios de Vitoria-Gasteiz que te ayudan a crecer", "Cómo empezamos y por qué", "Pide tu estudio"].map((s) => principal.indexOf(s));
  const enOrden = orden.every((v, i) => v > 0 && (i === 0 || v > orden[i - 1]));
  anota("Sobre nosotros: texto exacto del archivo y orden", !falta.length && !nombran && enOrden && h.includes("sello-300.png"),
    nombran ? "nombran a los socios: " + nombran : falta.length ? "faltan: " + falta.map((p) => p.slice(0, 40)).join(" | ") : `${parrafos.length} párrafos idénticos; ningún nombre de socio fuera de los textos legales`);
}

/* Navegador ──────────────────────────────────────────────── */
const { srv, base } = await servir(RAIZ);
const nav = await chromium.launch();

/* 6. Direcciones: 200, antiguas y 404 ───────────────────── */
{
  const fallos = [];
  const lista = ["/", "/tipos-de-ayuda/", "/tipos-de-ayuda/inversion/", "/tipos-de-ayuda/contratacion/", "/tipos-de-ayuda/digitalizacion/", "/tipos-de-ayuda/energia/",
    "/tipos-de-ayuda/innovacion/", "/contacto/", "/enlaces/", "/aviso-legal/", "/privacidad/", "/cookies/", "/gracias/", "/sobre-nosotros/", "/como-trabajamos/", "/convocatorias/", "/noticias/", "/llego-a-tiempo/", "/estudio/"];
  for (const r of lista) { const s = (await fetch(base + r)).status; if (s !== 200) fallos.push(`${r} → ${s}`); }
  const redir = (await import(path.resolve("src/_data/redirecciones.js"))).default;
  const p = await nav.newPage();
  for (const { desde, hacia } of redir) {
    await p.goto(base + desde); await p.waitForURL((u) => !u.pathname.endsWith(desde.endsWith("/") ? desde : desde), { timeout: 3000 }).catch(() => {});
    const destino = new URL(p.url()); const esperado = hacia.split("#")[0];
    const h = fs.readFileSync(archivoDe(desde.endsWith("/") ? desde : desde), "utf8");
    if (destino.pathname !== esperado || !h.includes(`rel="canonical" href="https://estorkia.com${hacia}"`) || !h.includes("noindex")) fallos.push(`${desde} → ${destino.pathname}`);
  }
  const inventada = (await fetch(base + "/esto-no-existe/")).status;
  if (inventada !== 404) fallos.push(`inventada → ${inventada}`);
  await p.goto(base + "/esto-no-existe/");
  if (!(await p.locator("h1").textContent()).includes("no ha llegado")) fallos.push("la 404 no enseña la página de la marca");
  if (!(await p.locator('main a[href="/"]').count()) || !(await p.locator('main a[href="/#estudio"]').count())) fallos.push("la 404 sin salida al inicio o al formulario");
  await p.close();
  anota("Direcciones: 200, antiguas redirigidas y 404", !fallos.length, fallos.join(" | ") || `${lista.length} con 200, ${redir.length} redirigidas, inventada → 404`);
}

/* 7. Aspecto, consola, red y axe en 390, 768 y 1440 ─────── */
{
  const fallosVista = [], fallosConsola = [], fallosAxe = [];
  for (const ancho of [390, 768, 1440]) {
    const ctx = await nav.newContext({ viewport: { width: ancho, height: ancho === 390 ? 844 : ancho === 768 ? 1024 : 900 } });
    const p = await ctx.newPage();
    let errores = [];
    p.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    p.on("pageerror", (e) => errores.push(String(e)));
    p.on("requestfailed", (q) => { if (!/\.mp4$/.test(q.url())) errores.push("no carga: " + q.url()); });
    p.on("response", (q) => { if (q.status() >= 400 && !q.url().endsWith("/404.html")) errores.push(`${q.status()}: ${q.url()}`); });
    for (const r of paginas) {
      errores = [];
      await p.goto(base + r, { waitUntil: "networkidle" });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); } scrollTo(0, 0); });
      await p.waitForTimeout(300);
      const desborde = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (desborde > 0) fallosVista.push(`${r} a ${ancho}: ${desborde}px de desborde`);
      const fuera = await p.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1) && getComputedStyle(e).position !== "fixed" && !e.closest(".solo-lectores,.trampa,.saltar,.medio,.hoja-esperan ul"); }).slice(0, 3).map((e) => e.tagName + "." + e.className));
      if (fuera.length) fallosVista.push(`${r} a ${ancho}: se sale ${fuera.join(",")}`);
      const nombre = (r === "/" ? "inicio" : r.replace(/^\/|\/$/g, "").replace(/\//g, "_").replace(".html", "")) + `-${ancho}.png`;
      await p.screenshot({ path: path.join(OUT, "capturas", nombre), fullPage: true });
      if (errores.length) fallosConsola.push(`${r} a ${ancho}: ${errores.join(", ")}`);
      if (ancho !== 768) {
        const a = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of a.violations.filter((v) => ["serious", "critical"].includes(v.impact))) fallosAxe.push(`${r} a ${ancho}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target}`);
      }
    }
    await ctx.close();
  }
  anota("Aspecto: sin desborde horizontal ni piezas fuera (capturas en tests/out/capturas)", !fallosVista.length, fallosVista.join(" | ") || `${paginas.length * 3} capturas`);
  anota("Consola y red: 0 errores, 0 archivos que no cargan", !fallosConsola.length, fallosConsola.join(" | ") || "sin errores");
  anota("Accesibilidad (axe): 0 fallos graves o críticos", !fallosAxe.length, fallosAxe.join(" | ") || `${paginas.length * 2} pasadas`);
}

/* 8. Sin JavaScript ──────────────────────────────────────── */
{
  const ctx = await nav.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); const fallos = [];
  for (const r of paginas) {
    await p.goto(base + r);
    const ocultos = await p.evaluate(() => [...document.querySelectorAll("main h1, main h2, main p, main li")].filter((e) => !e.closest("[hidden],template,.solo-lectores,.trampa,dialog,[data-detalles],[data-test-caja],[data-llego-caja]") && (getComputedStyle(e).opacity === "0" || getComputedStyle(e).visibility === "hidden")).length);
    if (ocultos) fallos.push(`${r}: ${ocultos} textos ocultos`);
  }
  await p.goto(base + "/");
  if (!(await p.locator(".test-sinjs a[href='#estudio']").isVisible())) fallos.push("sin JS no se ve el enlace al formulario en lugar del test");
  if (await p.locator("[data-test-caja]").isVisible()) fallos.push("sin JS se ve el test");
  if (!(await p.locator("#menu a").first().isVisible())) fallos.push("sin JS no se ve el menú");
  for (const f of ["estudio"]) if (!(await p.locator(`form[name=${f}] button[type=submit]`).isVisible())) fallos.push(`sin JS no se puede enviar ${f}`);
  await p.goto(base + "/contacto/");
  if (!(await p.locator("#estudio form[name=estudio] button[type=submit]").isVisible())) fallos.push("sin JS no se puede enviar el estudio en contacto");
  // El navegador valida solo: el teléfono mal escrito no pasa.
  const valido = await p.evaluate(() => { const i = document.querySelector("#k-tel"); const r = {}; for (const v of ["600 123 456", "+34 600-123-456", "0034600123456", "500123456", "60012345"]) { i.value = v; r[v] = i.checkValidity(); } return r; });
  if (!valido["600 123 456"] || !valido["+34 600-123-456"] || !valido["0034600123456"] || valido["500123456"] || valido["60012345"]) fallos.push("patrón del teléfono sin JS: " + JSON.stringify(valido));
  await ctx.close();
  anota("Sin JavaScript: todo se lee y los formularios se envían", !fallos.length, fallos.join(" | ") || "menú, textos y formularios visibles; enlace al formulario en lugar del test");
}

/* 9. Movimiento reducido ─────────────────────────────────── */
{
  const ctx = await nav.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const fallos = []; const videos = [];
  p.on("request", (q) => { if (q.url().endsWith(".mp4")) videos.push(q.url()); });
  for (const r of paginas) {
    await p.goto(base + r, { waitUntil: "networkidle" });
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 30)); } });
    const res = await p.evaluate(() => ({
      anim: document.getAnimations().length,
      trans: [...document.querySelectorAll("*")].filter((e) => { const d = getComputedStyle(e).transitionDuration; return d && d.split(",").some((x) => parseFloat(x) > 0); }).length,
      ocultos: [...document.querySelectorAll("main h1, main h2, main h3, main p")].filter((e) => !e.closest("[hidden],template,dialog,.trampa") && getComputedStyle(e).opacity === "0").length,
    }));
    if (res.anim || res.trans || res.ocultos) fallos.push(`${r}: ${res.anim} animaciones, ${res.trans} transiciones, ${res.ocultos} ocultos`);
  }
  if (videos.length) fallos.push("descarga vídeo: " + videos.join(", "));
  const poster = await (await p.goto(base + "/"), p.locator("[data-poster]")).evaluate((i) => i.currentSrc);
  if (!poster.endsWith("hero-final.jpg")) fallos.push("imagen fija: " + poster);
  await ctx.close();
  anota("Movimiento reducido: sin animaciones, sin vídeo y nada oculto", !fallos.length, fallos.join(" | ") || "imagen fija de la cigüeña posada");
}

/* 10. Portada: primera pantalla y vídeo correcto ─────────── */
{
  const fallos = [];
  // Vídeo bloqueado y red lenta («Slow 4G»): el H1 y el botón principal, en la primera pantalla a 390 × 844.
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.route("**/*.mp4", (r) => r.abort());
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await p.goto(base + "/", { waitUntil: "domcontentloaded" });
  // El texto espera al vídeo (pedido del 21/12/2026), pero si el vídeo no arranca aparece en 3 segundos como mucho.
  await p.waitForFunction(() => document.querySelector(".portada").classList.contains("final"), null, { timeout: 3500 }).catch(() => {});
  await p.waitForTimeout(1600);
  const visibles = await p.evaluate(() => ["h1", ".portada .boton-coral"].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && getComputedStyle(document.querySelector(s)).opacity !== "0"; }));
  if (!visibles.every(Boolean)) fallos.push("Slow 4G sin vídeo: H1 o botón fuera de la primera pantalla a los 3 segundos");
  await p.screenshot({ path: path.join(OUT, "capturas", "portada-slow4g-sin-video-390.png") });
  await ctx.close();
  for (const [ancho, alto, esperado, otro] of [[390, 844, "hero-movil.mp4", "hero-escritorio.mp4"], [1440, 900, "hero-escritorio.mp4", "hero-movil.mp4"]]) {
    const c = await nav.newContext({ viewport: { width: ancho, height: alto } }); const q = await c.newPage(); const pedidos = [];
    q.on("request", (x) => { if (x.url().endsWith(".mp4")) pedidos.push(x.url().split("/").pop()); });
    await q.goto(base + "/", { waitUntil: "networkidle" }); await q.waitForTimeout(1500);
    if (!pedidos.includes(esperado) || pedidos.includes(otro)) fallos.push(`a ${ancho}px descarga: ${[...new Set(pedidos)].join(", ") || "nada"}`);
    // Botón de pausa accesible con teclado
    const ctl = q.locator("[data-control-video]");
    if (!(await ctl.isVisible())) fallos.push(`a ${ancho}px no se ve el botón de pausa`);
    else {
      await ctl.focus(); await q.keyboard.press("Enter");
      if (!(await q.locator("[data-video]").evaluate((v) => v.paused))) fallos.push("el botón no pausa el vídeo");
      if (!(await ctl.textContent()).includes("Reanudar")) fallos.push("el botón no cambia a Reanudar");
      await q.keyboard.press("Enter"); await q.waitForTimeout(300);
      if (await q.locator("[data-video]").evaluate((v) => v.paused)) fallos.push("el botón no reanuda");
    }
    await c.close();
  }
  // Ahorro de datos: imagen fija, sin vídeo.
  {
    const c = await nav.newContext({ viewport: { width: 1440, height: 900 } }); const q = await c.newPage(); const pedidos = [];
    await q.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
    q.on("request", (x) => { if (x.url().endsWith(".mp4")) pedidos.push(x.url()); });
    await q.goto(base + "/", { waitUntil: "networkidle" });
    if (pedidos.length) fallos.push("con ahorro de datos descarga el vídeo");
    await c.close();
  }
  // Contraste del texto sobre cualquier fotograma, con el velo.
  {
    let peorLead = 99, peorCoral = 99;
    for (const [ancho, alto] of [[1440, 900], [1024, 768], [1920, 1080]]) {
    const c = await nav.newContext({ viewport: { width: ancho, height: alto } }); const q = await c.newPage();
    await q.goto(base + "/", { waitUntil: "networkidle" });
    const lum = (r, g, b) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const crema = lum(0xf7, 0xf4, 0xee), coral = lum(0xe7, 0x6f, 0x51);
    for (const t of [0, 1, 2, 3, 4, 5, 6, 7, 7.9]) {
      for (const fin of [false, true]) {
        await q.evaluate(async ([t, fin]) => {
          const v = document.querySelector("[data-video]"); v.pause(); v.currentTime = t; await new Promise((ok) => v.addEventListener("seeked", ok, { once: true }));
          const p = document.querySelector("[data-portada]"); p.classList.toggle("final", fin);
          for (const e of [p.querySelector(".medio img"), v, p.querySelector(".velo")]) e.style.transition = "none";
          document.querySelector(".texto-portada").style.visibility = "hidden";
        }, [t, fin]);
        await q.waitForTimeout(80);
        // Mientras se ve el vídeo (sin «final») el texto está oculto a propósito: solo se mide cuando se ve.
        if (!fin) {
          const op = await q.evaluate(() => { const t = document.querySelector(".texto-portada"); t.style.visibility = ""; const o = Number(getComputedStyle(document.querySelector(".portada .entradilla")).opacity); t.style.visibility = "hidden"; return o; });
          if (op > 0.01) fallos.push(`fotograma ${t}: texto visible sin velo`);
          continue;
        }
        for (const [sel, ref, peor] of [[".portada .entradilla", crema, "lead"], [".portada h1 em", coral, "coral"]]) {
          const caja = await q.locator(sel).boundingBox();
          const png = await q.screenshot({ clip: caja });
          const { data, info } = await sharpLike(png);
          let maxL = 0; for (let i = 0; i < data.length; i += 4) maxL = Math.max(maxL, lum(data[i], data[i + 1], data[i + 2]));
          const ratio = (Math.max(ref, maxL) + 0.05) / (Math.min(ref, maxL) + 0.05);
          if (peor === "lead") peorLead = Math.min(peorLead, ratio); else peorCoral = Math.min(peorCoral, ratio);
        }
      }
    }
    await c.close();
    }
    if (peorLead < 4.5) fallos.push(`entradilla: contraste mínimo ${peorLead.toFixed(2)}:1`);
    if (peorCoral < 3) fallos.push(`titular coral: contraste mínimo ${peorCoral.toFixed(2)}:1`);
    resultados.contraste = `entradilla ≥ ${peorLead.toFixed(2)}:1, titular coral ≥ ${peorCoral.toFixed(2)}:1 (peor píxel de fondo, 9 fotogramas con el texto a la vista, a 1024, 1440 y 1920; durante el vídeo, texto oculto)`;
  }
  anota("Portada: primera pantalla, vídeo según pantalla, pausa y contraste", !fallos.length, fallos.join(" | ") || resultados.contraste);
}

/* 11. Menú ───────────────────────────────────────────────── */
{
  const fallos = []; const orden = ["Sobre nosotros", "Cómo trabajamos", "Convocatorias", "Noticias"];
  for (const ancho of [1440, 390]) {
    const c = await nav.newContext({ viewport: { width: ancho, height: 900 } }); const p = await c.newPage();
    for (const [r, activo] of [["/sobre-nosotros/", "Sobre nosotros"], ["/como-trabajamos/", "Cómo trabajamos"], ["/convocatorias/", "Convocatorias"], ["/noticias/", "Noticias"], ["/", null]]) {
      await p.goto(base + r);
      if (ancho === 390) {
        const b = p.locator(".boton-menu"); await b.click();
        if ((await b.getAttribute("aria-expanded")) !== "true") fallos.push(`${r} móvil: el botón no abre`);
        if (r === "/") { await p.keyboard.press("Escape"); if ((await b.getAttribute("aria-expanded")) !== "false" || !(await b.evaluate((e) => e === document.activeElement))) fallos.push("Escape no cierra el menú ni devuelve el foco"); await b.click(); }
      }
      const items = await p.locator("#menu ul a").evaluateAll((as) => as.filter((a) => a.offsetParent).map((a) => [a.textContent.trim(), a.getAttribute("aria-current")]));
      if (items.map((x) => x[0]).join() !== orden.join()) fallos.push(`${r} a ${ancho}: orden ${items.map((x) => x[0]).join(", ")}`);
      const marcados = items.filter((x) => x[1] === "page").map((x) => x[0]);
      if ((activo && marcados.join() !== activo) || (!activo && marcados.length)) fallos.push(`${r} a ${ancho}: aria-current en ${marcados.join() || "ninguno"}`);
      const botones = await p.locator("#menu .acciones a").allTextContents();
      if (!botones[0].includes("Pide tu estudio personalizado") || botones.length !== 1) fallos.push(`${r} a ${ancho}: botones del menú`);
    }
    await c.close();
  }
  anota("Menú: cuatro apartados en orden y aria-current (escritorio y móvil)", !fallos.length, fallos.join(" | ") || "correcto en 1440 y 390");
}

/* 12. Test con teclado y ratón; respuestas al formulario ── */
{
  const fallos = [];
  const c = await nav.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  await p.goto(base + "/#test");
  const legendActiva = () => p.evaluate(() => document.activeElement && document.activeElement.tagName === "LEGEND" ? document.activeElement.textContent : null);
  // Ratón
  await p.getByLabel("Industria", { exact: true }).check(); await p.click("[data-test-siguiente]");
  if (!(await legendActiva() || "").includes("Qué quieres hacer")) fallos.push("el foco no pasa a la pregunta 2");
  if (!(await p.locator("[data-test-anuncio]").textContent()).includes("Pregunta 2 de 5")) fallos.push("no se anuncia el paso");
  await p.click("[data-test-siguiente]");
  if (!(await p.locator("[data-test-error]").isVisible())) fallos.push("sin respuesta no avisa");
  await p.getByRole("checkbox", { name: "Contratar a alguien" }).check(); await p.getByLabel("Ahorrar energía o poner placas solares").check(); await p.click("[data-test-siguiente]");
  // Atrás sin perder respuestas
  await p.click("[data-test-atras]");
  if (!(await p.getByRole("checkbox", { name: "Contratar a alguien" }).isChecked())) fallos.push("al volver atrás se pierde la respuesta");
  await p.click("[data-test-siguiente]");
  const zonas = await p.locator('fieldset[data-paso="3"] label').allTextContents();
  if (zonas.map((z) => z.trim()).join() !== "Vitoria-Gasteiz,Resto de Álava,Bizkaia,Gipuzkoa") fallos.push("opciones de la pregunta 3: " + zonas.join());
  // Teclado: la primera opción (Vitoria-Gasteiz) con la barra espaciadora e Intro para seguir
  await p.keyboard.press("Tab"); await p.keyboard.press("Space"); await p.keyboard.press("Enter");
  if (!(await legendActiva() || "").includes("Cuánto quieres invertir")) fallos.push("con teclado no avanza a la pregunta 4");
  const importes = (await p.locator('fieldset[data-paso="4"] label').allTextContents()).map((z) => z.trim());
  if (!importes.slice(0, 3).every((z) => /\u00a0€$/.test(z))) fallos.push("importes sin espacio duro antes de €: " + importes.join());
  await p.getByLabel("De 20.000 a 100.000").check(); await p.click("[data-test-siguiente]");
  await p.getByLabel("Ya he empezado").check(); await p.click("[data-test-siguiente]");
  // Resultado: ayudas destacadas de Álava para contratar o energía, con plazo vivo, como mucho cuatro
  const datosAyudas = JSON.parse(await p.locator("[data-test-ayudas-datos]").textContent());
  const hoyMadrid = new Date().toLocaleDateString("sv", { timeZone: "Europe/Madrid" });
  const esperadas = datosAyudas.filter((a) => ["contratar", "energia"].includes(a.necesidad) && a.territorios.includes("Álava") && (!a.cierre || a.cierre >= hoyMadrid)).slice(0, 4).map((a) => a.nombre);
  const vistas = await p.locator("[data-test-ayudas] strong").allTextContents();
  const tipos = await p.locator("[data-test-tipos] strong").allTextContents();
  if (esperadas.length) {
    if (vistas.join("|") !== esperadas.join("|")) fallos.push(`ayudas del resultado: ${vistas.join(", ")} y deberían ser ${esperadas.join(", ")}`);
    if (!(await p.locator("[data-test-ayudas] a").first().getAttribute("href")).startsWith("/convocatorias/#conv-")) fallos.push("las ayudas no enlazan a Convocatorias");
    if (tipos.length) fallos.push("con ayudas, no deberían salir los tipos");
  } else if (tipos.length < 1 || tipos.length > 3) fallos.push(`sin ayudas destacadas, el resultado enseña ${tipos.length} tipos`);
  if (vistas.length > 4) fallos.push(`${vistas.length} ayudas en el resultado`);
  if (!(await p.locator("[data-test-resultado]").textContent()).includes("Esto es una orientación. En el estudio te decimos qué ayudas concretas puedes pedir")) fallos.push("falta el texto de orientación");
  if (!(await p.locator("[data-test-empezado]").isVisible())) fallos.push("falta el aviso de «ya he empezado»");
  // El formulario está ahí mismo, con lo contestado dentro, y solo pide empresa, nombre, correo y teléfono
  const corto = p.locator("[data-test-resultado] form[name=estudio-test]");
  if (!(await corto.isVisible()) || await corto.locator(".campo input:visible, .campo select:visible").count() !== 4 || await corto.locator("[name=empresa][required]:visible").count() !== 1 || await corto.locator("input[type=email][required]:visible").count() !== 1) fallos.push("el resultado no pide empresa, nombre, correo y teléfono");
  if (await corto.locator("[data-que]").inputValue() !== "contratar" || !(await corto.locator("[data-test]").inputValue()).includes("Industria")) fallos.push("el formulario del resultado no lleva lo contestado");
  await corto.locator("button[type=submit]").click();
  if (await corto.locator(".error:not([hidden])").count() !== 4 || (await p.evaluate(() => document.activeElement.id)) !== "t-empresa") fallos.push("el formulario del resultado no avisa de los campos vacíos");
  const oculto = await p.locator("#e-que").inputValue(), resp = await p.locator('form[name=estudio] [data-test]').inputValue();
  if (!resp.includes("Industria") || !resp.includes("Vitoria-Gasteiz") || !resp.includes("Ya he empezado")) fallos.push("las respuestas no llegan al formulario: " + resp);
  if (oculto !== "contratar") fallos.push("no se preselecciona qué quieres hacer: " + oculto);
  if (p.url().includes("Industria") || p.url().includes("?")) fallos.push("las respuestas aparecen en la dirección");
  // Y siguen ahí al recargar
  await p.reload(); if (!(await p.locator('form[name=estudio] [data-test]').inputValue()).includes("Industria")) fallos.push("al recargar se pierden las respuestas");
  // Sin ayudas destacadas para lo elegido: salen los tipos de ayuda
  await p.goto("about:blank"); await p.goto(base + "/#test");
  await p.getByLabel("Servicios", { exact: true }).check(); await p.click("[data-test-siguiente]");
  await p.getByLabel("Vender fuera").check(); await p.click("[data-test-siguiente]");
  await p.getByRole("radio", { name: "Gipuzkoa" }).check(); await p.click("[data-test-siguiente]");
  await p.getByLabel("Aún no lo sé").first().check(); await p.click("[data-test-siguiente]");
  await p.getByLabel("Este año").check(); await p.click("[data-test-siguiente]");
  const sinAyudas = datosAyudas.filter((a) => a.necesidad === "exportar" && a.territorios.includes("Gipuzkoa") && (!a.cierre || a.cierre >= hoyMadrid)).length;
  const tipos2 = await p.locator("[data-test-tipos] strong").allTextContents(), vistas2 = await p.locator("[data-test-ayudas] strong").count();
  if (sinAyudas === 0 && (vistas2 || !tipos2.length || !(await p.locator("[data-test-tipos] a").first().getAttribute("href")).startsWith("/tipos-de-ayuda/"))) fallos.push(`sin ayudas para lo elegido: ${vistas2} ayudas y ${tipos2.length} tipos`);
  await c.close();
  anota("Test: ratón, teclado, volver atrás, ayudas del resultado y formulario ahí mismo", !fallos.length, fallos.join(" | ") || `resultado con ${vistas.length} ayudas destacadas (${vistas.join(", ")}); sin ayudas, ${tipos2.length} tipos`);
}

/* 13. Formularios: vacíos, teléfono, doble clic, fallo de red, gracias ── */
{
  const fallos = [];
  const c = await nav.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  // Simulamos Formspree para no enviar nada de verdad.
  let envios = 0, modo = "bien";
  await p.route("https://formspree.io/**", async (r) => { envios++; await new Promise((ok) => setTimeout(ok, 400)); if (modo === "red") return r.abort(); r.fulfill({ status: modo === "bien" ? 200 : 500, contentType: "application/json", body: "{}" }); });
  await p.goto(base + "/");
  await p.evaluate(() => document.querySelectorAll("form[data-simulado]").forEach((f) => f.removeAttribute("data-simulado")));
  const f = p.locator("form[name=estudio]");
  await f.locator("button[type=submit]").click();
  const err = await f.locator(".error:not([hidden])").count();
  if (err !== 5) fallos.push(`campos vacíos: ${err} errores visibles (esperados 5)`);
  if ((await p.evaluate(() => document.activeElement.id)) !== "e-que") fallos.push("el foco no va al primer error");
  if ((await f.locator("#e-tel").getAttribute("aria-describedby")) !== "e-tel-pista e-tel-error") fallos.push("aria-describedby del teléfono");
  await f.locator("#e-que").selectOption("energia"); await f.locator("#e-empresa").fill("Empresa de prueba"); await f.locator("#e-nombre").fill("Prueba"); await f.locator("#e-correo").fill("ana@empresa.com");
  await f.locator("#e-tel").fill("512 345 678"); await f.locator("button[type=submit]").click();
  if (!(await f.locator("#e-tel-error").isVisible())) fallos.push("teléfono mal escrito no avisa");
  if (envios) fallos.push("envía con errores");
  // Fallo de red: no se pierde lo escrito y se ofrece el correo
  await f.locator("#e-tel").fill("+34 600-123-456"); modo = "red";
  await f.locator("button[type=submit]").click(); await p.waitForTimeout(700);
  if (!(await f.locator("[data-fallo]").isVisible()) || !(await f.locator("[data-fallo]").textContent()).includes("estorkia@estorkia.com")) fallos.push("fallo de red sin aviso con el correo");
  if ((await f.locator("#e-nombre").inputValue()) !== "Prueba") fallos.push("tras el fallo se pierde lo escrito");
  // Doble clic: un solo envío
  envios = 0; modo = "bien";
  await f.locator("button[type=submit]").evaluate((b) => { b.click(); b.click(); });
  await p.waitForURL("**/gracias/", { timeout: 5000 }).catch(() => fallos.push("no llega a /gracias/"));
  if (envios !== 1) fallos.push(`doble clic: ${envios} envíos`);
  if (!(await p.locator("[data-detalles]").isVisible())) fallos.push("en /gracias/ no aparece el segundo formulario");
  const codigo = await p.locator("form[name=estudio-detalles] [data-codigo]").inputValue();
  if (!/^[A-Z0-9]{6,}$/.test(codigo)) fallos.push("el segundo formulario no lleva el código");
  await p.evaluate(() => document.querySelectorAll("form[data-simulado]").forEach((f) => f.removeAttribute("data-simulado")));
  // Los datos de contacto ya se dieron en el primer formulario: aquí no se repiten.
  if (await p.locator("form[name=estudio-detalles]").locator("[name=empresa],[name=nombre],[name=email],[name=telefono]").count()) fallos.push("/gracias/ vuelve a pedir los datos de contacto");
  await p.locator("#g-mas").fill("Una prueba"); await p.locator("form[name=estudio-detalles] button[type=submit]").click(); await p.waitForTimeout(700);
  if (!(await p.locator('[data-confirmacion="estudio-detalles"]').isVisible())) fallos.push("el segundo formulario no confirma");
  // /gracias/ abierta directamente: sin segundo formulario
  const c2 = await nav.newContext(); const p2 = await c2.newPage(); await p2.goto(base + "/gracias/");
  if (await p2.locator("[data-detalles]").isVisible()) fallos.push("/gracias/ abierta directamente enseña el segundo formulario");
  await c2.close();
  await c.close();
  anota("Formulario de estudio: vacíos, teléfono, fallo de red, doble clic y gracias", !fallos.length, fallos.join(" | ") || "todo correcto (Formspree simulado)");
}

/* 14. Un solo botón en la barra del móvil y nada de «Te llamamos» ─ */
{
  const fallos = [];
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await c.newPage();
  await p.goto(base + "/sobre-nosotros/");
  const barra = p.locator(".barra-movil a");
  if ((await barra.count()) !== 1 || !(await barra.isVisible())) fallos.push("la barra fija no lleva un único botón a la vista");
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
  const tapa = await p.evaluate(() => { const b = document.querySelector(".barra-movil a").getBoundingClientRect(); const ult = [...document.querySelectorAll(".pie .cierre a")].pop().getBoundingClientRect(); return ult.bottom > b.top; });
  if (tapa) fallos.push("la barra tapa el pie");
  await p.goto(base + "/contacto/"); await p.locator("#k-nombre").focus();
  if (await p.evaluate(() => !document.body.classList.contains("escribiendo"))) fallos.push("la barra no se aparta al escribir");
  await c.close();
  let formularios = 0;
  for (const [r, h] of Object.entries(html)) {
    if (/te llamamos|te-llamamos|data-llamada/i.test(h)) fallos.push(`${r}: vuelve «Te llamamos»`);
    for (const [, form, dentro] of h.matchAll(/<form[^>]*name="([^"]+)"[^>]*data-formulario[^>]*>([\s\S]*?)<\/form>/g)) {
      if (form === "estudio-detalles") continue; formularios++;
      for (const n of ["empresa", "nombre", "email", "telefono"]) if (!(dentro.match(/<input[^>]*>/g) || []).some((x) => x.includes(`name="${n}"`) && / required/.test(x))) fallos.push(`${r}: el formulario ${form} no obliga a poner ${n}`);
    }
  }
  anota("Un solo botón, sin «Te llamamos», y todos los formularios piden empresa, nombre, correo y teléfono", !fallos.length && formularios >= 7, fallos.join(" | ") || "barra móvil con un botón; " + formularios + " formularios con los cuatro datos obligatorios");
}

/* 14b. Un solo aspecto en todas las páginas (pedido el 28/12/2026) ─ */
{
  const fallos = []; let vistas = 0;
  const c = await nav.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }); const p = await c.newPage();
  for (const r of Object.keys(html)) {
    if (/http-equiv="refresh"/.test(html[r])) continue;
    vistas++; await p.goto(base + r);
    fallos.push(...(await p.evaluate(async () => {
      const f = [], est = (e, s) => getComputedStyle(e, s), MARINO = "rgb(29, 53, 87)", LIMPIO = ["rgba(0, 0, 0, 0)", MARINO];
      if (est(document.body).backgroundColor !== MARINO) f.push("fondo " + est(document.body).backgroundColor);
      for (const e of document.querySelectorAll("main > section:not(.portada), main > div, .pie")) if (!LIMPIO.includes(est(e).backgroundColor) && !e.matches(".estudio-coral")) f.push(`sección de otro color: ${e.className}`);
      // La única sección al revés es el cierre de la portada: fondo coral y botón azul (pedido el 28/12/2026)
      const cierre = document.querySelector(".estudio-coral");
      if (!!cierre !== (location.pathname === "/")) f.push("la sección coral solo va en la portada");
      if (cierre && (est(cierre).backgroundColor !== "rgb(231, 111, 81)" || est(cierre.querySelector("button[type=submit]")).backgroundColor !== MARINO)) f.push("el cierre de la portada no tiene los colores al revés");
      const cab = document.querySelector(".cabecera");
      if (cab && (parseFloat(est(cab).borderBottomWidth) || !est(cab, "::after").backgroundImage.includes("gradient"))) f.push("raya bajo el menú o sin degradado");
      await document.fonts.ready;
      const h = document.querySelector("h1"); if (!est(h).fontFamily.includes("Bricolage") || !document.fonts.check('800 40px "Bricolage Grotesque Variable"') || !document.fonts.check('16px "Figtree Variable"')) f.push("letra");
      for (const i of document.querySelectorAll(".organismos img")) { i.loading = "eager"; await i.decode().catch(() => f.push("logotipo que no carga: " + i.alt)); const a = i.getBoundingClientRect(), b = i.parentElement.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom || a.left < b.left || a.right > b.right) f.push("logotipo fuera de su ficha: " + i.alt); }
      return f;
    })).map((x) => `${r}: ${x}`));
  }
  await c.close();
  anota("Todas las páginas con el mismo azul, la misma letra y sin raya bajo el menú", !fallos.length, fallos.slice(0, 8).join(" | ") || `${vistas} páginas`);
}

/* 15. HTML válido ────────────────────────────────────────── */
{
  const r = sh(`npx html-validate --formatter text "${RAIZ}/**/*.html"`);
  const errores = (r.stdout.match(/error/g) || []).length;
  fs.writeFileSync(path.join(OUT, "html-validate.txt"), r.stdout + r.stderr);
  anota("HTML válido (html-validate)", r.status === 0, r.status === 0 ? "0 errores" : `${errores} errores, ver tests/out/html-validate.txt: ` + r.stdout.split("\n").slice(0, 6).join(" | "));
}

/* 16. Enlaces rotos ──────────────────────────────────────── */
{
  // Las redes sociales no se pueden comprobar desde este entorno (red cerrada): se saltan y se dice en el informe.
  const r = await sha(`npx linkinator ${base}/ ${base}/enlaces/ ${base}/gracias/ ${base}/404.html --recurse --skip "facebook\\.com|linkedin\\.com|//x\\.com|instagram\\.com|formspree\\.io|^https://estorkia\\.com" --format json`);
  let rotos = [], total = 0;
  try { const j = JSON.parse(r.stdout); total = j.links.length; rotos = j.links.filter((l) => l.state === "BROKEN");
    const vistas = new Set(j.links.map((l) => l.url.startsWith(base) ? new URL(l.url).pathname : "")), sinVer = indexables.filter((x) => !vistas.has(x)); if (sinVer.length) rotos.push({ url: "páginas sin recorrer: " + sinVer.join(", "), status: "-", parent: "linkinator" }); } catch (_) { rotos = [{ url: "linkinator no devolvió JSON: " + r.stderr.slice(0, 200) }]; }
  anota("Enlaces (linkinator)", !rotos.length, rotos.length ? rotos.map((l) => `${l.url} (${l.status}) en ${l.parent}`).join(" | ") : `${total} enlaces internos revisados, 0 rotos (sin comprobar: redes sociales, por la red cerrada, y las direcciones absolutas de estorkia.com, que apuntan a la web aún sin publicar)`);
}

/* 17. Lighthouse en móvil: tests/lighthouse.mjs ────────── */
if (process.env.SIN_FASES) {} else if (!process.env.RAPIDO) await lighthouse({ anota, sha, OUT, base, chrome: chromium.executablePath(), paginas: indexables });
else anota("Lighthouse móvil", true, "saltado (RAPIDO=1)");

await nav.close(); srv.close();
fs.writeFileSync(path.join(OUT, "resultado.json"), JSON.stringify(resultados, null, 1));
const malos = resultados.filter((r) => !r.ok);
console.log(`\n${resultados.length - malos.length} de ${resultados.length} comprobaciones correctas.`);
process.exit(malos.length ? 1 : 0);

// Decodifica un PNG de captura a RGBA con el propio navegador (sin dependencias nuevas).
async function sharpLike(png) {
  const pg = await nav.newPage();
  const res = await pg.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const cv = new OffscreenCanvas(img.width, img.height); const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
    return { data: Array.from(cx.getImageData(0, 0, img.width, img.height).data), info: { width: img.width, height: img.height } };
  }, png.toString("base64"));
  await pg.close();
  return res;
}
