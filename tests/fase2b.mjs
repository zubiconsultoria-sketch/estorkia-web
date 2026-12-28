// Pruebas propias de la fase 2B: calendario de subvenciones (hojas de calendario de pared) y cartel de la portada.
// Se construye una web aparte con los borradores visibles (como la vista previa), sin tocar _site.
import fs from "node:fs";
import path from "node:path";
import { ayudasDelMes, fechasDelMes, franjaDelMes, mesInicial, estado, MESES, MAX_FRANJA } from "../src/assets/js/calendario-logica.js";
import { leerAyudas } from "../lib/leer-ayudas.js";
import { TERRITORIOS, NECESIDADES, ayudasVisibles } from "../src/assets/js/tablero-logica.js";
import { textoRecuento } from "../src/assets/js/calendario-textos.js";
import { AxeBuilder } from "@axe-core/playwright";

const WEB = "/tmp/estorkia-2b";
const CON_PLAZO = ["ultimo-mes", "abierta", "proxima"];
const fijar = async (p, dia) => p.clock.setFixedTime(new Date(`${dia}T11:00:00+01:00`));
const Mes = (m) => MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1);

export async function fase2b({ anota, nav, sh, OUT, servir, texto, base: baseReal }) {
  const r = sh(`npx @11ty/eleventy --output=${WEB}`, { MOSTRAR_BORRADORES: "1" });
  if (r.status !== 0) { anota("Calendario: web de prueba", false, (r.stdout + r.stderr).slice(-300)); return; }
  const datosReales = leerAyudas("src/_data/ayudas-2027.json");
  // Con los borradores visibles, el navegador trabaja con todas las destacadas (y solo con ellas).
  const todas = { ...datosReales, ayudas: datosReales.ayudas.map((a) => ({ ...a, publicar: true })) };
  const datos = { ...todas, ayudas: todas.ayudas.filter((a) => a.destacada) };
  const { srv, base } = await servir(WEB, 0);
  const leer = (ruta) => fs.readFileSync(path.join(WEB, ruta), "utf8");
  // Ayudas que enseña el listado (y el test): destacadas, vigentes y en orden.
  const ayudasVisiblesDestacadas = (hoy) => ayudasVisibles(datos, { hoy }).filter((a) => a.destacada);
  const nuevo = async (ancho = 1280, opciones = {}) => { const c = await nav.newContext({ viewport: { width: ancho, height: 900 }, ...opciones }); const p = await c.newPage(); return { c, p }; };
  const filtros = (t, n) => ({ territorio: t ? TERRITORIOS[t] : null, necesidad: n || null });
  // Lo que debería decir cada hoja según la lógica.
  const esperado = (mes, hoy, t = "", n = "") => {
    const l = ayudasDelMes(datos, mes, { hoy, ...filtros(t, n) }), cp = l.filter((a) => CON_PLAZO.includes(a.estado.clave)).length;
    return { recuento: textoRecuento(cp, l.length - cp), fechas: Object.keys(fechasDelMes(datos, mes, { hoy, ...filtros(t, n) })).sort().join(), chips: franjaDelMes(l).length, total: l.length };
  };
  // Lo que dice cada hoja en la página.
  const hojas = (p) => p.$$eval("[data-panel]", (ps) => ps.map((x) => ({
    id: x.id,
    recuento: x.querySelector("[data-recuento]").textContent.trim(),
    fechas: [...x.querySelectorAll("td.tiene-abre, td.tiene-cierra")].map((t) => t.dataset.fecha).sort().join(),
    eventos: x.querySelectorAll(".dia-eventos li").length,
    agenda: x.querySelectorAll("[data-agenda] li").length,
    chips: x.querySelector("[data-esperan]").hidden ? 0 : [...x.querySelectorAll("[data-esperan] li")].filter((l) => !l.hidden).length,
  })));
  const elegido = (p) => p.evaluate(() => [...document.querySelectorAll("[data-panel]")].filter((x) => !x.hidden && getComputedStyle(x).display !== "none").map((x) => x.id).join());

  /* 1 y 2. Cada hoja = la lógica, para todas las combinaciones de filtros */
  {
    const fallos = []; let combinaciones = 0; const hoy = "2027-01-02";
    const { c, p } = await nuevo(); await fijar(p, hoy);
    for (const t of ["", ...Object.keys(TERRITORIOS)]) for (const n of ["", ...Object.keys(NECESIDADES)]) {
      await p.goto(`${base}/convocatorias/?${new URLSearchParams({ ...(t && { territorio: t }), ...(n && { necesidad: n }) })}`);
      await p.evaluate(() => localStorage.clear());
      const vistas = await hojas(p); combinaciones++;
      vistas.forEach((v, i) => {
        const e = esperado(i + 1, hoy, t, n), donde = `${t || "todos"}/${n || "todo"}/${MESES[i]}`;
        if (v.recuento !== e.recuento) fallos.push(`${donde}: «${v.recuento}» y debería «${e.recuento}»`);
        if (v.fechas !== e.fechas) fallos.push(`${donde}: días ${v.fechas || "ninguno"} y deberían ${e.fechas || "ninguno"}`);
        if (v.chips !== e.chips) fallos.push(`${donde}: ${v.chips} en «Se esperan» y deberían ${e.chips}`);
        if (v.chips > MAX_FRANJA) fallos.push(`${donde}: ${v.chips} en «Se esperan», más de ${MAX_FRANJA}`);
        if (v.eventos !== v.agenda) fallos.push(`${donde}: ${v.eventos} en los días y ${v.agenda} en la lista de fechas`);
      });
    }
    const valores = {};
    for (const t of Object.keys(TERRITORIOS)) {
      // El encargo cuenta todas las ayudas: se comprueba en la lógica. La web enseña solo las destacadas.
      valores[t] = [1, 12].map((m) => ayudasDelMes(todas, m, { hoy, ...filtros(t, "") }).length);
    }
    await c.close();
    const okEncargo = valores.alava.join() === "13,6" && valores.bizkaia.join() === "8,6" && valores.gipuzkoa.join() === "8,6";
    anota("Calendario: recuento, días señalados y «Se esperan» de las 12 hojas = la lógica, en todas las combinaciones de filtros", !fallos.length, fallos.slice(0, 5).join(" | ") || `${combinaciones} combinaciones × 12 meses`);
    anota("Calendario: valores del encargo el 02/01/2027 en la lógica, con todas las ayudas (Álava 13 y 6, Bizkaia 8 y 6, Gipuzkoa 8 y 6)", okEncargo,
      `Álava ${valores.alava.join(" y ")}, Bizkaia ${valores.bizkaia.join(" y ")}, Gipuzkoa ${valores.gipuzkoa.join(" y ")}`);
  }

  /* 3. Reloj fijado: mes inicial, «hoy» marcado y estados */
  {
    const fallos = [], resumen = [];
    for (const dia of ["2026-12-28", "2027-01-02", "2027-02-15", "2027-02-16", "2027-07-01", "2028-01-01"]) {
      const { c, p } = await nuevo(); await fijar(p, dia);
      await p.goto(base + "/convocatorias/");
      const m = mesInicial(dia, datos.anio), e = await elegido(p);
      if (e !== MESES[m - 1]) fallos.push(`${dia}: abre ${e} y debería ${MESES[m - 1]}`);
      const hoyes = await p.$$eval("td.hoy", (ts) => ts.map((t) => ({ f: t.dataset.fecha, actual: t.getAttribute("aria-current"), etiqueta: t.querySelector(".dia-hoy")?.textContent })));
      const dentro = dia.startsWith(String(datos.anio));
      if (dentro && (hoyes.length !== 1 || hoyes[0].f !== dia || hoyes[0].actual !== "date" || hoyes[0].etiqueta !== "Hoy")) fallos.push(`${dia}: hoy marcado ${JSON.stringify(hoyes)}`);
      if (!dentro && hoyes.length) fallos.push(`${dia}: marca un día fuera del año`);
      const tarjetas = await p.$$eval(`#${MESES[m - 1]} [data-id]:not([hidden]) [data-estado]`, (ls) => ls.map((l) => ({ id: l.closest("[data-id]").dataset.id, txt: l.querySelector("span").textContent })));
      for (const t of tarjetas) {
        const es = estado(datos.ayudas.find((x) => x.id === t.id), dia, datos.anio);
        if (!es) fallos.push(`${dia}: «${t.id}» cerrada y visible`); else if (es.texto !== t.txt) fallos.push(`${dia}: «${t.id}» dice «${t.txt}»`);
      }
      if (dia === "2027-02-15" && !(await p.locator('td.hoy.tiene-cierra[data-fecha="2027-02-15"] .ev-cierra').count())) fallos.push("el 15/02 no se ve a la vez como hoy y último día");
      if (dia === "2027-02-16" && await p.locator('td[data-fecha="2027-02-15"].tiene-cierra').count()) fallos.push("el 16/02 sigue marcando el último día de una ayuda cerrada");
      resumen.push(`${dia.split("-").reverse().join("/")} → ${MESES[m - 1]}${dentro ? ", hoy marcado" : ""}`);
      await c.close();
    }
    anota("Calendario con el reloj fijado: mes inicial, «hoy» marcado, último día y plazos", !fallos.length, fallos.slice(0, 5).join(" | ") || resumen.join(" · "));
  }

  /* 4, 5, 6 y 13. Botones con el nombre del mes, dirección, «atrás», dirección inventada, clics rápidos y anclas */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    const errores = []; p.on("pageerror", (e) => errores.push(e.message)); p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
    await p.goto(base + "/convocatorias/#marzo");
    if (await elegido(p) !== "marzo") fallos.push(`entrar por #marzo: ${await elegido(p)}`);
    const nombres = [await p.locator("#marzo .hoja-ant").textContent(), await p.locator("#marzo .hoja-sig").textContent()].map((x) => x.trim());
    if (nombres.join() !== "Febrero,Abril") fallos.push(`botones de marzo: ${nombres.join(" / ")}`);
    await p.locator("#marzo .hoja-sig").click(); await p.waitForTimeout(50);
    if (await elegido(p) !== "abril" || !p.url().endsWith("#abril")) fallos.push("«Abril» no pasa a abril");
    if (!(await p.evaluate(() => document.activeElement?.id === "titulo-abril"))) fallos.push("el foco no va al título de la hoja");
    await p.goBack(); await p.waitForTimeout(150);
    if (await elegido(p) !== "marzo") fallos.push("«atrás» no vuelve a marzo");
    await p.goForward(); await p.waitForTimeout(150);
    if (await elegido(p) !== "abril") fallos.push("«adelante» no vuelve a abril");
    await p.locator("#abril .hoja-ant").click(); await p.waitForTimeout(50);
    if (await elegido(p) !== "marzo") fallos.push("«Marzo» desde abril");
    // Sin dar la vuelta al año.
    if (await p.locator("#enero .hoja-ant").count() || await p.locator("#diciembre .hoja-sig").count()) fallos.push("enero o diciembre dan la vuelta al año");
    // Dirección inventada, en una carga nueva.
    // Enlace directo a una ayuda de una hoja (no la del mes de hoy): abre su mes y la enseña con su información.
    await p.goto("about:blank"); await p.goto(base + "/convocatorias/#c-junio-mec-modernizacion-de-establecimientos-comerciales"); await p.waitForTimeout(300);
    const directo = await p.evaluate(() => { const t = document.getElementById("c-junio-mec-modernizacion-de-establecimientos-comerciales"); const li = t?.closest("li"); return { vis: !!t?.offsetParent, abierta: !!li?.querySelector(".mas-info")?.open, arriba: Math.round(t?.getBoundingClientRect().top ?? -1) }; });
    if (await elegido(p) !== "junio" || !directo.vis || !directo.abierta || directo.arriba < 0 || directo.arriba > 400) fallos.push(`enlace directo a una ayuda de junio: ${await elegido(p)} ${JSON.stringify(directo)}`);
    await p.goto("about:blank"); await p.goto(base + "/convocatorias/#mesfalso"); await p.waitForTimeout(100);
    if (await elegido(p) !== "enero") fallos.push(`#mesfalso abre ${await elegido(p)}`);
    // Diez pasos muy rápidos, sin esperar a la animación.
    await p.goto(base + "/convocatorias/#enero");
    for (let i = 0; i < 10; i++) await p.evaluate(() => [...document.querySelectorAll("[data-panel]")].find((x) => !x.hidden).querySelector(".hoja-sig").click());
    await p.waitForTimeout(900);
    const fin = await p.evaluate(() => ({ copias: document.querySelectorAll(".hoja-copia").length, url: location.hash }));
    if (await elegido(p) !== "noviembre" || fin.copias || fin.url !== "#noviembre") fallos.push(`tras 10 pasos: ${await elegido(p)} ${JSON.stringify(fin)}`);
    if (errores.length) fallos.push("errores: " + errores.slice(0, 2).join(" | "));
    await c.close();
    // Anclas: sin repetidas, los meses no chocan con #calendario y todo enlace interno del calendario lleva a algo.
    const h = leer("convocatorias/index.html");
    const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
    const repetidos = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (repetidos.length) fallos.push(`anclas repetidas: ${[...new Set(repetidos)].slice(0, 4).join(", ")}`);
    if (!ids.includes("calendario") || MESES.some((m) => !ids.includes(m))) fallos.push("faltan #calendario o algún mes");
    const cal = h.split("data-calendario")[1].split('id="tablero"')[0];
    const rotos = [...new Set([...cal.matchAll(/href="#([^"]+)"/g)].map((x) => x[1]))].filter((x) => !ids.includes(x));
    if (rotos.length) fallos.push(`enlaces a anclas que no existen: ${rotos.slice(0, 3).join(", ")}`);
    anota("Calendario: botones con el nombre del mes, dirección, «atrás» y «adelante», #mesfalso, 10 pasos rápidos y anclas", !fallos.length, fallos.slice(0, 5).join(" | ") || `«Febrero» y «Abril» en marzo; ${ids.length} anclas únicas; acaba en noviembre sin restos`);
  }

  /* Pasar la hoja: hacia arriba al ir adelante, desde arriba al volver; nunca más de 400 ms */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/#marzo");
    await p.locator("#marzo .hoja-sig").click();
    const ida = await p.evaluate(() => {
      const copia = document.querySelector(".cal-paneles > .hoja-copia");
      const a = copia?.getAnimations()[0];
      return { copia: !!copia, oculta: copia?.getAttribute("aria-hidden"), ids: copia ? copia.querySelectorAll("[id]").length : -1, duracion: a?.effect.getTiming().duration, final: a?.effect.getKeyframes().at(-1).transform };
    });
    if (!ida.copia || ida.oculta !== "true" || ida.ids !== 0) fallos.push(`hoja que se va: ${JSON.stringify(ida)}`);
    if (!(ida.duracion <= 400) || !/rotateX\(8\d/.test(ida.final || "")) fallos.push(`animación de ida: ${ida.duracion} ms, ${ida.final}`);
    await p.waitForTimeout(600);
    if (await p.locator(".hoja-copia").count()) fallos.push("la hoja que se va no desaparece");
    await p.locator("#abril .hoja-ant").click();
    const vuelta = await p.evaluate(() => { const a = document.querySelector("#marzo [data-hoja]").getAnimations()[0]; return { duracion: a?.effect.getTiming().duration, inicio: a?.effect.getKeyframes()[0].transform }; });
    if (!(vuelta.duracion <= 400) || !/rotateX\(8\d/.test(vuelta.inicio || "")) fallos.push(`animación de vuelta: ${JSON.stringify(vuelta)}`);
    await c.close();
    anota("Calendario: al cambiar de mes la hoja se pasa hacia arriba (y vuelve desde arriba), en 400 ms y sin restos", !fallos.length, fallos.join(" | ") || `ida y vuelta de ${ida.duracion} ms; la copia que se va está oculta a lectores y sin ids`);
  }

  /* Filtros: los mismos que el listado, anuncio, territorio recordado, «Ver las … restantes» y la franja */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/"); await p.evaluate(() => localStorage.clear()); await p.reload();
    await p.locator('label.chip:has-text("Gipuzkoa")').click(); await p.waitForTimeout(100);
    const e = esperado(1, "2027-01-02", "gipuzkoa");
    const v = (await hojas(p))[0];
    if (v.recuento !== e.recuento) fallos.push(`enero «${v.recuento}» y debería «${e.recuento}»`);
    const aviso = await p.locator("[data-cal-anuncio]").textContent();
    if (!/Gipuzkoa/.test(aviso) || !/Enero/.test(aviso)) fallos.push(`anuncio «${aviso}»`);
    await p.goto(base + "/convocatorias/");
    if (!(await p.locator('input[name=territorio][value="gipuzkoa"]').isChecked()) || (await hojas(p))[0].recuento !== e.recuento) fallos.push("el territorio no se recuerda al volver");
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
    // Un nombre de la franja lleva a su explicación, aunque estuviera entre las ocultas, y la abre.
    await p.goto("about:blank"); await p.goto(base + "/convocatorias/#junio");
    const ultimo = p.locator("#junio [data-esperan] li:not([hidden]) a").last();
    const destino = (await ultimo.getAttribute("href")).slice(1);
    await ultimo.click(); await p.waitForTimeout(150);
    const llega = await p.evaluate((id) => { const t = document.getElementById(id), li = t.closest("li"); return { visible: !li.hidden, abierta: li.querySelector(".mas-info")?.open, url: location.hash }; }, destino);
    if (!llega.visible || !llega.abierta || await elegido(p) !== "junio") fallos.push(`pinchar en la franja: ${JSON.stringify(llega)}`);
    await c.close();
    anota("Calendario: filtros compartidos con el listado, anuncio, territorio recordado, «Ver las … restantes» y la franja «Se esperan»", !fallos.length, fallos.join(" | ") || `Gipuzkoa en enero: ${e.recuento}; recordado al volver; junio pasa de 6 a ${despues}; la franja abre la explicación`);
  }

  /* 7. Teclado y nombres accesibles */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-02-10");
    await p.goto(base + "/convocatorias/#febrero");
    const arbol = await p.locator("#febrero").ariaSnapshot();
    if (!/heading "Febrero 2027" \[level=3\]/.test(arbol)) fallos.push("título «Febrero 2027»");
    if (!/link "Mes anterior: enero"/.test(arbol) || !/link "Mes siguiente: marzo"/.test(arbol)) fallos.push("nombres de los botones de mes");
    if (!/table "Días de febrero de 2027/.test(arbol) || !/columnheader "Lunes"/.test(arbol)) fallos.push("tabla de días con título y cabeceras");
    if (!/link "Último día Fomento de la contratación laboral en Vitoria-Gasteiz"/.test(arbol)) fallos.push("el último día del 15 no se lee");
    if (await p.locator('td[aria-current="date"][data-fecha="2027-02-10"]').count() !== 1) fallos.push("hoy sin aria-current");
    // Tab: de «Enero» a «Marzo» (el título no es parada de Tab) e Intro pasa la hoja con el foco en el título.
    await p.locator("#febrero .hoja-ant").focus(); await p.keyboard.press("Tab");
    if (!(await p.evaluate(() => document.activeElement?.matches("#febrero .hoja-sig")))) fallos.push("Tab no va de «Enero» a «Marzo»");
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    if (await elegido(p) !== "marzo" || !(await p.evaluate(() => document.activeElement?.id === "titulo-marzo"))) fallos.push("Intro no pasa a marzo con el foco en su título");
    const foco = await p.evaluate(() => { const el = document.querySelector("#marzo .hoja-sig"); el.focus(); const s = getComputedStyle(el); return [s.outlineStyle, parseFloat(s.outlineWidth), el.getBoundingClientRect().height]; });
    if (foco[0] === "none" || foco[1] < 3 || foco[2] < 44) fallos.push(`foco de ${foco[1]} px y botón de ${foco[2]} px`);
    await c.close();
    anota("Calendario con teclado y lector de pantalla: «Febrero 2027», «Mes siguiente: marzo», tabla de días y hoy", !fallos.length, fallos.join(" | ") || "Tab e Intro pasan la hoja; foco de 3 px; botones de 44 px");
  }

  /* 8. Sin JavaScript y desde la portada */
  {
    const fallos = [];
    const { c, p } = await nuevo(1280, { javaScriptEnabled: false });
    await p.goto(base + "/convocatorias/");
    const visibles = await p.$$eval("[data-panel]", (ps) => ps.filter((x) => getComputedStyle(x).display !== "none").length);
    if (visibles !== 12) fallos.push(`sin JavaScript se ven ${visibles} meses`);
    const h3 = await p.$$eval("[data-panel] h3", (hs) => hs.map((h) => h.textContent.trim()));
    if (h3.length !== 12 || h3[0] !== "Enero 2027" || h3[11] !== "Diciembre 2027") fallos.push(`títulos de los meses: ${h3[0]}`);
    if (await p.locator("#enero .hoja-sig").getAttribute("href") !== "#febrero") fallos.push("«Febrero» no enlaza a #febrero");
    const ocultas = await p.$$eval(".lista-panel>li", (ls) => ls.filter((l) => !l.offsetHeight).length);
    if (ocultas) fallos.push(`${ocultas} ayudas ocultas sin JavaScript`);
    await p.goto(base + "/");
    if (await p.locator(".cartel-calendario").getAttribute("href") !== "/convocatorias/#calendario") fallos.push("el cartel de la portada no enlaza al calendario");
    await c.close();
    const { c: c2, p: p2 } = await nuevo(1280); await fijar(p2, "2027-03-10");
    await p2.goto(base + "/");
    await p2.locator(".cartel-calendario").click(); await p2.waitForLoadState("networkidle"); await p2.waitForTimeout(300);
    const enVista = await p2.evaluate(() => { const r = document.getElementById("calendario").getBoundingClientRect(); return r.top >= -10 && r.top <= 200; });
    if (!p2.url().endsWith("/convocatorias/#calendario") || await elegido(p2) !== "marzo" || !enVista) fallos.push(`desde la portada: ${p2.url()} ${await elegido(p2)} en vista ${enVista}`);
    await c2.close();
    anota("Calendario sin JavaScript (12 hojas legibles) y desde el cartel de la portada (abre en el mes de hoy)", !fallos.length, fallos.join(" | ") || "12 hojas con su H3; cartel → /convocatorias/#calendario con marzo abierto el 10/03");
  }

  /* 9. Cero ayudas publicadas (la web real de ahora) */
  {
    const fallos = [];
    const archivo = WEB + "-cero.json"; fs.writeFileSync(archivo, JSON.stringify({ ...datosReales, ayudas: datosReales.ayudas.map((a) => ({ ...a, publicar: false })) }));
    sh(`npx @11ty/eleventy --output=${WEB}-cero`, { AYUDAS_ARCHIVO: archivo }); const cero = await servir(WEB + "-cero", 0);
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    const errores = []; p.on("pageerror", (e) => errores.push(e.message));
    await p.goto(cero.base + "/convocatorias/");
    const v = await hojas(p);
    if (v.length !== 12 || v.some((x) => x.recuento !== "Ninguna ayuda revisada todavía" || x.fechas || x.chips)) fallos.push(`hojas: ${JSON.stringify(v[0])}`);
    if (!(await p.locator("#enero [data-panel-revision]").isVisible())) fallos.push("sin mensaje «Estamos revisando»");
    if (await p.locator("#enero [data-panel-cierre]").isVisible()) fallos.push("cierre visible sin ayudas");
    if (await p.locator('#enero td[aria-current="date"]').count() !== 1) fallos.push("hoy sin marcar");
    const portada = await nuevo(); await portada.p.goto(cero.base + "/");
    if ((await portada.p.locator(".cartel-calendario h2").textContent()).trim() !== "Calendario de subvenciones 2027") fallos.push("cartel de la portada");
    await portada.c.close();
    if (errores.length) fallos.push(errores.join(" | "));
    await c.close(); cero.srv.close();
    anota("Calendario con cero ayudas publicadas: hojas completas con hoy, «Estamos revisando las ayudas de este mes» y cartel", !fallos.length, fallos.join(" | ") || "12 hojas sin ayudas, panel con mensaje y «Pide tu estudio»");
  }

  /* Movimiento reducido: la hoja cambia sin animación */
  {
    const fallos = [];
    const { c, p } = await nuevo(1280, { reducedMotion: "reduce" }); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/");
    await p.locator("#enero .hoja-sig").click();
    const r2 = await p.evaluate(() => ({ copias: document.querySelectorAll(".hoja-copia").length, anim: document.querySelector(".cal").getAnimations({ subtree: true }).length }));
    if (r2.copias || r2.anim) fallos.push(JSON.stringify(r2));
    if (await elegido(p) !== "febrero") fallos.push("no cambia de mes");
    await p.goto(base + "/"); await p.locator(".cartel-calendario").hover();
    const t = await p.evaluate(() => getComputedStyle(document.querySelector(".cartel-calendario")).transform);
    if (t !== "none") fallos.push("el cartel se mueve");
    await c.close();
    anota("Calendario con movimiento reducido: la hoja cambia sin animación y el cartel no se mueve", !fallos.length, fallos.join(" | ") || "sin animaciones");
  }

  /* Fotos reales: con los archivos en su sitio (800 y 1600, AVIF y WebP), la hoja y el cartel los usan */
  {
    const fallos = [], copia = `${WEB}-copia`, dir = `${copia}/src/assets/img/calendario`;
    // En una copia: marzo y portada con foto, abril sin ella, haya las fotos que haya en la web.
    fs.rmSync(copia, { recursive: true, force: true }); fs.mkdirSync(copia, { recursive: true });
    for (const x of ["src", "lib", "encargos", "eleventy.config.js", "package.json"]) fs.cpSync(x, `${copia}/${x}`, { recursive: true });
    fs.symlinkSync(fs.realpathSync("node_modules"), `${copia}/node_modules`);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) if (f.startsWith("abril-")) fs.rmSync(`${dir}/${f}`);
    try {
      for (const n of ["marzo", "portada"]) for (const w of [800, 1600]) for (const f of ["avif", "webp"]) { const a = `${dir}/${n}-${w}.${f}`; if (!fs.existsSync(a)) { fs.writeFileSync(a, ""); } }
      const r2 = sh(`cd ${copia} && npx @11ty/eleventy --output=${WEB}-fotos`, { MOSTRAR_BORRADORES: "1" });
      if (r2.status !== 0) fallos.push("no construye con fotos");
      else {
        const h = fs.readFileSync(`${WEB}-fotos/convocatorias/index.html`, "utf8"), port = fs.readFileSync(`${WEB}-fotos/index.html`, "utf8");
        const marzo = h.split('id="marzo"')[1].split('id="abril"')[0];
        if (!/calendario\/marzo-1600\.webp/.test(marzo) || /hoja-numero/.test(marzo)) fallos.push("marzo no usa su foto");
        if (!/hoja-numero/.test(h.split('id="abril"')[1].split('id="mayo"')[0])) fallos.push("abril, sin foto, debería verse como bloque de color");
        if (!/calendario\/portada-1600\.webp/.test(port)) fallos.push("el cartel no usa la foto de portada");
      }
    } finally { fs.rmSync(copia, { recursive: true, force: true }); fs.rmSync(`${WEB}-fotos`, { recursive: true, force: true }); }
    // Contraste del cartel con la foto más clara posible (blanca): el texto debe leerse igual.
    const lum = ([r, g, b]) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    for (const ancho of [360, 390, 768, 1440]) {
      const { c, p } = await nuevo(ancho);
      await p.goto(base + "/"); await p.locator(".cartel-calendario").scrollIntoViewIfNeeded();
      await p.evaluate(async () => { const f = document.querySelector(".cartel-fondo"); f.querySelectorAll("source").forEach((x) => x.remove()); const i = f.querySelector("img"); i.removeAttribute("srcset"); i.loading = "eager"; i.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="#fff"/></svg>'); await i.decode(); });
      const cajas = await p.evaluate(() => [".ceja", "h2", ".cartel-texto"].map((s) => { const r = document.querySelector(".cartel-contenido " + s).getBoundingClientRect(); return [s, r.x, r.y, r.width, r.height]; }));
      await p.evaluate(() => { document.querySelector(".cartel-contenido").style.visibility = "hidden"; });
      for (const [s, x, y, w, hh] of cajas) {
        let peor = 99;
        for (const [fx, fy] of [[0.05, 0.1], [0.5, 0.1], [0.95, 0.1], [0.5, 0.5], [0.05, 0.9], [0.95, 0.9]]) {
          const buf = await p.screenshot({ clip: { x: x + w * fx, y: y + hh * fy, width: 1, height: 1 } });
          const px = await p.evaluate(async (b64) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const cv = document.createElement("canvas"); cv.width = cv.height = 1; const x = cv.getContext("2d"); x.drawImage(i, 0, 0); return [...x.getImageData(0, 0, 1, 1).data]; }, buf.toString("base64"));
          peor = Math.min(peor, (lum([247, 244, 238]) + 0.05) / (lum(px) + 0.05));
        }
        if (peor < 4.5) fallos.push(`${ancho} px: ${s} a ${peor.toFixed(2)}:1 sobre una foto blanca`);
      }
      await c.close();
    }
    anota("Calendario: fotos reales en la hoja y el cartel, y texto del cartel legible sobre cualquier foto", !fallos.length, fallos.join(" | ") || "marzo y portada con foto; abril en color; contraste ≥ 4,5:1 sobre blanco a 360, 390, 768 y 1440");
  }

  /* Solo las destacadas: nunca se ven todas las ayudas en la franja ni en el listado */
  {
    const fallos = [], h = leer("convocatorias/index.html");
    const destacadas = new Set(datos.ayudas.filter((a) => a.destacada).map((a) => a.id));
    const franjas = [...h.matchAll(/data-esperan[^>]*>[\s\S]*?<\/ul>/g)].map((x) => [...x[0].matchAll(/data-id="([^"]+)"/g)].map((y) => y[1]));
    franjas.forEach((ids, i) => { if (ids.length > MAX_FRANJA) fallos.push(`${MESES[i]}: ${ids.length} en la franja`); ids.filter((id) => !destacadas.has(id)).forEach((id) => fallos.push(`${MESES[i]}: «${id}» no es destacada`)); });
    const listado = [...h.split('id="tablero"')[1].matchAll(/<li class="convocatoria[^"]*" data-id="([^"]+)"/g)].map((x) => x[1]);
    const esperadoListado = datos.ayudas.filter((a) => a.destacada && estado(a, "2027-01-02", datos.anio)).length;
    if (!listado.length || listado.some((id) => !destacadas.has(id))) fallos.push(`listado con ayudas no destacadas (${listado.length})`);
    const ajenas = todas.ayudas.filter((a) => !a.destacada);
    if (!ajenas.length) fallos.push("no hay ayudas sin destacar con las que comprobar");
    for (const f of fs.readdirSync(WEB, { recursive: true }).filter((x) => /\.(html|js|xml|txt)$/.test(x))) {
      const cont = leer(f); ajenas.filter((a) => cont.includes(`"${a.id}"`) || cont.includes(`-${a.id}"`)).forEach((a) => fallos.push(`${f}: aparece «${a.id}», que no es destacada`));
    }
    if (!/<h2 id="titulo-tablero">Convocatorias <em>destacadas<\/em><\/h2>/.test(h)) fallos.push("título del listado");
    const enlaces = [...h.matchAll(/href="#([^"]+)"/g)].map((x) => x[1]).filter((id) => /^(c-|conv-)/.test(id));
    const rotos = [...new Set(enlaces)].filter((id) => !h.includes(`id="${id}"`));
    if (rotos.length) fallos.push(`anclas sin destino: ${rotos.slice(0, 3).join(", ")}`);
    anota("Toda la web: solo ayudas destacadas, también tras «Ver más»; como mucho 6 por mes en «Se esperan»", !fallos.length, fallos.slice(0, 6).join(" | ") || `franjas de ${franjas.map((f) => f.length).join(",")}; listado de ${listado.length} destacadas (de ${todas.ayudas.length}); ${esperadoListado} vigentes`);
  }

  /* Portada: la película llena la pantalla sin ampliar ni deformar, y el cielo añadido no asoma hasta el final (24/12/2026) */
  {
    const fallos = []; let mayor = 0, peor = 99;
    for (const [ancho, alto] of [[1440, 900], [1536, 730], [1920, 1080], [1024, 768], [844, 390], [768, 1024], [390, 844], [360, 640]]) {
      const c = await nav.newContext({ viewport: { width: ancho, height: alto } }); const p = await c.newPage();
      await p.goto(base + "/"); await p.waitForFunction(() => document.querySelector("[data-video]").readyState >= 2, null, { timeout: 8000 }).catch(() => fallos.push(`${ancho}: el vídeo no carga`));
      const m = await p.evaluate(() => {
        const v = document.querySelector("[data-video]"), h = document.querySelector(".portada").getBoundingClientRect(), r = v.getBoundingClientRect(), ancha = v.videoWidth > v.videoHeight;
        const cubre = getComputedStyle(v).objectFit === "cover";
        const ex = cubre ? Math.max(r.width / v.videoWidth, r.height / v.videoHeight) : r.width / v.videoWidth, ey = cubre ? ex : r.height / v.videoHeight;
        const pelicula = ancha ? 1920 : v.videoWidth;
        return { ancha, deforma: Math.abs(ex / ey - 1), aumento: ey / Math.max(h.width / pelicula, h.height / v.videoHeight), bordeDerecho: ancha ? (h.right - r.left) / ex : 0, hueco: r.left > h.left + 1 || r.top > h.top + 1 || r.right < h.right - 1 || r.bottom < h.bottom - 1, alto: v.videoHeight, portada: Math.round(h.height) };
      });
      mayor = Math.max(mayor, m.aumento);
      if (m.deforma > 0.005) fallos.push(`${ancho}: vídeo deformado (${m.deforma.toFixed(3)})`);
      if (m.aumento > 1.025) fallos.push(`${ancho}: ampliado ×${m.aumento.toFixed(3)}`);
      if (m.bordeDerecho > 1885) fallos.push(`${ancho}: se ve la unión con el cielo (hasta ${Math.round(m.bordeDerecho)} de 1920)`);
      if (m.hueco) fallos.push(`${ancho}: el vídeo no llena la portada`);
      if (m.alto !== 1080) fallos.push(`${ancho}: vídeo de ${m.alto} líneas`);
      if (m.portada < Math.max(alto, 640) - 1) fallos.push(`${ancho}: portada de ${m.portada}px`);
      // La cabecera, sobre el vídeo, se lee en cualquier fotograma.
      if ([1440, 1024, 390].includes(ancho)) {
        const sel = ancho > 1120 ? "#menu ul" : ".boton-menu .texto-boton";
        const caja = await p.locator(sel).boundingBox();
        await p.evaluate(() => { const h = new CSSStyleSheet(); h.replaceSync(".cabecera .contenedor{visibility:hidden!important}.cabecera .contenedor *{visibility:hidden!important}"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, h]; });
        for (const t of [0, 2, 4, 6, 7.9]) {
          await p.evaluate(async (t) => { const v = document.querySelector("[data-video]"); v.pause(); v.currentTime = t; await new Promise((ok) => v.addEventListener("seeked", ok, { once: true })); }, t);
          await p.waitForTimeout(80);
          const png = (await p.screenshot({ clip: caja })).toString("base64");
          const L = await p.evaluate(async (b64) => {
            const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const k = document.createElement("canvas"); k.width = i.width; k.height = i.height; const x = k.getContext("2d"); x.drawImage(i, 0, 0);
            const d = x.getImageData(0, 0, k.width, k.height).data, f = (n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }; let m = 0;
            for (let j = 0; j < d.length; j += 4) m = Math.max(m, 0.2126 * f(d[j]) + 0.7152 * f(d[j + 1]) + 0.0722 * f(d[j + 2])); return m;
          }, png);
          const crema = 0.9047; peor = Math.min(peor, (crema + 0.05) / (L + 0.05));
        }
      }
      await c.close();
    }
    if (peor < 4.5) fallos.push(`menú sobre el vídeo: ${peor.toFixed(2)}:1`);
    anota("Portada: la película entera, sin ampliar ni deformar, y sin la unión con el cielo", !fallos.length, fallos.join(" | ") || `8 tamaños de pantalla; ampliación máxima ×${mayor.toFixed(3)}; menú sobre el vídeo ≥ ${peor.toFixed(2)}:1`);
  }

  /* Portada: mientras se ve el vídeo, solo la cabecera y el vídeo; al terminar, el texto aparece */
  {
    const fallos = [];
    const ver = (p) => p.evaluate(() => ({ texto: [...document.querySelectorAll(".texto-portada>*")].map((e) => Number(getComputedStyle(e).opacity)), velo: Number(getComputedStyle(document.querySelector(".portada .velo")).opacity), final: document.querySelector(".portada").classList.contains("final"), cabecera: !!document.querySelector(".cabecera")?.offsetParent }));
    for (const ancho of [1440, 390]) {
      const { c, p } = await nuevo(ancho);
      await p.goto(base + "/"); await p.waitForTimeout(1500);
      const durante = await ver(p);
      if (durante.final || durante.texto.some((o) => o > 0.01) || durante.velo > 0.01 || !durante.cabecera) fallos.push(`${ancho}: durante el vídeo ${JSON.stringify(durante)}`);
      const medio = await p.evaluate(() => { const v = document.querySelector(".portada video"), r = v.getBoundingClientRect(); return { listo: v.classList.contains("listo"), ancho: Math.round(r.width) }; });
      if (!medio.listo) fallos.push(`${ancho}: el vídeo no se ve`);
      await p.waitForFunction(() => document.querySelector(".portada").classList.contains("final"), null, { timeout: 15000 }).catch(() => fallos.push(`${ancho}: el texto no aparece al terminar`));
      await p.waitForTimeout(2600);
      const despues = await ver(p);
      if (despues.texto.some((o) => o < 0.99) || despues.velo < 0.99) fallos.push(`${ancho}: al terminar ${JSON.stringify(despues)}`);
      await c.close();
    }
    // Con el teclado, el texto aparece en cuanto un botón de la portada recibe el foco.
    {
      const { c, p } = await nuevo(1440);
      await p.goto(base + "/"); await p.waitForTimeout(800);
      await p.locator(".texto-portada .boton").first().focus();
      if (!(await ver(p)).final) fallos.push("el foco en un botón no enseña el texto");
      await c.close();
    }
    // Movimiento reducido y sin JavaScript: el texto está desde el principio.
    for (const [nombre, opciones] of [["movimiento reducido", { reducedMotion: "reduce" }], ["sin JavaScript", { javaScriptEnabled: false }]]) {
      const { c, p } = await nuevo(1440, opciones);
      await p.goto(base + "/"); await p.waitForTimeout(300);
      const v = await ver(p);
      if (v.texto.some((o) => o < 0.99)) fallos.push(`${nombre}: texto oculto ${JSON.stringify(v.texto)}`);
      await c.close();
    }
    // Si el vídeo no carga, el texto no se queda oculto.
    {
      const { c, p } = await nuevo(1440);
      await p.route("**/*.mp4", (r) => r.abort());
      await p.goto(base + "/"); await p.waitForTimeout(3600);
      if ((await ver(p)).texto.some((o) => o < 0.99)) fallos.push("sin vídeo el texto se queda oculto");
      await c.close();
    }
    anota("Portada: vídeo limpio con la cabecera y el texto aparece al terminar (y al momento con teclado, movimiento reducido, sin JavaScript o sin vídeo)", !fallos.length, fallos.slice(0, 5).join(" | ") || "1440 y 390: texto y velo ocultos durante el vídeo y visibles al terminar");
  }

  /* Test de la portada con ayudas: el resultado enseña las destacadas que encajan (como mucho cuatro) */
  {
    const fallos = [];
    const { c, p } = await nuevo(1440); await fijar(p, "2027-01-02");
    await p.goto(base + "/#test");
    const sig = () => p.click("[data-test-siguiente]");
    await p.getByLabel("Comercio u hostelería").check(); await sig();
    await p.getByRole("checkbox", { name: "Contratar a alguien" }).check(); await p.getByLabel("Ahorrar energía o poner placas solares").check(); await sig();
    await p.getByRole("radio", { name: "Resto de Álava" }).check(); await sig();
    await p.getByLabel("Más de 100.000").check(); await sig();
    await p.getByLabel("En los próximos 3 meses").check(); await sig();
    const esperadas = ayudasVisiblesDestacadas("2027-01-02").filter((a) => ["contratar", "energia", "comercio"].includes(a.necesidad) && a.territorios.includes("Álava")).slice(0, 4).map((a) => a.nombre);
    const vistas = await p.locator("[data-test-ayudas] strong").allTextContents();
    if (!esperadas.length || vistas.join("|") !== esperadas.join("|")) fallos.push(`resultado: ${vistas.join(", ")} y debería ser ${esperadas.join(", ")}`);
    const titulo = await p.locator("[data-test-titulo]").textContent();
    if (titulo !== `Estas ${esperadas.length} ayudas podrían encajar contigo`) fallos.push(`título «${titulo}»`);
    for (const href of await p.locator("[data-test-ayudas] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) if (!leer("convocatorias/index.html").includes(`id="${href.split("#")[1]}"`)) fallos.push(`enlace roto ${href}`);
    if (await p.locator("[data-test-empezado]").isVisible()) fallos.push("aviso de «ya he empezado» sin haberlo elegido");
    await c.close();
    anota("Test de la portada con ayudas: destacadas que encajan con lo elegido, hasta cuatro, con enlace", !fallos.length, fallos.join(" | ") || `${vistas.length} ayudas: ${vistas.join(", ")}`);
  }

  /* Portada: «Qué hacemos» justo debajo del vídeo, «Cómo trabajamos» debajo, y los tres verbos enteros a cualquier ancho */
  {
    const fallos = [];
    const orden = (leer("index.html").match(/<section class="[^"]*" id="[^"]+"|<section class="portada"/g) || []).map((x) => (x.match(/id="([^"]+)"/) || [, "portada"])[1]);
    const debe = "portada,que-hacemos,como,test,aqui,calendario,preguntas,estudio";
    if (orden.join() !== debe) fallos.push("orden: " + orden.join(" → "));
    for (const ancho of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
      const { c, p } = await nuevo(ancho, { reducedMotion: "reduce" });
      await p.goto(base + "/"); await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll(".que-bloque")].map((b) => {
        const h = b.querySelector("h3"), cs = getComputedStyle(b), rg = document.createRange(); rg.selectNodeContents(h);
        return { verbo: h.textContent, texto: Math.round(rg.getBoundingClientRect().width), libre: Math.round(b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), alto: Math.round(h.getBoundingClientRect().height), letra: parseFloat(getComputedStyle(h).fontSize) };
      }));
      if (r.map((x) => x.verbo).join() !== "Buscamos,Pedimos,Acompañamos") fallos.push(`${ancho}: verbos ${r.map((x) => x.verbo).join()}`);
      r.forEach((x) => { if (x.texto > x.libre || x.alto > x.letra * 1.3) fallos.push(`${ancho}: «${x.verbo}» no cabe (${x.texto}/${x.libre})`); });
      const tops = await p.evaluate(() => [...document.querySelectorAll(".que-bloque h3")].map((h) => Math.round(h.getBoundingClientRect().top)));
      if (ancho >= 1024 && Math.max(...tops) - Math.min(...tops) > 2) fallos.push(`${ancho}: verbos a distinta altura ${tops.join()}`);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${ancho}: desplazamiento horizontal`);
      await c.close();
    }
    const seccion = leer("index.html").split('id="que-hacemos"')[1].split("</section>")[0];
    if (/cobras|conseguimos|garantiz/i.test(texto(seccion))) fallos.push("«Qué hacemos» promete un resultado");
    anota("Portada: «Qué hacemos» con tres verbos bajo el vídeo y «Cómo trabajamos» debajo, enteros de 320 a 1920 px", !fallos.length, fallos.slice(0, 5).join(" | ") || "portada → qué hacemos → cómo trabajamos; verbos enteros y alineados en 8 anchos");
  }

  /* SEO: jerarquía, texto, preguntas visibles = FAQPage, imagen para compartir y enlaces internos */
  {
    const fallos = [];
    const h = leer("convocatorias/index.html"), port = leer("index.html");
    if (!/<h2 id="titulo-calendario">Calendario de <em>subvenciones<\/em> 2027<\/h2>/.test(h)) fallos.push("H2 del calendario");
    if ((h.match(/<h3 id="titulo-[a-z]+" tabindex="-1"><span class="hoja-nombre">[A-Z][a-z]+<\/span> <span class="hoja-anio">2027<\/span><\/h3>/g) || []).length !== 12) fallos.push("H3 por mes");
    if ((h.match(/<table class="dias">\s*<caption/g) || []).length !== 12) fallos.push("tabla de días con título en cada mes");
    const cartel = port.split('class="cartel-calendario"')[1]?.split("</a>")[0] || "";
    if (!/<h2 id="titulo-calendario">Calendario de <em>subvenciones<\/em> 2027<\/h2>/.test(cartel) || /<h[3-6]/.test(cartel) || !/sello-300\.png/.test(cartel)) fallos.push("portada: cartel con H2, sello y sin más encabezados");
    const parrafos = h.split('id="usar-calendario"')[1].split('<h3')[0];
    const palabras = texto(parrafos.split('<div class="texto">')[1]).split(" ").length;
    if (palabras < 200 || palabras > 300) fallos.push(`texto útil de ${palabras} palabras`);
    if (/casilla|cigüeña vuela/i.test(texto(parrafos))) fallos.push("el texto habla del calendario antiguo");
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
    anota("Calendario y SEO: H2, H3 y tabla por mes, cartel de portada, texto, preguntas = FAQPage, sin Event, imagen 1200×630 y enlaces", !fallos.length, fallos.join(" | ") || `texto de ${palabras} palabras; 3 preguntas idénticas al FAQPage`);
  }

  /* 10. Capturas a 360, 390, 768, 1024 y 1440 (mes con hoy y último día, mes largo y portada), CLS y accesibilidad */
  {
    const fallos = []; let capturas = 0;
    for (const ancho of [360, 390, 768, 1024, 1440]) for (const [ruta, nombre] of [["/convocatorias/#febrero", "febrero"], ["/convocatorias/#junio", "junio"], ["/", "portada"]]) {
      const { c, p } = await nuevo(ancho); await fijar(p, "2027-02-10");
      const errores = []; p.on("pageerror", (e) => errores.push(e.message)); p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
      await p.goto(base + ruta, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fallos.push(`${nombre} ${ancho}: desplazamiento horizontal`);
      const r3 = await p.evaluate(() => {
        const hoja = [...document.querySelectorAll("[data-panel]")].find((x) => !x.hidden);
        if (!hoja) return {};
        const caja = (s) => hoja.querySelector(s)?.getBoundingClientRect();
        const [a, t, s] = [caja(".hoja-ant"), caja(".hoja-cabeza h3"), caja(".hoja-sig")];
        const choca = (x, y) => x && y && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1;
        return {
          solape: choca(a, t) || choca(t, s) || choca(a, s),
          cortado: [...hoja.querySelectorAll(".hoja-ir span, .hoja-nombre, .hoja-anio")].some((x) => x.scrollWidth > x.clientWidth + 1),
          tabla: hoja.querySelector(".dias").getBoundingClientRect().right > hoja.querySelector(".hoja-pagina").getBoundingClientRect().right + 1,
        };
      });
      if (r3.solape) fallos.push(`${nombre} ${ancho}: botones y título se solapan`);
      if (r3.cortado) fallos.push(`${nombre} ${ancho}: nombre de mes cortado`);
      if (r3.tabla) fallos.push(`${nombre} ${ancho}: la cuadrícula se sale de la hoja`);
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
    // Si calendario.js no llega, se ve todo como sin JavaScript: 12 hojas y todas sus ayudas.
    {
      const { c, p } = await nuevo(390); await p.route("**/calendario.js", (r) => r.abort());
      await p.goto(base + "/convocatorias/", { waitUntil: "networkidle" });
      const r4 = await p.evaluate(() => ({ paneles: [...document.querySelectorAll(".panel-mes")].filter((x) => x.offsetHeight).length,
        ocultas: [...document.querySelectorAll(".lista-panel>li")].filter((x) => !x.offsetHeight).length })); await c.close();
      if (r4.paneles !== 12 || r4.ocultas) fallos.push(`sin calendario.js: ${r4.paneles} meses a la vista y ${r4.ocultas} ayudas ocultas`);
    }
    const hv = sh(`npx html-validate --formatter text "${WEB}/convocatorias/index.html" "${WEB}/index.html"`);
    if (hv.status !== 0) fallos.push("html-validate: " + hv.stdout.split("\n").slice(0, 3).join(" | "));
    anota("Calendario: capturas a 360, 390, 768, 1024 y 1440, sin solapes ni cortes, axe, CLS, scripts que fallan y HTML", !fallos.length, fallos.slice(0, 6).join(" | ") || `${capturas} capturas en tests/out/capturas; CLS ${cls.toFixed(3)}`);
  }

  /* 12. Impresión: los doce meses en lista, sin la cuadrícula, con logotipo y fecha */
  {
    const fallos = [];
    const { c, p } = await nuevo(); await fijar(p, "2027-01-02");
    await p.goto(base + "/convocatorias/"); await p.emulateMedia({ media: "print" });
    await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
    const r5 = await p.evaluate(() => ({
      meses: [...document.querySelectorAll("[data-panel]")].filter((x) => getComputedStyle(x).display !== "none").length,
      dias: getComputedStyle(document.querySelector(".dias")).display,
      cabecera: getComputedStyle(document.querySelector(".cal-impresion")).display,
      abiertos: [...document.querySelectorAll(".mas-info")].every((d) => d.open),
    }));
    if (r5.meses !== 12 || r5.dias !== "none" || r5.cabecera === "none" || !r5.abiertos) fallos.push(JSON.stringify(r5));
    await p.pdf({ path: path.join(OUT, "calendario-impresion.pdf"), format: "A4", printBackground: false });
    await c.close();
    anota("Calendario impreso: doce meses en lista, sin cuadrícula, con logotipo y fecha (tests/out/calendario-impresion.pdf)", !fallos.length, fallos.join(" | ") || "12 meses, información desplegada");
  }

  srv.close();
}
