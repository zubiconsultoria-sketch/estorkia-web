/* Estorkia · mejoras con JavaScript. Sin él, todo se lee y los formularios se envían igual. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const guardar = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const leer = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (_) { return null; } };
  const calma = matchMedia("(prefers-reduced-motion: reduce)");

  /* ── Menú del móvil ─────────────────────────────────── */
  const botonMenu = $(".boton-menu"), menu = $("#menu");
  if (botonMenu && menu) {
    botonMenu.hidden = false;
    const textoMenu = $(".texto-boton", botonMenu);
    const cerrarMenu = (foco) => {
      botonMenu.setAttribute("aria-expanded", "false"); textoMenu.textContent = "Menú"; menu.classList.remove("abierto");
      document.body.classList.remove("menu-abierto"); if (foco) botonMenu.focus();
    };
    botonMenu.addEventListener("click", () => {
      const abrir = botonMenu.getAttribute("aria-expanded") !== "true";
      if (!abrir) return cerrarMenu(false);
      botonMenu.setAttribute("aria-expanded", "true"); textoMenu.textContent = "Cerrar"; menu.classList.add("abierto");
      document.body.classList.add("menu-abierto");
      const primero = $("a", menu); if (primero) primero.focus();
    });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("abierto")) cerrarMenu(true); });
    $$("a", menu).forEach((a) => a.addEventListener("click", () => cerrarMenu(false)));
    matchMedia("(min-width: 1121px)").addEventListener("change", (e) => { if (e.matches) cerrarMenu(false); });
  }

  /* ── Barra fija del móvil: se aparta mientras escribes ─ */
  addEventListener("focusin", (e) => { if (e.target.matches("input,select,textarea")) document.body.classList.add("escribiendo"); });
  addEventListener("focusout", () => setTimeout(() => {
    if (!document.activeElement || !document.activeElement.matches("input,select,textarea")) document.body.classList.remove("escribiendo");
  }, 50));

  // Y se esconde cuando ya hay un formulario, el test o el botón de la portada a la vista: nunca dos llamadas a la vez.
  const barra = $(".barra-movil");
  if (barra && "IntersectionObserver" in window) {
    const aLaVista = new Set();
    const ojo = new IntersectionObserver((l) => {
      l.forEach((e) => { if (e.isIntersecting) aLaVista.add(e.target); else aLaVista.delete(e.target); });
      document.body.classList.toggle("con-llamada", aLaVista.size > 0);
    }, { rootMargin: "-70px 0px -90px 0px" });
    $$(".portada .botones, main form.formulario, main [data-test-caja], main [data-llego-caja]").filter((x) => !x.closest("dialog")).forEach((x) => ojo.observe(x));
  }

  /* ── Portada: vídeo decorativo ──────────────────────── */
  const portada = $("[data-portada]");
  if (portada) {
    const video = $("[data-video]", portada), poster = $("[data-poster]", portada), control = $("[data-control-video]", portada);
    const movil = matchMedia("(max-width: 600px), (max-width: 860px) and (max-aspect-ratio: 4/5)").matches;
    const red = navigator.connection || {};
    const lenta = red.saveData || /(^|-)2g|3g/.test(red.effectiveType || "");
    const ponerFinal = () => {
      portada.classList.add("final");
      const destino = movil ? poster.dataset.finalMovil : poster.dataset.final;
      if (!calma.matches && poster.currentSrc && !poster.currentSrc.endsWith(destino.split("/").pop())) {
        const pic = poster.parentElement; $$("source", pic).forEach((s) => { if (!s.media.includes("reduce")) s.srcset = destino; }); poster.src = destino;
      }
    };
    if (calma.matches || lenta || !video) {
      portada.classList.add("final");
      if (lenta && !calma.matches) ponerFinal();
    } else {
      video.src = movil ? video.dataset.movil : video.dataset.escritorio;
      video.poster = poster.currentSrc || poster.src;
      const texto = $("span", control);
      const icono = (pausa) => pausa ? '<path d="M4 2h3v12H4zM9 2h3v12H9z"/>' : '<path d="M4 2l10 6-10 6z"/>';
      const estado = (modo) => {
        control.hidden = false;
        control.dataset.modo = modo;
        texto.textContent = modo === "pausar" ? "Pausar vídeo" : modo === "seguir" ? "Reanudar vídeo" : "Volver a ver";
        $("svg", control).innerHTML = modo === "pausar" ? icono(true) : icono(false);
      };
      let paneado = false;
      const panear = () => { if (!paneado) { paneado = true; portada.classList.add("final"); } };
      // Si el vídeo no arranca en 3 segundos, el texto no espera más.
      const espera = setTimeout(() => portada.classList.add("final"), 3000);
      video.addEventListener("playing", () => { clearTimeout(espera); video.classList.add("listo"); estado("pausar"); });
      // Quien llega con el teclado a un botón de la portada lo ve al momento.
      portada.addEventListener("focusin", (e) => { if (e.target.closest(".texto-portada")) portada.classList.add("final"); });
      video.addEventListener("timeupdate", () => { if (video.duration && video.currentTime >= video.duration - 1) panear(); });
      video.addEventListener("ended", () => { panear(); estado("repetir"); });
      video.addEventListener("error", () => { control.hidden = true; ponerFinal(); });
      control.addEventListener("click", () => {
        const modo = control.dataset.modo;
        if (modo === "pausar") { video.pause(); estado("seguir"); }
        else if (modo === "seguir") { video.play(); }
        else { paneado = false; portada.classList.remove("final"); video.currentTime = 0; video.play(); }
      });
      calma.addEventListener("change", (e) => { if (e.matches) { video.pause(); estado("seguir"); } });
      const p = video.play(); if (p && p.catch) p.catch(() => { control.hidden = true; ponerFinal(); });
    }
  }

  /* ── Portada: los bloques entran y el proyecto cruza el puente ─ */
  if (!calma.matches && "IntersectionObserver" in window) {
    const alLlegar = (x, parte, hacer) => new IntersectionObserver((l, o) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); hacer(); } }, { threshold: parte }).observe(x);
    $$("[data-entra]").forEach((x) => { x.classList.add("por-entrar"); alLlegar(x, .15, () => x.classList.remove("por-entrar")); });
  }
  // La escena se queda fija y los pasos van pasando por debajo: el puente avanza, y retrocede, con la página.
  const cruce = $("[data-cruce]"), lienzo = $("[data-cruce-lienzo]");
  if (cruce && !calma.matches && "IntersectionObserver" in window && window.EstorkiaPuente) {
    const escena = $(".cruce-escena", cruce), pasos = $$("[data-cruce-paso]", cruce);
    const barra = $(".barra-movil"); let puente = null, cerca = false;
    // El número, el título y el sello aparecen cuando el puente llega a cada paso.
    const alMover = (a) => { const n = Math.min(4, Math.floor(a * 4 + .08)); if (String(n) === cruce.dataset.paso) return; cruce.dataset.paso = n; pasos.forEach((p, i) => p.classList.toggle("activo", i === n - 1)); };
    const centro = (x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
    const seguir = () => {
      if (!cerca || !puente || calma.matches) return;
      // Un paso está «leído» cuando llega al centro del hueco que queda bajo la escena fija.
      const raya = (parseFloat(getComputedStyle(escena).top) + escena.offsetHeight + innerHeight - (barra ? barra.offsetHeight : 0)) / 2, a = centro(pasos[0]), z = centro(pasos[3]);
      puente.objetivo(Math.min(1.5, Math.max(-.5, .25 + .75 * (raya - a) / (z - a))));
    };
    new IntersectionObserver((l) => {
      cerca = l[l.length - 1].isIntersecting; if (!cerca) return;
      if (!puente) { cruce.classList.add("con-escena"); puente = window.EstorkiaPuente(lienzo, { marco: escena, alMover }); if (!puente) { cruce.classList.remove("con-escena"); return; } }
      seguir();
    }, { rootMargin: "300px" }).observe(cruce);
    addEventListener("scroll", seguir, { passive: true }); addEventListener("resize", seguir);
    calma.addEventListener("change", (e) => { if (e.matches && puente) { cruce.classList.remove("con-escena"); alMover(1); } });
  }

  /* ── Cuestionarios por pasos (el test y «¿Llego a tiempo?») ─ */
  // Las piezas de cada uno llevan su prefijo: data-test-form, data-llego-form…
  const cuestionario = (caja, prefijo, alTerminar) => {
    const de = (n) => $(`[data-${prefijo}-${n}]`, caja);
    caja.hidden = false;
    const form = de("form"), pasos = $$("fieldset", form), total = pasos.length, progreso = $(".test-progreso", caja);
    const error = de("error"), atras = de("atras"), siguiente = de("siguiente"), anuncio = de("anuncio"), resultado = de("resultado");
    let actual = 0;
    const ir = (i, foco = true) => {
      actual = i;
      pasos.forEach((p, j) => { p.hidden = j !== i; });
      error.hidden = true;
      atras.hidden = i === 0;
      siguiente.textContent = i === total - 1 ? "Ver el resultado" : "Siguiente";
      de("paso").textContent = `Pregunta ${i + 1} de ${total}`;
      de("barra").style.width = `${((i + 1) / total) * 100}%`;
      const legend = $("legend", pasos[i]);
      anuncio.textContent = `Pregunta ${i + 1} de ${total}: ${legend.textContent}`;
      if (foco) legend.focus();
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!$$("input", pasos[actual]).some((x) => x.checked)) {
        error.textContent = pasos[actual].querySelector("input[type=checkbox]") ? "Elige al menos una opción para seguir." : "Elige una opción para seguir.";
        error.hidden = false; $("input", pasos[actual]).focus(); return;
      }
      if (actual < total - 1) return ir(actual + 1);
      alTerminar(form, de);
      form.hidden = true; progreso.hidden = true; resultado.hidden = false;
      anuncio.textContent = "Resultado.";
      resultado.focus();
      document.dispatchEvent(new CustomEvent("estorkia:respuestas", { detail: prefijo }));
    });
    atras.addEventListener("click", () => ir(actual - 1));
    de("reiniciar").addEventListener("click", () => { form.reset(); resultado.hidden = true; form.hidden = false; progreso.hidden = false; ir(0); });
    ir(0, false);
  };
  const marcadas = (form, n) => $$(`input[name=${n}]:checked`, form);
  const textos = (form, n) => marcadas(form, n).map((x) => x.closest("label").textContent.trim());

  /* ── Test «¿Qué ayudas encajan contigo?» ────────────── */
  const cajaTest = $("[data-test-caja]");
  if (cajaTest) {
    const MAX_AYUDAS = 4;
    const hoy = new Date().toLocaleDateString("sv", { timeZone: "Europe/Madrid" });
    const crear = (etiqueta, clase, texto) => { const e = document.createElement(etiqueta); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
    let ayudas = [];
    try { ayudas = JSON.parse($("[data-test-ayudas-datos]").textContent); } catch (_) {}
    // «Todavía no lo sé» va sola: al marcarla se quitan las demás, y al revés.
    cajaTest.addEventListener("change", (e) => {
      if (e.target.name !== "planes" || !e.target.checked) return;
      const sola = e.target.dataset.sola !== undefined;
      $$("input[name=planes]:checked", cajaTest).forEach((x) => { if (x !== e.target && (sola || x.dataset.sola !== undefined)) x.checked = false; });
    });
    cuestionario(cajaTest, "test", (form, de) => {
      const lista = de("tipos"), listaAyudas = de("ayudas"), plantilla = $("[data-tipos-plantilla]");
      const enlazar = listaAyudas.dataset.base !== undefined; // la página de anuncios enseña los nombres sin enlaces
      const marcados = marcadas(form, "planes"), sector = marcadas(form, "sector")[0], zona = marcadas(form, "zona")[0];
      // Lo que quiere hacer (y «comercio» si se dedica a eso), en el territorio de su empresa, con el plazo aún vivo.
      const sinDecidir = marcados.some((x) => x.dataset.sola !== undefined);
      const necesidades = new Set(marcados.map((x) => x.value));
      if (sector && sector.dataset.necesidad) necesidades.add(sector.dataset.necesidad);
      const encajan = ayudas.filter((a) => necesidades.has(a.necesidad) && (!zona || a.territorios.includes(zona.value)) && (!a.cierre || a.cierre >= hoy)).slice(0, MAX_AYUDAS);
      listaAyudas.innerHTML = ""; lista.innerHTML = "";
      encajan.forEach((a) => {
        const li = crear("li"), caja = crear(enlazar ? "a" : "div");
        if (enlazar) caja.href = `${listaAyudas.dataset.base || "/convocatorias/"}#conv-${a.id}`;
        caja.append(crear("strong", "", a.nombre), crear("span", "", `${a.organismo} · ${a.estado}`));
        li.append(caja); listaAyudas.append(li);
      });
      // Si ahora no hay ninguna destacada para eso, los tipos de ayuda que podrían encajar.
      if (!encajan.length) {
        // Quien todavía no lo sabe ve todos los tipos.
        const tipos = sinDecidir ? $$("[data-tipo]", plantilla.content).map((li) => li.dataset.tipo) : [...new Set(marcados.map((x) => x.dataset.tipo))].slice(0, 3);
        tipos.forEach((t) => { const li = plantilla.content.querySelector(`[data-tipo="${t}"]`); if (li) lista.append(li.cloneNode(true)); });
      }
      listaAyudas.hidden = !encajan.length; lista.hidden = !!encajan.length;
      de("titulo").textContent = encajan.length
        ? (encajan.length === 1 ? "Esta ayuda podría encajar contigo" : `Estas ${encajan.length} ayudas podrían encajar contigo`)
        : sinDecidir ? "Estos son los tipos de ayuda que hay. Lo miramos contigo" : "Estos tipos de ayuda podrían encajar contigo";
      de("empezado").hidden = !$("[data-empezado]", form).checked;
      guardar("estorkia-test", {
        sector: textos(form, "sector")[0], planes: textos(form, "planes"), zona: textos(form, "zona")[0], inversion: textos(form, "inversion")[0],
        primerPlan: marcados[0] && marcados[0].dataset.formulario, cuando: textos(form, "cuando")[0],
      });
    });
  }

  /* ── «¿Llego a tiempo?» ─────────────────────────────── */
  const cajaLlego = $("[data-llego-caja]");
  if (cajaLlego) cuestionario(cajaLlego, "llego", (form) => {
    const que = marcadas(form, "llego_que")[0], cuando = marcadas(form, "llego_cuando")[0].value, hecho = marcadas(form, "llego_hecho")[0].value;
    // Gana lo más urgente: ya ha empezado, después menos de un mes.
    const caso = hecho === "si" ? "empezado" : cuando === "menos-un-mes" ? "pronto" : hecho === "no-lo-se" ? "duda" : "a-tiempo";
    $$("[data-caso]", cajaLlego).forEach((c) => { c.hidden = c.dataset.caso !== caso; });
    guardar("estorkia-llego", { que: textos(form, "llego_que")[0], cuando: textos(form, "llego_cuando")[0], hecho: textos(form, "llego_hecho")[0], plan: que.dataset.formulario || null });
  });

  /* ── Formularios ────────────────────────────────────── */
  const telefonoValido = (v) => {
    let n = v.replace(/[\s\-.()]/g, "");
    if (n.startsWith("+34")) n = n.slice(3); else if (n.startsWith("0034")) n = n.slice(4);
    return /^[6-9]\d{8}$/.test(n);
  };
  const codigoNuevo = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "").slice(0, 10).toUpperCase();

  // Respuestas del test y de «¿Llego a tiempo?» en los formularios (nunca en la dirección de la página).
  const precargar = () => {
    const t = leer("estorkia-test"), l = leer("estorkia-llego");
    if (!t && !l) return;
    const delTest = t ? [t.sector, t.planes && t.planes.join(", "), t.zona, t.inversion && `Inversión: ${t.inversion}`, t.cuando].filter(Boolean).join(" · ") : "";
    const deLlego = l ? `${l.que} · Empieza: ${l.cuando} · ¿Ha pagado, firmado o empezado?: ${l.hecho}` : "";
    $$("form [data-test]").forEach((c) => { c.value = delTest; });
    $$("form [data-que]").forEach((c) => { c.value = (t && t.primerPlan) || ""; });
    $$("form [data-llego]").forEach((c) => { c.value = deLlego; });
    $$('form[data-formulario="estudio"]').forEach((f) => {
      const plan = (t && t.primerPlan) || (l && l.plan);
      const sel = $("select", f); if (sel && !sel.value && plan) sel.value = plan;
      const aviso = $("[data-precargado]", f); if (!aviso) return; // el corto no pregunta nada que ya sepamos
      aviso.textContent = `Hemos añadido tus respuestas${t ? " del test" : ""}. Solo ${sel && !sel.value ? "falta decirnos qué quieres hacer y tus datos de contacto" : "faltan tus datos de contacto"}.`;
      aviso.hidden = false;
    });
  };
  precargar();
  document.addEventListener("estorkia:respuestas", precargar);

  // Qué le pasa a un campo: vacío (o sin marcar), teléfono o correo mal escritos.
  const estaMal = (c) => {
    if (c.type === "checkbox") return c.required && !c.checked;
    const v = c.value.trim();
    if (!v) return c.required;
    if (c.type === "tel") return !telefonoValido(v);
    if (c.type === "email") return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    return false;
  };
  const marcar = (c, mal) => {
    c.setAttribute("aria-invalid", String(mal));
    const err = document.getElementById(c.id + "-error"); if (err) err.hidden = !mal;
  };
  const validar = (form) => {
    let primero = null;
    $$("input[required],select[required],textarea[required],input[type=email]", form).filter((c) => !c.disabled).forEach((c) => {
      const mal = estaMal(c);
      marcar(c, mal);
      if (mal && !primero) primero = c;
    });
    if (primero) primero.focus();
    return !primero;
  };

  // Lo que llega por correo: en este orden, con nombres claros y sin los campos vacíos. «email» no se traduce: Formspree lo usa para que se pueda contestar.
  const PETICION = { estudio: "Estudio personalizado", "estudio-detalles": "Más datos de una petición anterior", avisame: "Avísame cuando abra una ayuda", novedades: "Novedades del calendario" };
  const QUE = { maquinaria: "Comprar maquinaria o equipos", contratar: "Contratar", digital: "Digitalizarse", energia: "Ahorrar energía o instalar renovables", producto: "Desarrollar un producto nuevo", negocio: "Empezar o ampliar el negocio", nolose: "Todavía no lo sabe" };
  const CORREO = [
    ["formulario", "Petición", (v) => PETICION[v] || v], ["empresa", "Empresa"], ["nombre", "Nombre"], ["telefono", "Teléfono"], ["email", "email"],
    ["que_quieres_hacer", "Qué quiere hacer", (v) => QUE[v] || v], ["ayuda_interes", "Ayuda que le interesa"], ["ayuda_nombre", "Ayuda que le interesa"],
    ["municipio", "Municipio"], ["mensaje", "Mensaje"], ["respuestas_test", "Respuestas del test"], ["llego_a_tiempo", "¿Llega a tiempo?"], ["consentimiento", "Acepta recibir avisos"],
    ["procedencia", "Viene de"], ["primera_pagina", "Entró por", (v) => (v === "/" ? "Portada" : v)],
    ["utm_source", "Campaña: origen"], ["utm_medium", "Campaña: medio"], ["utm_campaign", "Campaña: nombre"], ["utm_term", "Campaña: palabra"], ["utm_content", "Campaña: anuncio"],
    ["codigo", "Código"], ["ayuda_codigo", "Código de la ayuda"],
  ];
  const paraElCorreo = (form) => {
    const d = new FormData(form), sale = new FormData(), vistos = new Set(CORREO.map(([n]) => n));
    const pon = (n, v) => { if (String(v).trim()) sale.append(n, v); };
    const quien = [d.get("empresa"), d.get("nombre")].map((v) => (v || "").trim()).filter(Boolean).join(", ") || d.get("codigo");
    pon("_subject", (PETICION[d.get("formulario")] || "Nueva petición") + (quien ? `: ${quien}` : ""));
    CORREO.forEach(([n, titulo, cambia]) => { const v = d.get(n) || ""; pon(titulo, cambia && v ? cambia(v) : v); });
    d.forEach((v, n) => { if (!vistos.has(n) && n !== "_subject") pon(n, v); }); // nada se pierde si se añade un campo nuevo
    return sale;
  };

  $$("form[data-formulario]").forEach((form) => {
    form.noValidate = true;
    $$("input,select,textarea", form).forEach((c) => c.addEventListener("input", () => {
      if (c.getAttribute("aria-invalid") === "true" && !estaMal(c)) marcar(c, false);
    }));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.dataset.enviando) return;
      const fallo = $("[data-fallo]", form);
      fallo.hidden = true;
      if (!validar(form)) return;
      const tipo = form.dataset.formulario;
      if (tipo === "estudio") { const c = codigoNuevo(); $("[data-codigo]", form).value = c; guardar("estorkia-codigo", c); }
      const boton = $("button[type=submit]", form);
      form.dataset.enviando = "1"; boton.disabled = true; boton.setAttribute("aria-busy", "true");
      let ok = false;
      try {
        if (form.hasAttribute("data-simulado")) { await new Promise((r) => setTimeout(r, 500)); ok = true; } // vista previa y pruebas: no se envía nada
        else {
          const r = await fetch(form.action, { method: "POST", body: paraElCorreo(form), headers: { Accept: "application/json" } });
          ok = r.ok;
        }
      } catch (_) { ok = false; }
      delete form.dataset.enviando; boton.disabled = false; boton.removeAttribute("aria-busy");
      if (!ok) { fallo.hidden = false; return; }
      if (tipo === "estudio") { guardar("estorkia-enviado", leer("estorkia-codigo") || "1"); location.href = form.dataset.destino; return; }
      if (tipo === "avisame") medir("aviso_pedido", {}, ($("[name=ayuda_codigo]", form) || {}).value);
      const conf = form.parentElement.querySelector(`[data-confirmacion="${tipo}"]`);
      form.reset(); form.hidden = true;
      if (conf) { conf.hidden = false; conf.focus(); }
    });
  });

  /* ── Gracias: segundo formulario solo si hay código ─── */
  const detalles = $('form[data-formulario="estudio-detalles"]');
  if (detalles) {
    const codigo = leer("estorkia-codigo");
    const bloque = detalles.closest("[data-detalles]");
    if (codigo) { $("[data-codigo]", detalles).value = codigo; bloque.hidden = false; }
  }

  /* ── «¿Me encaja esta ayuda?»: el formulario corto, con la ayuda ya puesta ─ */
  const dialogoEncaje = $("#dialogo-encaje");
  if (dialogoEncaje && typeof dialogoEncaje.showModal === "function") {
    let origen = null;
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-encaje]"); if (!b) return;
      e.preventDefault(); origen = b;
      $("[data-encaje-nombre]", dialogoEncaje).textContent = b.dataset.encaje;
      $("[data-encaje-ayuda]", dialogoEncaje).value = b.dataset.encaje;
      dialogoEncaje.showModal(); $("[name=empresa]", dialogoEncaje).focus();
    });
    dialogoEncaje.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]") || e.target === dialogoEncaje) dialogoEncaje.close(); });
    dialogoEncaje.addEventListener("close", () => { if (origen) origen.focus(); });
  }

  /* ── «Avísame cuando abra»: un solo formulario para todas las ayudas ─ */
  const formAviso = $('form[data-formulario="avisame"]'), dialogoAviso = $("#dialogo-aviso");
  if (formAviso && dialogoAviso && typeof dialogoAviso.showModal === "function") {
    const cuerpo = formAviso.parentElement, conf = $("[data-confirmacion]", cuerpo), sel = $("select", formAviso);
    let origen = null;
    dialogoAviso.append(cuerpo); $("[data-seccion-aviso]").hidden = true;
    sel.disabled = true; sel.closest(".campo").hidden = true;
    $$("[data-cerrar]", cuerpo).forEach((b) => { b.hidden = false; });
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-avisame]"); if (!b) return;
      e.preventDefault(); origen = b;
      formAviso.reset(); formAviso.hidden = false; conf.hidden = true; $("[data-fallo]", formAviso).hidden = true;
      $$("[aria-invalid]", formAviso).forEach((c) => marcar(c, false));
      $("[name=ayuda_codigo]", formAviso).value = b.dataset.avisame;
      $("[name=ayuda_nombre]", formAviso).value = b.dataset.nombre;
      $$("[data-aviso-nombre]", cuerpo).forEach((x) => { x.textContent = `«${b.dataset.nombre}»`; });
      dialogoAviso.showModal(); $("[name=empresa]", formAviso).focus();
    });
    dialogoAviso.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]") || e.target === dialogoAviso) dialogoAviso.close(); });
    dialogoAviso.addEventListener("close", () => { if (origen) origen.focus(); });
  }

  /* ── Calendario: imprimir o guardar en PDF ──────────── */
  $$("[data-imprimir]").forEach((b) => { b.hidden = false; b.addEventListener("click", () => print()); });

  /* ── Noticias: filtro por ámbito (dentro de la página) ── */
  const filtroAmbito = $("[data-filtro-ambito]"), listaNoticias = $("[data-lista-noticias]");
  if (filtroAmbito && listaNoticias) {
    filtroAmbito.hidden = false;
    const aviso = $("[data-resultado-noticias]");
    $$("button", filtroAmbito).forEach((b) => b.addEventListener("click", () => {
      $$("button", filtroAmbito).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      let n = 0;
      $$(".noticia-fila", listaNoticias).forEach((f) => { const si = !b.dataset.ambito || f.dataset.ambito === b.dataset.ambito; f.hidden = !si; if (si) n++; });
      if (aviso) aviso.textContent = `${n} ${n === 1 ? "noticia" : "noticias"}${b.dataset.ambito ? " de " + b.textContent : ""}`;
    }));
  }
}
