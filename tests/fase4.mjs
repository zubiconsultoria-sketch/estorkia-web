// Pruebas propias de la fase 4: eventos, origen del contacto, consentimiento y conversiones de Google Ads.
import fs from "node:fs";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";

const ADS = { id: "AW-000000000", estudio_enviado: "etiquetaEstudio", te_llamamos_enviado: "etiquetaLlamada" };
const ES_GOOGLE = /(^|\.)(google|googletagmanager|googleadservices|doubleclick|google-analytics|gstatic|googlesyndication)\./;

export async function fase4({ anota, nav, sh, OUT, servir }) {
  const construir = (nombre, cambiar) => {
    const dir = `/tmp/estorkia-f4-copia-${nombre}`;
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (const x of ["src", "lib", "encargos", "eleventy.config.js", "package.json"]) fs.cpSync(x, path.join(dir, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync("node_modules"), path.join(dir, "node_modules"));
    const f = path.join(dir, "src/_data/sitio.json"), s = JSON.parse(fs.readFileSync(f, "utf8"));
    cambiar(s); fs.writeFileSync(f, JSON.stringify(s));
    const r = sh(`cd ${dir} && npx @11ty/eleventy --quiet`, { MOSTRAR_BORRADORES: "1" });
    if (r.status !== 0) throw new Error((r.stdout + r.stderr).slice(-400));
    return path.join(dir, "_site");
  };
  const S = await servir(construir("sin", (s) => { s.google_ads = null; s.formspree = "prueba123"; s.reservas = "https://reservas.example/x"; }), 0);
  const G = await servir(construir("con", (s) => { s.google_ads = ADS; s.formspree = "prueba123"; }), 0);

  const val = sh('npx html-validate "/tmp/estorkia-f4-copia-*/_site/**/*.html"');
  anota("HTML válido con y sin Google Ads", val.status === 0, (val.status ? (val.stdout + val.stderr).trim() || "error sin texto" : "0 errores").slice(0, 300));

  // Página con formularios simulados, red de Google vigilada y registro de eventos.
  const abrir = async (op = {}) => {
    const c = await nav.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...op });
    const google = [], enviados = [], errores = [], eventos = []; let respuesta = 200;
    c.on("request", (r) => { if (ES_GOOGLE.test(new URL(r.url()).hostname)) google.push(r.url()); });
    await c.route("https://formspree.io/**", (r) => { enviados.push(r.request().postData() || ""); r.fulfill({ status: respuesta, contentType: "application/json", body: "{}" }); });
    // Doble del archivo de Google: pone la cookie y pide una dirección por cada conversión, como el de verdad.
    await c.route(/googletagmanager\.com/, (r) => r.fulfill({ contentType: "text/javascript", body: `document.cookie="_gcl_au=1.1.1; path=/";const m=(a)=>{if(a[0]==="event")new Image().src="https://www.googleadservices.com/pagead/conversion/?a="+encodeURIComponent(JSON.stringify([...a]))};dataLayer.forEach(m);const p=dataLayer.push.bind(dataLayer);dataLayer.push=(a)=>{p(a);m(a)}` }));
    await c.route(/googleadservices\.com/, (r) => r.fulfill({ status: 200, contentType: "image/gif", body: "" }));
    await c.exposeBinding("anotarEvento", (_, e) => { eventos.push(e); });
    await c.addInitScript(() => document.addEventListener("estorkia:medir", (e) => window.anotarEvento(e.detail)));
    const p = await c.newPage(); p.on("pageerror", (e) => errores.push(String(e))); p.on("dialog", (d) => { errores.push("se ha ejecutado código: " + d.message()); d.dismiss(); });
    return { c, p, google, enviados, errores, eventos, fallar: () => { respuesta = 500; }, funcionar: () => { respuesta = 200; } };
  };
  const campo = (cuerpo, n) => { const m = cuerpo.match(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`)); return m ? m[1] : null; };
  const pideEstudio = async (p) => { const f = p.locator('main form[name=estudio]').first(); await f.locator("select").selectOption("contratar"); await f.locator("[name=nombre]").fill("Persona de prueba"); await f.locator("[name=telefono]").fill("600123456"); await f.locator("button[type=submit]").click(); };
  const pideLlamada = async (p) => { const f = p.locator('main form[name="te-llamamos"]'); await f.locator("[name=nombre]").fill("Persona de prueba"); await f.locator("[name=telefono]").fill("600123456"); await f.locator("button[type=submit]").click(); };
  const nombres = (e, n) => e.filter((x) => x.evento === n);

  /* 1. Sin identificador: ni aviso, ni cookies, ni Google */
  {
    const fallos = [], x = await abrir();
    for (const r of ["/", "/convocatorias/", "/contacto/", "/estudio/", "/cookies/", "/gracias/"]) {
      await x.p.goto(S.base + r, { waitUntil: "networkidle" });
      if (await x.p.locator("[data-cookies],[data-preferencias]").count()) fallos.push(`${r}: aviso sin identificador`);
      if (await x.p.evaluate(() => localStorage.length)) fallos.push(`${r}: guarda algo permanente`);
    }
    await x.p.goto(S.base + "/contacto/"); await pideLlamada(x.p); await x.p.locator('main [data-confirmacion="te-llamamos"]').waitFor({ state: "visible" });
    const cookies = await x.c.cookies(); if (cookies.length) fallos.push(`${cookies.length} cookies`); if (x.google.length) fallos.push(`${x.google.length} peticiones a Google`);
    if (/googletagmanager|gtag\/js/.test(fs.readFileSync("/tmp/estorkia-f4-copia-sin/_site/index.html", "utf8"))) fallos.push("código de Google en la página");
    fallos.push(...x.errores); await x.c.close();
    anota("Sin identificador de Google Ads: 0 cookies, 0 peticiones a Google y sin aviso", !fallos.length, fallos.join(" | ") || "6 páginas y un envío");
  }

  /* 2. Consentimiento */
  {
    const fallos = []; let x = await abrir();
    for (const r of ["/", "/convocatorias/"]) await x.p.goto(G.base + r, { waitUntil: "networkidle" });
    if (!(await x.p.locator("[data-cookies]").isVisible())) fallos.push("no sale el aviso");
    if (x.google.length || (await x.c.cookies()).length) fallos.push("algo de Google antes de decidir");
    const medidas = await x.p.evaluate(() => ["aceptar", "rechazar"].map((n) => { const b = document.querySelector(`[data-cookies-${n}]`), r = b.getBoundingClientRect(), s = getComputedStyle(b); return [Math.round(r.width), Math.round(r.height), s.backgroundColor, s.color, s.fontWeight, s.fontSize].join(); }));
    if (medidas[0] !== medidas[1]) fallos.push(`Aceptar y Rechazar no son iguales: ${medidas.join(" / ")}`);
    await x.p.locator("[data-cookies-rechazar]").click(); await x.p.goto(G.base + "/contacto/", { waitUntil: "networkidle" });
    if (await x.p.locator("[data-cookies]").isVisible()) fallos.push("vuelve a preguntar tras rechazar");
    await pideLlamada(x.p); await x.p.locator('main [data-confirmacion="te-llamamos"]').waitFor({ state: "visible" });
    if (x.google.length || (await x.c.cookies()).length) fallos.push("algo de Google tras rechazar");
    // Cambia de idea desde el pie: acepta, y después lo retira.
    const pref = x.p.locator("[data-preferencias]"); await pref.click(); await x.p.locator("[data-cookies-aceptar]").click(); await x.p.waitForTimeout(300);
    if (!x.google.some((u) => u.includes("gtag/js?id=AW-000000000"))) fallos.push("tras aceptar no se carga Google");
    const capa = await x.p.evaluate(() => dataLayer.slice(0, 2).map((a) => JSON.stringify([...a])));
    if (!/"default".*"ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied","analytics_storage":"denied"/.test(capa[0] || "")) fallos.push("no parte de todo denegado: " + capa[0]);
    if (/personalization|analytics/.test(capa[1] || "x personalization")) fallos.push("concede más de lo necesario: " + capa[1]);
    if (!(await x.c.cookies()).some((k) => k.name === "_gcl_au")) fallos.push("el doble de Google no puso su cookie");
    await pref.click(); if (!(await x.p.locator("[data-cookies-publicidad]").isChecked())) fallos.push("Preferencias no enseña la elección actual");
    await x.p.locator("[data-cookies-rechazar]").click(); await x.p.waitForLoadState("networkidle"); await x.p.waitForTimeout(300);
    const antes = x.google.length; await x.p.goto(G.base + "/", { waitUntil: "networkidle" });
    if (x.google.length !== antes) fallos.push("Google sigue tras retirar el permiso"); if ((await x.c.cookies()).length) fallos.push("quedan cookies tras retirar el permiso");
    // A los 6 meses se vuelve a preguntar; a los 5, no.
    for (const [meses, debe] of [[5, false], [6, true]]) {
      await x.p.evaluate((m) => { const d = new Date(); d.setMonth(d.getMonth() - m); d.setMinutes(d.getMinutes() - 1); localStorage.setItem("estorkia-cookies", JSON.stringify({ publicidad: false, fecha: d.toISOString() })); }, meses);
      await x.p.reload(); if (await x.p.locator("[data-cookies]").isVisible() !== debe) fallos.push(`a los ${meses} meses ${debe ? "no pregunta" : "pregunta"}`);
    }
    fallos.push(...x.errores); await x.c.close();
    // Móvil de 390: no tapa el botón principal ni la barra fija; teclado; axe.
    x = await abrir({ viewport: { width: 390, height: 844 } }); await x.p.goto(G.base + "/", { waitUntil: "networkidle" });
    const tapa = await x.p.evaluate(() => { const a = document.querySelector("[data-cookies]").getBoundingClientRect(); return [".portada .boton-coral", ".barra-movil", ".cabecera .logo"].filter((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.height && !(b.bottom <= a.top || b.top >= a.bottom || b.right <= a.left || b.left >= a.right); }); });
    if (tapa.length) fallos.push("el aviso tapa: " + tapa.join(", "));
    await x.p.screenshot({ path: path.join(OUT, "capturas", "f4-aviso-390.png") });
    await x.p.locator("[data-cookies-configurar]").focus(); await x.p.keyboard.press("Enter");
    if (!(await x.p.locator("[data-cookies-panel]").isVisible())) fallos.push("Configurar no abre con teclado");
    if (await x.p.locator("[data-cookies-publicidad]").isChecked()) fallos.push("publicidad viene marcada");
    const a = await new AxeBuilder({ page: x.p }).include("[data-cookies]").analyze(); for (const v of a.violations) fallos.push(`axe: ${v.id}`);
    await x.p.screenshot({ path: path.join(OUT, "capturas", "f4-aviso-panel-390.png") });
    await x.p.locator("[data-cookies-publicidad]").focus(); await x.p.keyboard.press("Space"); await x.p.locator("[data-cookies-guardar]").focus(); await x.p.keyboard.press("Enter"); await x.p.waitForTimeout(300);
    if (!x.google.length) fallos.push("elegir publicidad en Configurar no la activa");
    await x.c.close();
    x = await abrir({ viewport: { width: 1440, height: 900 } }); await x.p.goto(G.base + "/", { waitUntil: "networkidle" }); await x.p.screenshot({ path: path.join(OUT, "capturas", "f4-aviso-1440.png") });
    const h = await x.p.goto(G.base + "/cookies/").then((r) => r.text()); for (const n of ["_gcl_au", "_gcl_aw", "Conversion", "90 días"]) if (!h.includes(n)) fallos.push(`/cookies/ no nombra ${n}`);
    await x.c.close();
    anota("Consentimiento: nada de Google antes de aceptar ni tras rechazar; se puede retirar; 6 meses", !fallos.length, fallos.join(" | ") || "botones iguales, móvil sin tapar el botón principal, teclado y axe");
  }

  /* 3. Eventos: una vez cada uno y con sus datos */
  {
    const fallos = [], x = await abrir(), una = (n) => { const l = nombres(x.eventos, n); if (l.length !== 1) fallos.push(`${n}: ${l.length} veces`); return l[0]; };
    await x.p.goto(S.base + "/estudio/");
    const test = async () => { for (const [n, v] of [["sector", "comercio"], ["planes", "contratar"], ["zona", "Álava"], ["inversion", "no-lo-se"], ["cuando", "este-anio"]]) { await x.p.locator(`input[name=${n}][value="${v}"]`).first().check(); await x.p.locator("[data-test-siguiente]").click(); } };
    await test(); await x.p.locator("[data-test-reiniciar]").click(); await test(); una("test_terminado");
    await x.p.goto(S.base + "/llego-a-tiempo/"); for (const [n, v] of [["que", "contratar"], ["cuando", "menos-un-mes"], ["hecho", "no"]]) { await x.p.locator(`input[name=llego_${n}][value="${v}"]`).check(); await x.p.locator("[data-llego-siguiente]").click(); } una("llego_a_tiempo_terminado");
    await x.p.goto(S.base + "/convocatorias/"); await x.p.waitForTimeout(200); if (nombres(x.eventos, "calendario_mes").length) fallos.push("cuenta un mes que nadie ha elegido");
    const sig = x.p.locator("[data-panel]:not([hidden]) [data-ir-mes]").last(); const mes = await sig.getAttribute("data-ir-mes"); await sig.click(); await x.p.waitForTimeout(900);
    const ev = una("calendario_mes"); const M = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]; if (ev && (ev.datos.mes !== M[mes - 1] || Object.keys(ev.datos).join() !== "mes")) fallos.push(`dato del mes: ${JSON.stringify(ev.datos)}`);
    await x.p.locator("#tablero [data-avisame]").first().click(); const d = x.p.locator("#dialogo-aviso"); await d.locator("[name=email]").fill("a@example.com"); await d.locator("[name=consentimiento]").check(); await d.locator("button[type=submit]").click(); await d.locator("[data-confirmacion]").waitFor({ state: "visible" }); una("aviso_pedido");
    await x.p.goto(S.base + "/contacto/"); await x.p.locator("[data-reserva]").evaluate((a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); a.click(); }); una("reserva_abierta");
    // Envío que falla: no se cuenta. Al funcionar, una vez.
    x.fallar(); await pideLlamada(x.p); await x.p.locator('main form[name="te-llamamos"] [data-fallo]').waitFor({ state: "visible" }); if (nombres(x.eventos, "te_llamamos_enviado").length) fallos.push("cuenta un envío fallido");
    x.funcionar(); await pideLlamada(x.p); await x.p.locator('main [data-confirmacion="te-llamamos"]').waitFor({ state: "visible" }); una("te_llamamos_enviado");
    await x.p.goto(S.base + "/gracias/"); if (nombres(x.eventos, "estudio_enviado").length) fallos.push("abrir /gracias/ sin enviar cuenta como envío");
    await x.p.goto(S.base + "/contacto/"); await pideEstudio(x.p); await x.p.waitForURL("**/gracias/"); await x.p.waitForTimeout(200); await x.p.reload(); await x.p.reload(); await x.p.waitForTimeout(200); una("estudio_enviado");
    const todo = JSON.stringify(x.eventos); if (/Persona|600123456|example/.test(todo)) fallos.push("datos personales en un evento");
    if (x.google.length) fallos.push("peticiones a Google"); fallos.push(...x.errores); await x.c.close();
    anota("Eventos: los siete, una vez cada uno, sin datos personales; recargar /gracias/ no duplica", !fallos.length, fallos.join(" | ") || `${x.eventos.length} eventos`);
  }

  /* 4. Origen de los contactos */
  {
    const fallos = [], x = await abrir(), raro = `<img src=x onerror=alert(1)>"'&ñ€`, largo = "z".repeat(500);
    const q = new URLSearchParams({ utm_source: raro, utm_medium: largo, utm_campaign: "calendario 2027", utm_term: "%00%3Cscript%3Ealert(1)%3C/script%3E", otro: "no" });
    await x.c.route("http://otra-web.example/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<a href="${S.base}/tipos-de-ayuda/?${q.toString().replace(/&/g, "&amp;")}">ir</a>` }));
    await x.p.goto("http://otra-web.example/pagina-privada?dato=1"); await x.p.locator("a").click(); await x.p.waitForLoadState();
    await x.p.goto(S.base + "/contacto/?utm_source=segundo"); await pideLlamada(x.p); await x.p.locator('main [data-confirmacion="te-llamamos"]').waitFor({ state: "visible" });
    const e = x.enviados.at(-1), utf = (v) => v === null ? null : Buffer.from(v, "utf8").toString();
    if (campo(e, "primera_pagina") !== "/tipos-de-ayuda/") fallos.push(`primera página: ${campo(e, "primera_pagina")}`);
    if (campo(e, "procedencia") !== "otra-web.example") fallos.push(`procedencia: ${campo(e, "procedencia")}`);
    if (utf(campo(e, "utm_source")) !== raro) fallos.push(`utm_source: ${campo(e, "utm_source")}`);
    if ((campo(e, "utm_medium") || "").length !== 100) fallos.push(`utm_medium de ${(campo(e, "utm_medium") || "").length}`);
    if (campo(e, "utm_campaign") !== "calendario 2027") fallos.push("utm_campaign"); if (campo(e, "utm_content") !== null) fallos.push("envía campos vacíos"); if (/dato=1|pagina-privada|name="otro"/.test(e)) fallos.push("envía más de lo prometido");
    if (await x.p.locator('img[src="x"]').count()) fallos.push("el utm se ha convertido en HTML"); fallos.push(...x.errores);
    // Los cinco formularios los llevan.
    for (const [r, f] of [["/", "estudio"], ["/contacto/", "te-llamamos"], ["/convocatorias/", "avisame"], ["/convocatorias/", "novedades"], ["/estudio/", "te-llamamos"]]) { await x.p.goto(S.base + r); if (await x.p.locator(`form[name="${f}"] [data-origen]`).first().inputValue() !== "/tipos-de-ayuda/") fallos.push(`${r} ${f}: sin origen`); }
    await x.c.close();
    anota("Origen: primera página, dominio y utm_ como texto, con 100 caracteres como mucho", !fallos.length, fallos.join(" | ") || "símbolos, etiquetas HTML y 500 caracteres probados");
  }

  /* 5. Conversiones: solo con permiso y con envío aceptado */
  {
    const fallos = [], x = await abrir(), conv = () => x.google.filter((u) => u.includes("/pagead/conversion/")).map((u) => decodeURIComponent(u));
    await x.p.goto(G.base + "/contacto/"); await x.p.locator("[data-cookies-aceptar]").click(); await x.p.waitForTimeout(300);
    x.fallar(); await pideLlamada(x.p); await x.p.locator('main form[name="te-llamamos"] [data-fallo]').waitFor({ state: "visible" }); if (conv().length) fallos.push("conversión con envío fallido");
    x.funcionar(); await pideLlamada(x.p); await x.p.locator('main [data-confirmacion="te-llamamos"]').waitFor({ state: "visible" }); await x.p.waitForTimeout(200);
    if (conv().length !== 1 || !conv()[0].includes("AW-000000000/etiquetaLlamada")) fallos.push(`te_llamamos: ${conv().join()}`);
    await pideEstudio(x.p); await x.p.waitForURL("**/gracias/"); await x.p.waitForTimeout(300); await x.p.reload(); await x.p.waitForTimeout(300);
    if (conv().length !== 2 || !conv()[1].includes("AW-000000000/etiquetaEstudio")) fallos.push(`estudio: ${conv().slice(1).join() || "ninguna"}`);
    if (/Persona|600123456|email|phone/.test(x.google.join())) fallos.push("datos personales a Google"); fallos.push(...x.errores); await x.c.close();
    anota("Conversiones de Google Ads: solo dos, con permiso y envío aceptado, sin datos personales", !fallos.length, fallos.join(" | ") || "estudio_enviado y te_llamamos_enviado, una vez cada una");
  }
  S.srv.close(); G.srv.close();
}
