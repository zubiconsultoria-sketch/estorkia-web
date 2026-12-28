/* Estorkia · medición y consentimiento. Se carga antes que estorkia.js.
   1. medir(evento, datos): por ahora NO envía nada a ningún sitio. Cuando se elija una analítica sin cookies, se conecta aquí.
   2. Origen del contacto: primera página, dominio de procedencia y utm_*, solo en esta pestaña y en campos ocultos.
   3. Google Ads: solo si sitio.json tiene identificador, y nada de Google se carga antes de aceptar. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const leerS = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (_) { return null; } };
  const guardarS = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  /* ── 1. Eventos ─────────────────────────────────────── */
  const PERMITIDOS = { test_terminado: [], llego_a_tiempo_terminado: [], estudio_enviado: [], te_llamamos_enviado: [], aviso_pedido: [], reserva_abierta: [], calendario_mes: ["mes"] };
  const vistos = new Set(leerS("estorkia-medidos") || []);
  // clave: qué hace único al evento (el código de la petición, la ayuda, el mes). Se cuenta una vez por visita.
  window.medir = (evento, datos = {}, clave = "") => {
    if (!PERMITIDOS[evento]) return false;
    const limpio = Object.fromEntries(PERMITIDOS[evento].filter((k) => datos[k]).map((k) => [k, String(datos[k])]));
    const id = `${evento}:${clave || Object.values(limpio).join()}`;
    if (vistos.has(id)) return false;
    vistos.add(id); guardarS("estorkia-medidos", [...vistos]);
    document.dispatchEvent(new CustomEvent("estorkia:medir", { detail: { evento, datos: limpio } }));
    return true;
  };

  /* ── 2. Origen de los contactos ─────────────────────── */
  const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  const corto = (v) => String(v || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 100);
  let origen = leerS("estorkia-origen");
  if (!origen || typeof origen !== "object") {
    const q = new URLSearchParams(location.search);
    origen = { primera_pagina: corto(location.pathname), procedencia: "" };
    try { const d = new URL(document.referrer).hostname; if (d !== location.hostname) origen.procedencia = corto(d); } catch (_) {}
    UTM.forEach((u) => { origen[u] = corto(q.get(u)); });
    guardarS("estorkia-origen", origen);
  }
  // Siempre como valor de un campo, nunca como HTML. Los vacíos se quedan desactivados y no se envían.
  $$("[data-origen]").forEach((c) => { const v = corto(origen[c.dataset.origen]); c.value = v; c.disabled = !v; });

  /* ── 3. Consentimiento y Google Ads ─────────────────── */
  const caja = $("[data-cookies]");
  if (caja) {
    const cfg = JSON.parse($("[data-google]").textContent), CLAVE = "estorkia-cookies";
    const panel = $("[data-cookies-panel]", caja), casilla = $("[data-cookies-publicidad]", caja), configurar = $("[data-cookies-configurar]", caja);
    const caduca = (f) => { const d = new Date(f); d.setMonth(d.getMonth() + 6); return d <= new Date(); };
    const eleccion = () => {
      try { const e = JSON.parse(localStorage.getItem(CLAVE)); if (e && typeof e.publicidad === "boolean" && !caduca(e.fecha)) return e; localStorage.removeItem(CLAVE); } catch (_) {}
      return null;
    };
    let cargado = false, origenFoco = null;
    const cargarGoogle = () => {
      if (cargado) return; cargado = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      // Modo de consentimiento v2: todo denegado de partida y, tras aceptar, solo lo necesario para contar conversiones.
      gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
      gtag("consent", "update", { ad_storage: "granted", ad_user_data: "granted" });
      gtag("set", "allow_ad_personalization_signals", false);
      gtag("js", new Date());
      gtag("config", cfg.id);
      const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.id)}`;
      document.head.append(s);
    };
    // Solo estas dos conversiones, sin importe ni datos de la persona.
    document.addEventListener("estorkia:medir", (e) => {
      const etiqueta = { estudio_enviado: cfg.estudio_enviado, te_llamamos_enviado: cfg.te_llamamos_enviado }[e.detail.evento];
      if (cargado && etiqueta) gtag("event", "conversion", { send_to: `${cfg.id}/${etiqueta}` });
    });
    const borrarCookies = () => {
      const partes = location.hostname.split("."), dominios = ["", ...partes.map((_, i) => partes.slice(i).join(".")).filter((d) => d.includes("."))];
      document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => /^(_gcl|_gac|FPGCL)/.test(n))
        .forEach((n) => dominios.forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`; }));
    };
    const mostrar = (conPanel) => {
      const e = eleccion(); casilla.checked = !!(e && e.publicidad);
      panel.hidden = !conPanel; configurar.setAttribute("aria-expanded", String(conPanel)); caja.hidden = false;
      if (conPanel) $("h2", caja).focus();
    };
    const decidir = (publicidad) => {
      try { localStorage.setItem(CLAVE, JSON.stringify({ publicidad, fecha: new Date().toISOString() })); } catch (_) {}
      caja.hidden = true; if (origenFoco) origenFoco.focus();
      if (publicidad) return cargarGoogle();
      borrarCookies();
      if (cargado) { gtag("consent", "update", { ad_storage: "denied", ad_user_data: "denied" }); location.reload(); } // sin Google desde ya
    };
    $("[data-cookies-aceptar]", caja).addEventListener("click", () => decidir(true));
    $("[data-cookies-rechazar]", caja).addEventListener("click", () => decidir(false));
    $("[data-cookies-guardar]", caja).addEventListener("click", () => decidir(casilla.checked));
    configurar.addEventListener("click", () => { panel.hidden = !panel.hidden; configurar.setAttribute("aria-expanded", String(!panel.hidden)); });
    $$("[data-preferencias]").forEach((b) => { b.hidden = false; b.addEventListener("click", () => { origenFoco = b; mostrar(true); }); });
    const e = eleccion();
    if (!e) mostrar(false); else if (e.publicidad) cargarGoogle();
  }

  /* ── Eventos que nacen en la página ─────────────────── */
  document.addEventListener("estorkia:respuestas", (e) => medir(e.detail === "test" ? "test_terminado" : "llego_a_tiempo_terminado"));
  document.addEventListener("click", (e) => { if (e.target.closest("[data-reserva]")) medir("reserva_abierta"); });
  // «Estudio»: el envío aceptado lleva a /gracias/. Se cuenta allí, una vez por petición, aunque se recargue.
  const enviado = $("[data-detalles]") && leerS("estorkia-enviado");
  if (enviado) { medir("estudio_enviado", {}, enviado); try { sessionStorage.removeItem("estorkia-enviado"); } catch (_) {} }
}
