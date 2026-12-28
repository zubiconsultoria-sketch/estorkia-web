// Pruebas propias de la fase 2: convocatorias y noticias.
// Se construye una web aparte (/tmp/estorkia-prueba) con datos de prueba publicados, sin tocar los reales.
import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { ayudasVisibles as todasVisibles, TERRITORIOS, NECESIDADES } from "../src/assets/js/tablero-logica.js";
import { leerAyudas } from "../lib/leer-ayudas.js";
// El listado de Convocatorias solo enseña las destacadas.
const ayudasVisibles = (datos, opciones) => todasVisibles(datos, opciones).filter((a) => a.destacada);
import { estado } from "../src/assets/js/calendario-logica.js";
import { AxeBuilder } from "@axe-core/playwright";

const PRUEBA = "/tmp/estorkia-prueba";
const TMP = "/tmp/estorkia-fase2";
const NOTICIAS = "src/noticias";
const FOTOS = "src/assets/img/noticias";

export async function fase2({ anota, nav, sh, sha, OUT, servir, texto, RAIZ, base: baseReal }) {
  fs.mkdirSync(TMP, { recursive: true });

  /* A. Lógica: node --test ─────────────────────────────── */
  {
    const r = sh("node --test tests/calendario-logica.test.mjs");
    const pasan = Number((r.stdout.match(/# pass (\d+)/) || [])[1] || 0), fallan = Number((r.stdout.match(/# fail (\d+)/) || [])[1] || 0);
    anota("Lógica del calendario (node --test)", r.status === 0 && pasan === 10 && fallan === 0, `${pasan} correctas, ${fallan} fallidas`);
  }

  /* B. Importador: un Excel bueno y tres malos ─────────── */
  {
    const fallos = [];
    const original = "datos/Estorkia_Ayudas_2027_para_revisar.xlsx";
    const salida = path.join(TMP, "ayudas.json");
    fs.copyFileSync("src/_data/ayudas-2027.json", salida);
    const antes = fs.readFileSync(salida, "utf8");
    const ok = sh(`node scripts/importar-ayudas.mjs ${original} ${path.join(TMP, "buena.json")}`);
    if (ok.status !== 0) fallos.push("el Excel bueno no se importa: " + ok.stderr.slice(0, 200));
    const variante = async (nombre, cambio) => {
      const libro = new ExcelJS.Workbook(); await libro.xlsx.readFile(original);
      const hoja = libro.getWorksheet("Ayudas"); const col = {};
      hoja.getRow(4).eachCell((c, n) => { col[String(c.value).trim()] = n; });
      cambio(hoja, col); const f = path.join(TMP, nombre + ".xlsx"); await libro.xlsx.writeFile(f); return f;
    };
    const malos = {
      "fecha 31/02/2027": await variante("fecha", (h, c) => { h.getRow(5).getCell(c["Cierre"]).value = "31/02/2027"; }),
      "mes 13": await variante("mes", (h, c) => { h.getRow(5).getCell(c["Meses"]).value = "1, 13"; }),
      "código repetido": await variante("codigo", (h, c) => { h.getRow(6).getCell(c["Código"]).value = h.getRow(5).getCell(c["Código"]).value; }),
    };
    for (const [nombre, f] of Object.entries(malos)) {
      const r = sh(`node scripts/importar-ayudas.mjs ${f} ${salida}`);
      if (r.status === 0) fallos.push(`${nombre}: se aceptó`);
      if (!/No se ha cambiado nada/.test(r.stderr)) fallos.push(`${nombre}: sin mensaje claro`);
      if (fs.readFileSync(salida, "utf8") !== antes) fallos.push(`${nombre}: tocó el JSON`);
    }
    anota("Importador: bueno se importa; 31/02, mes 13 y código repetido se rechazan sin tocar el JSON", !fallos.length, fallos.join(" | ") || "4 Excel probados");
  }

  /* C. Producción y vista previa con borradores ────────── */
  {
    const prod = sh(`npx @11ty/eleventy --output=${TMP}/prod`, { ENTORNO: "produccion", MOSTRAR_BORRADORES: "1" });
    const ceroAyudas = path.join(TMP, "ayudas-cero.json"), reales = leerAyudas("src/_data/ayudas-2027.json");
    fs.writeFileSync(ceroAyudas, JSON.stringify({ ...reales, ayudas: reales.ayudas.map((a) => ({ ...a, publicar: false })) }));
    const previa = sh(`npx @11ty/eleventy --output=${TMP}/previa`, { MOSTRAR_BORRADORES: "1", AYUDAS_ARCHIVO: ceroAyudas });
    sh(`npx @11ty/eleventy --output=${TMP}/cero`, { AYUDAS_ARCHIVO: ceroAyudas });
    const conv = previa.status === 0 ? fs.readFileSync(`${TMP}/previa/convocatorias/index.html`, "utf8") : "";
    const ok = prod.status !== 0 && previa.status === 0 && conv.includes("Borrador sin revisar");
    anota("Borradores: producción con MOSTRAR_BORRADORES falla; vista previa funciona y los marca", ok,
      `producción → ${prod.status !== 0 ? "falla" : "NO falla"}; vista previa → ${previa.status === 0 ? "construye" : "falla"}, cinta «Borrador sin revisar» ${conv.includes("Borrador sin revisar") ? "visible" : "ausente"}`);
  }

  /* D. Datos de prueba: ayudas publicadas y noticias ───── */
  const datosReales = leerAyudas("src/_data/ayudas-2027.json");
  const datosPrueba = { ...datosReales, ayudas: datosReales.ayudas.map((a) => ({ ...a, publicar: true })) };
  fs.writeFileSync(path.join(TMP, "ayudas-prueba.json"), JSON.stringify(datosPrueba));
  const cuerpo = Array.from({ length: 30 }, () => "Texto de prueba para comprobar el listado de noticias con un cuerpo de longitud normal.").join(" ");
  const fixtures = [], noticiasReales = fs.readdirSync(NOTICIAS).filter((f) => f.endsWith(".md") && /^publicar: true$/m.test(fs.readFileSync(`${NOTICIAS}/${f}`, "utf8"))).length, totalNoticias = 12 + noticiasReales;
  const titulares = ["Corta", "Un titular de longitud media para ver cómo se reparte", "Un titular muy largo, de casi noventa caracteres, para ver que no se solapa con nada"];
  const ambitos = ["Euskadi", "Álava", "Bizkaia", "Gipuzkoa", "Estado", "Europa"];
  for (let i = 0; i < 12; i++) {
    const f = `${NOTICIAS}/prueba-fase2-${String(i).padStart(2, "0")}.md`;
    fs.writeFileSync(f, `---\ntitulo: "${titulares[i % 3]} ${i}"\nsubtitulo: "Subtítulo de prueba número ${i}, con el largo de un resumen de verdad para comprobar que se corta bien en el listado y no tapa nada."\nfecha: "2026-12-${String(i + 1).padStart(2, "0")}"\n${i === 11 ? 'actualizada: "2026-12-20"\n' : ""}ambito: "${ambitos[i % 6]}"\n${i === 11 ? 'imagen: "prueba-foto"\nimagen_alt: "Cigüeña sobre el puente al atardecer"\ncredito_imagen: "Foto: Estorkia"\n' : ""}fuente_nombre: "Fuente de prueba"\nfuente_url: "https://example.org/fuente"\npublicar: true\n---\n${cuerpo}\n`);
    fixtures.push(f);
  }
  const oculta = `${NOTICIAS}/prueba-fase2-oculta.md`;
  fs.writeFileSync(oculta, `---\ntitulo: "Noticia oculta de prueba"\nsubtitulo: "No debe salir."\nfecha: "2026-12-27"\nambito: "Europa"\nfuente_nombre: "X"\nfuente_url: "https://example.org/x"\npublicar: false\n---\nOculta.\n`);
  fixtures.push(oculta);
  const fotos = fs.readdirSync("tests/datos/fotos").map((f) => { fs.copyFileSync(`tests/datos/fotos/${f}`, `${FOTOS}/${f}`); return `${FOTOS}/${f}`; });
  const limpiar = () => { for (const f of [...fixtures, ...fotos]) fs.rmSync(f, { force: true }); };

  let construida, mala, sinPortada;
  try {
    construida = sh(`npx @11ty/eleventy --output=${PRUEBA}`, { AYUDAS_ARCHIVO: path.join(TMP, "ayudas-prueba.json"), HOY: "2026-12-28" });
    sinPortada = sh(`npx @11ty/eleventy --output=${TMP}/tarde`, { AYUDAS_ARCHIVO: path.join(TMP, "ayudas-prueba.json"), HOY: "2027-02-10" });
    fs.writeFileSync(`${NOTICIAS}/prueba-fase2-mala.md`, `---\ntitulo: "Mala"\nfecha: "2027-02-30"\nambito: "Europa"\npublicar: true\n---\nx\n`);
    fixtures.push(`${NOTICIAS}/prueba-fase2-mala.md`);
    mala = sh(`npx @11ty/eleventy --output=${TMP}/mala`);
  } finally { limpiar(); }
  if (construida.status !== 0) { anota("Web de prueba de la fase 2", false, (construida.stdout + construida.stderr).slice(-400)); return; }
  anota("Noticia sin campo obligatorio o con fecha inválida: la construcción falla", mala.status !== 0 && /faltan campos obligatorios/.test(mala.stdout + mala.stderr),
    ((mala.stdout + mala.stderr).match(/Noticia [^\n]+/) || ["no falló"])[0]);

  const { srv, base } = await servir(PRUEBA, 0);
  const leer = (r) => fs.readFileSync(path.join(PRUEBA, r.endsWith("/") ? r + "index.html" : r), "utf8");

  /* E. Que no caduque: reloj fijado ────────────────────── */
  {
    const fallos = []; const resumen = [];
    for (const dia of ["2026-12-28", "2027-01-02", "2027-02-15", "2027-02-16", "2027-12-31"]) {
      const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
      const p = await ctx.newPage();
      await p.clock.setFixedTime(new Date(`${dia}T11:00:00+01:00`));
      await p.goto(base + "/convocatorias/"); await p.waitForTimeout(300);
      const tarjetas = await p.$$eval("[data-tablero] > li:not([hidden])", (ls) => ls.map((l) => ({ id: l.dataset.id, tipo: l.dataset.tipo, clase: l.querySelector("[data-estado]").className, txt: l.querySelector("[data-estado] span").textContent })));
      const esperadas = ayudasVisibles(datosPrueba, { hoy: dia });
      for (const t of tarjetas) {
        const a = datosPrueba.ayudas.find((x) => x.id === t.id); const e = estado(a, dia, datosPrueba.anio);
        if (!e) fallos.push(`${dia}: «${a.nombre}» cerrada y visible`);
        else if (e.texto !== t.txt) fallos.push(`${dia}: «${a.nombre}» dice «${t.txt}» y debería «${e.texto}»`);
        if (t.tipo === "prevista" && /abierta|ultimo-mes|proxima/.test(t.clase)) fallos.push(`${dia}: prevista «${a.nombre}» como abierta`);
      }
      if (tarjetas.length !== esperadas.length) fallos.push(`${dia}: ${tarjetas.length} visibles y deberían ser ${esperadas.length}`);
      const orden = tarjetas.map((t) => t.id).join(), ordenOk = esperadas.map((a) => a.id).join();
      if (orden !== ordenOk) fallos.push(`${dia}: orden distinto`);
      const vit = tarjetas.find((t) => t.id === "fomento-de-la-contratacion-laboral-en-vitoria-gasteiz");
      if (dia === "2027-02-15" && vit?.txt !== "Último día") fallos.push(`15/02: Vitoria dice «${vit?.txt}»`);
      if (dia === "2027-02-16" && vit) fallos.push("16/02: Vitoria sigue visible");
      if (!tarjetas.length && !(await p.locator("[data-vacio-total]").isVisible())) fallos.push(`${dia}: listado vacío sin mensaje`);
      resumen.push(`${dia.split("-").reverse().join("/")}: ${tarjetas.length}`);
      await ctx.close();
    }
    anota("Plazos al día con el reloj fijado: nada cerrado visible, ninguna prevista como abierta, 15/02 «Último día», 16/02 fuera", !fallos.length, fallos.slice(0, 6).join(" | ") || resumen.join(", "));
  }

  /* F. Cero ayudas publicadas: la página tiene sentido ── */
  {
    const h = fs.readFileSync(`${TMP}/cero/convocatorias/index.html`, "utf8"), cero = await servir(`${TMP}/cero`, 0);
    const p = await nav.newPage(); await p.goto(cero.base + "/convocatorias/");
    const vacio = await p.locator("[data-vacio-total]").isVisible();
    const lista = await p.locator("[data-tablero]").count();
    const t = texto(h);
    const ok = vacio && !lista && t.includes("Estamos revisando una a una") && t.includes("Cómo leer un plazo") && /Pide tu estudio/.test(t);
    await p.close(); cero.srv.close();
    anota("Cero ayudas publicadas: /convocatorias/ completa y con sentido", ok, ok ? "mensaje de revisión, «Cómo leer un plazo», y «Pide tu estudio»" : `vacío ${vacio}, lista ${lista}`);
  }

  /* G. Filtros: solos, combinados, teclado, dirección y «atrás» ── */
  {
    const fallos = []; const hoy = "2026-12-28";
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(`${hoy}T11:00:00+01:00`));
    await p.goto(base + "/convocatorias/");
    const contar = async () => p.locator("[data-tablero] > li:not([hidden])").count();
    const esperado = (t, n) => ayudasVisibles(datosPrueba, { hoy, territorio: t || null, necesidad: n || null }).length;
    const aviso = async () => (await p.locator("[data-resultado]").textContent()).trim();
    // Teclado: Tab hasta el grupo de territorio y flechas.
    await p.locator('input[name=territorio][value=""]').focus();
    await p.keyboard.press("ArrowRight");
    if (new URL(p.url()).searchParams.get("territorio") !== "alava") fallos.push("flecha → no elige Álava ni lo guarda en la dirección");
    if (await contar() !== esperado("alava", "")) fallos.push("Álava: número de tarjetas");
    await p.keyboard.press("Tab");
    await p.keyboard.press("ArrowDown"); // primera necesidad: contratar
    await p.waitForTimeout(100);
    const q = new URL(p.url()).searchParams;
    if (q.get("territorio") !== "alava" || q.get("necesidad") !== "contratar") fallos.push(`combinado: dirección ${p.url()}`);
    if (await contar() !== esperado("alava", "contratar")) fallos.push("Álava + contratar: número de tarjetas");
    if (!(await aviso()).startsWith(`${esperado("alava", "contratar")} `)) fallos.push(`aviso «${await aviso()}»`);
    // Solo necesidad, cada una; y combinaciones con cada territorio.
    // El territorio elegido con el teclado queda recordado: se borra para probar cada combinación desde la dirección.
    await p.evaluate(() => localStorage.clear());
    let combinaciones = 0;
    for (const t of ["", ...Object.keys(TERRITORIOS)]) for (const n of ["", ...Object.keys(NECESIDADES)]) {
      await p.goto(`${base}/convocatorias/?${new URLSearchParams({ ...(t && { territorio: t }), ...(n && { necesidad: n }) })}`);
      const c = await contar(), e = esperado(t, n); combinaciones++;
      if (c !== e) fallos.push(`${t || "todos"}/${n || "todo"}: ${c} y deberían ser ${e}`);
      if (e === 0 && !(await p.locator("[data-sin-resultados]").isVisible())) fallos.push(`${t}/${n}: sin mensaje de vacío`);
    }
    // Atrás y adelante.
    await p.goto(base + "/convocatorias/");
    await p.locator('label.chip:has-text("Bizkaia")').click();
    await p.locator("#f-necesidad").selectOption("energia");
    await p.goBack(); await p.waitForTimeout(100);
    if (new URL(p.url()).searchParams.get("necesidad") || await p.locator("#f-necesidad").inputValue() !== "") fallos.push("atrás no deshace la necesidad");
    if (!(await p.locator('input[name=territorio][value="bizkaia"]').isChecked())) fallos.push("atrás pierde el territorio");
    if (await contar() !== esperado("bizkaia", "")) fallos.push("atrás: número de tarjetas");
    await p.goBack(); await p.waitForTimeout(100);
    if (await contar() !== esperado("", "")) fallos.push("atrás hasta el principio: número de tarjetas");
    // Quitar el filtro desde el mensaje de vacío.
    const vacia = (() => { for (const t of Object.keys(TERRITORIOS)) for (const n of Object.keys(NECESIDADES)) if (!esperado(t, n)) return [t, n]; })();
    if (vacia) {
      await p.goto(`${base}/convocatorias/?territorio=${vacia[0]}&necesidad=${vacia[1]}`);
      await p.locator("[data-quitar-filtros]").click();
      if (await contar() !== esperado("", "") || new URL(p.url()).search) fallos.push("«Quitar el filtro» no vuelve a todas");
    }
    // La canónica no cambia con los filtros.
    if (!leer("/convocatorias/").includes('<link rel="canonical" href="https://estorkia.com/convocatorias/">')) fallos.push("canónica");
    await ctx.close();
    anota("Filtros de convocatorias: solos, combinados, teclado, dirección compartible y «atrás»", !fallos.length, fallos.slice(0, 6).join(" | ") || `${combinaciones} combinaciones, teclado y «atrás» correctos`);
  }

  /* H. Tarjeta de convocatoria completa y enlaces de tipo ── */
  {
    const fallos = []; const h = leer("/convocatorias/");
    const li = h.match(/<li class="convocatoria[\s\S]*?<\/li>/)[0];
    for (const [que, re] of [["organismo en ceja", /class="ceja"/], ["estado con icono", /<p class="estado[^"]*" data-estado><svg/], ["para qué sirve", /Para qué sirve/], ["quién puede pedirla", /Quién puede pedirla/], ["revisado", /Revisado el/], ["fuente en otra pestaña", /target="_blank" rel="noopener">Ver la fuente oficial[\s\S]*se abre en otra pestaña/]])
      if (!re.test(li)) fallos.push(que);
    if (!h.includes("Comprueba siempre las bases oficiales")) fallos.push("aviso de bases");
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const lista = ld.find((j) => j["@type"] === "ItemList");
    if (!lista || lista.numberOfItems !== ayudasVisibles(datosPrueba, { hoy: "2026-12-28" }).length) fallos.push("ItemList");
    if (/"Event"|GovernmentService/.test(JSON.stringify(ld))) fallos.push("usa Event o GovernmentService");
    for (const [tipo, nec] of [["inversion", "invertir"], ["contratacion", "contratar"], ["digitalizacion", "digitalizar"], ["energia", "energia"], ["innovacion", "innovar"]])
      if (!leer(`/tipos-de-ayuda/${tipo}/`).includes(`href="/convocatorias/?necesidad=${nec}"`)) fallos.push(`${tipo} sin enlace al tablero filtrado`);
    if (!/<title>Convocatorias de subvenciones 2027 en Euskadi \| Estorkia<\/title>/.test(h) || !/<h1>Convocatorias de <em>ayudas y subvenciones<\/em> 2027<\/h1>/.test(h)) fallos.push("título o H1");
    const plazo = texto(h.split('id="titulo-plazo"')[1].split("</section>")[0]).split(" ").length;
    if (plazo < 120 || plazo > 200) fallos.push(`texto «Cómo leer un plazo» de ${plazo} palabras`);
    anota("Tarjetas de convocatoria, SEO del tablero y enlaces desde cada tipo de ayuda", !fallos.length, fallos.join(" | ") || `tarjeta completa, ItemList, texto de ${plazo} palabras, 5 tipos enlazados`);
  }

  /* I. Noticias: listado a 360, 390, 768 y 1440 ───────── */
  {
    const fallos = []; let capturas = 0;
    for (const ancho of [360, 390, 768, 1440]) for (const r of ["/noticias/", "/noticias/pagina/2/"]) {
      const p = await nav.newPage({ viewport: { width: ancho, height: 900 } });
      await p.goto(base + r, { waitUntil: "networkidle" });
      const cajas = await p.$$eval(".noticia-fila", (fs) => fs.map((f) => {
        const r = (s) => f.querySelector(s).getBoundingClientRect();
        return { img: r(".noticia-imagen img"), txt: r(".noticia-texto"), fila: f.getBoundingClientRect(), tit: r(".noticia-titular") };
      }));
      for (const c of cajas) {
        if (c.img.right > c.txt.left + 0.5) fallos.push(`${r} ${ancho}: la imagen no queda a la izquierda`);
        if (c.tit.right > c.fila.right + 0.5 || c.txt.bottom > c.fila.bottom + 0.5 || c.img.bottom > c.fila.bottom + 0.5) fallos.push(`${r} ${ancho}: algo se sale de la tarjeta`);
        if (ancho <= 760 && Math.round(c.img.width) !== 104) fallos.push(`${r} ${ancho}: imagen de ${Math.round(c.img.width)} px`);
      }
      for (let i = 1; i < cajas.length; i++) if (cajas[i].fila.top < cajas[i - 1].fila.bottom) fallos.push(`${r} ${ancho}: tarjetas solapadas`);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${r} ${ancho}: desplazamiento horizontal`);
      await p.screenshot({ path: path.join(OUT, "capturas", `fase2-noticias${r.replace(/\//g, "_")}${ancho}.png`), fullPage: true }); capturas++;
      await p.close();
    }
    const n1 = (leer("/noticias/").match(/class="noticia-fila"/g) || []).length, n2 = (leer("/noticias/pagina/2/").match(/class="noticia-fila"/g) || []).length;
    if (n1 !== 10 || n2 !== Math.min(10, totalNoticias - 10)) fallos.push(`paginación ${n1} + ${n2}`);
    if (!/rel="next"/.test(leer("/noticias/")) || !/rel="prev"/.test(leer("/noticias/pagina/2/"))) fallos.push("enlaces de paginación");
    if (!leer("/noticias/").includes("<picture>")) fallos.push("la noticia con foto no usa picture");
    if (!/<img src="[^"]*ambito-[a-z]+\.svg" width="400" height="300" alt=""/.test(leer("/noticias/"))) fallos.push("ilustración sin alt vacío o sin medidas");
    anota("Noticias: listado horizontal a 360, 390, 768 y 1440, con y sin foto, titulares largos y cortos, paginación", !fallos.length, fallos.slice(0, 6).join(" | ") || `${capturas} capturas, 10 + 2 por página, imagen siempre a la izquierda`);
  }

  /* J. Filtro por ámbito, detalle, «Más noticias» y RSS ── */
  {
    const fallos = [];
    const p = await nav.newPage({ viewport: { width: 1280, height: 900 } });
    await p.goto(base + "/noticias/");
    await p.locator('[data-filtro-ambito] button:has-text("Europa")').click();
    const visibles = await p.$$eval(".noticia-fila:not([hidden])", (fs) => fs.map((f) => f.dataset.ambito));
    if (!visibles.length || visibles.some((a) => a !== "europa")) fallos.push("filtro por ámbito");
    if (!(await p.locator("[data-resultado-noticias]").textContent()).includes("de Europa")) fallos.push("el filtro no se anuncia");
    // Todo el rectángulo es pulsable con un solo enlace.
    const enlaces = await p.locator(".noticia-fila").first().locator("a").count();
    if (enlaces !== 1) fallos.push(`${enlaces} enlaces por tarjeta`);
    await p.locator(".noticia-fila:not([hidden])").first().scrollIntoViewIfNeeded();
    const fila = await p.locator(".noticia-fila:not([hidden])").first().boundingBox();
    const bajoDedo = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href") || "nada", [fila.x + 20, fila.y + fila.height - 10]);
    await Promise.all([p.waitForURL(/\/noticias\/(?!pagina)[^/]+\/$/, { timeout: 5000 }).catch(() => {}), p.mouse.click(fila.x + 20, fila.y + fila.height - 10)]);
    if (!/\/noticias\/(?!pagina)[^/]+\/$/.test(new URL(p.url()).pathname)) fallos.push(`pulsar la esquina de la tarjeta no abre la noticia (bajo el puntero: ${bajoDedo})`);
    // Detalle.
    const conFoto = "/noticias/un-titular-muy-largo-de-casi-noventa-caracteres-para-ver-que-no-se-solapa-con-nada-11/";
    await p.goto(base + conFoto);
    const h = leer(conFoto);
    for (const [que, ok] of [
      ["migas", (await p.locator(".migas li").count()) === 3], ["un H1", (await p.locator("h1").count()) === 1],
      ["fecha y actualizada", /Publicada el <time datetime="2026-12-12">[\s\S]*Actualizada el <time datetime="2026-12-20">/.test(h)],
      ["foto con alt y crédito", /alt="Cigüeña sobre el puente al atardecer"/.test(h) && h.includes("Foto: Estorkia")],
      ["fuente oficial en otra pestaña", /href="https:\/\/example.org\/fuente" target="_blank" rel="noopener"/.test(h)],
      ["cierre", h.includes("¿Te puede <em>encajar</em>? Pide tu estudio personalizado") && !h.includes("Te llamamos")],
      ["tres en «Más noticias»", (await p.locator('section:has(#titulo-mas) .noticia-fila').count()) === 3],
      ["título ≤ 60", ((h.match(/<title>([^<]*)<\/title>/) || [])[1] || "").length <= 60],
      ["og 1200×630 propia", h.includes('og:image" content="https://estorkia.com/assets/img/noticias/prueba-foto-og.jpg"')],
    ]) if (!ok) fallos.push(que);
    // NewsArticle con fechas iguales a las visibles.
    for (const r of fs.readdirSync(path.join(PRUEBA, "noticias")).filter((d) => !/^(pagina|feed\.xml|index\.html)$/.test(d))) {
      const hh = leer(`/noticias/${r}/`);
      const art = [...hh.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "NewsArticle");
      if (!art) { fallos.push(`${r}: sin NewsArticle`); continue; }
      for (const c of ["headline", "datePublished", "dateModified", "image", "author", "publisher"]) if (!art[c]) fallos.push(`${r}: NewsArticle sin ${c}`);
      const vista = (hh.match(/Publicada el <time datetime="([^"]+)"/) || [])[1];
      const act = (hh.match(/Actualizada el <time datetime="([^"]+)"/) || [])[1] || vista;
      if (art.datePublished.slice(0, 10) !== vista || art.dateModified.slice(0, 10) !== act) fallos.push(`${r}: fechas del NewsArticle distintas de las visibles`);
      if (texto(hh.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]) !== art.headline) fallos.push(`${r}: headline distinto del H1`);
    }
    // RSS válido.
    const rss = leer("/noticias/feed.xml");
    const r = await p.evaluate((x) => {
      const d = new DOMParser().parseFromString(x, "application/xml");
      if (d.querySelector("parsererror")) return { error: d.querySelector("parsererror").textContent };
      const items = [...d.querySelectorAll("item")];
      return { items: items.length, completos: items.every((i) => ["title", "link", "guid", "pubDate", "description"].every((t) => i.querySelector(t)?.textContent)), fechas: items.every((i) => !isNaN(Date.parse(i.querySelector("pubDate").textContent))) };
    }, rss);
    if (r.error || r.items !== totalNoticias || !r.completos || !r.fechas) fallos.push(`RSS: ${JSON.stringify(r).slice(0, 120)}`);
    if (!leer("/").includes('type="application/rss+xml"')) fallos.push("RSS sin enlazar en el head");
    // Desde el 28/12/2026 las noticias no salen en la portada, pero se llega a ellas desde el menú.
    const portada = leer("/");
    if (portada.includes('class="noticia-fila"') || !/<nav[\s\S]*?href="\/noticias\/"[\s\S]*?<\/nav>/.test(portada)) fallos.push("portada: noticias fuera y enlazadas en el menú");
    if (sinPortada.status !== 0) fallos.push("no construye en febrero");
    if (!fs.existsSync(`${TMP}/tarde/noticias/index.html`)) fallos.push("/noticias/ debe verse siempre");
    await p.close();
    anota("Noticias: filtro por ámbito, tarjeta pulsable, detalle, «Más noticias», NewsArticle y RSS", !fallos.length, fallos.slice(0, 6).join(" | ") || `RSS con ${r.items} entradas válidas; NewsArticle con fechas iguales a las visibles`);
  }

  /* K. Noticia sin publicar: en ningún sitio ─────────── */
  {
    const sitios = { listado: leer("/noticias/") + leer("/noticias/pagina/2/"), portada: leer("/"), sitemap: leer("/sitemap.xml"), rss: leer("/noticias/feed.xml") };
    const donde = Object.entries(sitios).filter(([, h]) => h.includes("Noticia oculta de prueba") || h.includes("noticia-oculta-de-prueba")).map(([k]) => k);
    if (fs.existsSync(path.join(PRUEBA, "noticias/noticia-oculta-de-prueba"))) donde.push("página propia");
    anota("Noticia con publicar: false no aparece en ningún sitio", !donde.length, donde.join(", ") || "ni listado, ni portada, ni sitemap, ni RSS, ni página");
    const sm = leer("/sitemap.xml");
    const lastmod = (sm.match(/un-titular-muy-largo[^<]*-11\/<\/loc><lastmod>([^<]+)/) || [])[1];
    anota("Sitemap: cada noticia con su lastmod", lastmod === "2026-12-20", `lastmod de la noticia actualizada: ${lastmod}`);
  }

  /* L. Accesibilidad, consola y HTML de las páginas nuevas ya llenas ── */
  {
    const fallos = [];
    const paginas = ["/convocatorias/", "/convocatorias/?territorio=gipuzkoa", "/noticias/", "/noticias/pagina/2/", "/noticias/un-titular-muy-largo-de-casi-noventa-caracteres-para-ver-que-no-se-solapa-con-nada-11/", "/"];
    for (const ancho of [390, 1440]) for (const r of paginas) {
      const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 } });
      const p = await ctx.newPage();
      const errores = []; p.on("console", (m) => m.type() === "error" && errores.push(m.text())); p.on("pageerror", (e) => errores.push(e.message));
      p.on("requestfailed", (q) => errores.push("no carga " + q.url()));
      await p.goto(base + r, { waitUntil: "networkidle" });
      const ax = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      for (const v of ax.violations.filter((v) => ["serious", "critical"].includes(v.impact))) fallos.push(`${r} ${ancho}: ${v.id} (${v.nodes.length})`);
      for (const e of errores) fallos.push(`${r} ${ancho}: ${e.slice(0, 100)}`);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${r} ${ancho}: desplazamiento horizontal`);
      await p.screenshot({ path: path.join(OUT, "capturas", `fase2${r.replace(/[/?=]/g, "_")}${ancho}.png`), fullPage: true });
      await ctx.close();
    }
    const hv = sh(`npx html-validate --formatter text "${PRUEBA}/convocatorias/*.html" "${PRUEBA}/noticias/**/*.html" "${PRUEBA}/index.html" "${TMP}/previa/convocatorias/*.html"`);
    if (hv.status !== 0) fallos.push("html-validate: " + hv.stdout.split("\n").slice(0, 4).join(" | "));
    const lk = await sha(`npx linkinator ${base}/noticias/ ${base}/convocatorias/ --recurse --skip "facebook\\.com|linkedin\\.com|//x\\.com|instagram\\.com|formspree\\.io|^https?://(?!127\\.0\\.0\\.1)" --format json`);
    try { const j = JSON.parse(lk.stdout); const rotos = j.links.filter((l) => l.state === "BROKEN"); for (const l of rotos) fallos.push(`roto ${l.url}`); } catch (_) { fallos.push("linkinator sin JSON"); }
    anota("Páginas llenas de la fase 2: axe, consola, red, HTML y enlaces internos", !fallos.length, fallos.slice(0, 6).join(" | ") || "12 vistas sin fallos graves, HTML válido, 0 enlaces internos rotos");
  }

  srv.close();
}
