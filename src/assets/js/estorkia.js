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
    const cerrarMenu = (foco) => {
      botonMenu.setAttribute("aria-expanded", "false"); menu.classList.remove("abierto");
      document.body.classList.remove("menu-abierto"); if (foco) botonMenu.focus();
    };
    botonMenu.addEventListener("click", () => {
      const abrir = botonMenu.getAttribute("aria-expanded") !== "true";
      if (!abrir) return cerrarMenu(false);
      botonMenu.setAttribute("aria-expanded", "true"); menu.classList.add("abierto");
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

  /* ── Portada: vídeo decorativo ──────────────────────── */
  const portada = $("[data-portada]");
  if (portada) {
    const video = $("[data-video]", portada), poster = $("[data-poster]", portada), control = $("[data-control-video]", portada);
    const movil = matchMedia("(max-width: 860px)").matches;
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
      video.addEventListener("playing", () => { video.classList.add("listo"); estado("pausar"); });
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

  /* ── Ayudas abiertas: días que quedan y filtros ─────── */
  const ayudas = $("[data-ayudas]");
  if (ayudas) {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dia = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
    const tarjetas = $$("[data-cierre]", ayudas);
    tarjetas.forEach((t) => {
      const n = Math.round((dia(t.dataset.cierre) - hoy) / 864e5), etiqueta = $("[data-dias]", t);
      if (n < 0) { t.remove(); return; }
      etiqueta.textContent = n === 0 ? "Último día" : n === 1 ? "Queda 1 día" : `Quedan ${n} días`;
      if (n > 30) etiqueta.classList.add("calma");
      etiqueta.hidden = false;
    });
    const filtros = $("[data-filtros]"), vacio = $("[data-ayudas-vacio]");
    if (filtros) {
      filtros.hidden = false;
      $$("button", filtros).forEach((b) => b.addEventListener("click", () => {
        $$("button", filtros).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        let vistas = 0;
        $$("[data-cierre]", ayudas).forEach((t) => { const si = b.dataset.f === "todas" || t.dataset.zona === b.dataset.f; t.hidden = !si; if (si) vistas++; });
        vacio.hidden = vistas > 0;
      }));
    }
    vacio.hidden = $$("[data-cierre]", ayudas).length > 0;
  }

  /* ── Test «¿Qué ayudas encajan contigo?» ────────────── */
  const caja = $("[data-test-caja]");
  if (caja) {
    caja.hidden = false;
    const form = $("[data-test-form]", caja), pasos = $$("fieldset", form), total = pasos.length;
    const barra = $("[data-test-barra]", caja), rotulo = $("[data-test-paso]", caja), anuncio = $("[data-test-anuncio]", caja);
    const error = $("[data-test-error]", caja), atras = $("[data-test-atras]", caja), siguiente = $("[data-test-siguiente]", caja);
    const resultado = $("[data-test-resultado]", caja), lista = $("[data-test-tipos]", caja);
    const plantilla = $("[data-tipos-plantilla]");
    let actual = 0;
    const ir = (i, foco = true) => {
      actual = i;
      pasos.forEach((p, j) => { p.hidden = j !== i; });
      error.hidden = true;
      atras.hidden = i === 0;
      siguiente.textContent = i === total - 1 ? "Ver el resultado" : "Siguiente";
      rotulo.textContent = `Pregunta ${i + 1} de ${total}`;
      barra.style.width = `${((i + 1) / total) * 100}%`;
      const legend = $("legend", pasos[i]);
      anuncio.textContent = `Pregunta ${i + 1} de ${total}: ${legend.textContent}`;
      if (foco) legend.focus();
    };
    const respondida = (p) => $$("input", p).some((x) => x.checked);
    const mostrarResultado = () => {
      const tipos = [...new Set($$("input[name=planes]:checked", form).map((x) => x.dataset.tipo))].slice(0, 3);
      lista.innerHTML = "";
      tipos.forEach((t) => { const li = plantilla.content.querySelector(`[data-tipo="${t}"]`); if (li) lista.append(li.cloneNode(true)); });
      const empezado = $("[data-empezado]", form).checked;
      $("[data-test-empezado]", caja).hidden = !empezado;
      const valores = (n) => $$(`input[name=${n}]:checked`, form).map((x) => x.closest("label").textContent.trim());
      const respuestas = {
        forma: valores("forma")[0], personas: valores("personas")[0], zona: valores("zona")[0],
        planes: valores("planes"), primerPlan: ($("input[name=planes]:checked", form) || {}).value, cuando: valores("cuando")[0],
      };
      guardar("estorkia-test", respuestas);
      form.hidden = true; $(".test-progreso", caja).hidden = true;
      resultado.hidden = false;
      anuncio.textContent = "Resultado del test.";
      resultado.focus();
      document.dispatchEvent(new CustomEvent("estorkia:test"));
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!respondida(pasos[actual])) {
        error.textContent = pasos[actual].querySelector("input[type=checkbox]") ? "Elige al menos una opción para seguir." : "Elige una opción para seguir.";
        error.hidden = false; $("input", pasos[actual]).focus(); return;
      }
      if (actual < total - 1) ir(actual + 1); else mostrarResultado();
    });
    atras.addEventListener("click", () => ir(actual - 1));
    $("[data-test-reiniciar]", caja).addEventListener("click", () => {
      form.reset(); resultado.hidden = true; form.hidden = false; $(".test-progreso", caja).hidden = false; ir(0);
    });
    ir(0, false);
  }

  /* ── Formularios ────────────────────────────────────── */
  const telefonoValido = (v) => {
    let n = v.replace(/[\s\-.()]/g, "");
    if (n.startsWith("+34")) n = n.slice(3); else if (n.startsWith("0034")) n = n.slice(4);
    return /^[6-9]\d{8}$/.test(n);
  };
  const codigoNuevo = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "").slice(0, 10).toUpperCase();

  // Respuestas del test en el formulario de estudio (nunca en la dirección de la página).
  const precargar = () => {
    const r = leer("estorkia-test");
    if (!r) return;
    $$('form[data-formulario="estudio"]').forEach((f) => {
      $("[data-test]", f).value = [r.forma, r.personas && `${r.personas} personas`, r.zona, r.planes && r.planes.join(", "), r.cuando].filter(Boolean).join(" · ");
      const sel = $("select", f); if (sel && !sel.value && r.primerPlan) sel.value = r.primerPlan;
      const aviso = $("[data-precargado]", f);
      aviso.textContent = "Hemos añadido tus respuestas del test. Solo faltan tu nombre y tu teléfono.";
      aviso.hidden = false;
    });
  };
  precargar();
  document.addEventListener("estorkia:test", precargar);

  const validar = (form) => {
    let primero = null;
    $$("input[required],select[required],textarea[required],input[type=email]", form).forEach((c) => {
      const err = document.getElementById(c.id + "-error");
      let mal = c.required && !c.value.trim();
      if (!mal && c.value.trim() && c.type === "tel") mal = !telefonoValido(c.value);
      if (!mal && c.value.trim() && c.type === "email") mal = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.value.trim());
      c.setAttribute("aria-invalid", String(mal));
      if (err) err.hidden = !mal;
      if (mal && !primero) primero = c;
    });
    if (primero) primero.focus();
    return !primero;
  };

  $$("form[data-formulario]").forEach((form) => {
    form.noValidate = true;
    $$("input,select,textarea", form).forEach((c) => c.addEventListener("input", () => {
      if (c.getAttribute("aria-invalid") === "true") {
        let bien = !c.required || !!c.value.trim(); if (bien && c.value.trim() && c.type === "tel") bien = telefonoValido(c.value);
        if (bien && c.value.trim() && c.type === "email") bien = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.value.trim());
        if (bien) { c.setAttribute("aria-invalid", "false"); const err = document.getElementById(c.id + "-error"); if (err) err.hidden = true; }
      }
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
        if (form.hasAttribute("data-simulado")) { await new Promise((r) => setTimeout(r, 500)); ok = true; } // vista previa: sin código de Formspree todavía
        else {
          const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
          ok = r.ok;
        }
      } catch (_) { ok = false; }
      delete form.dataset.enviando; boton.disabled = false; boton.removeAttribute("aria-busy");
      if (!ok) { fallo.hidden = false; return; }
      if (tipo === "estudio") { location.href = form.dataset.destino; return; }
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

  /* ── «Te llamamos»: diálogo ─────────────────────────── */
  const dialogo = $("#dialogo-llamada");
  if (dialogo && typeof dialogo.showModal === "function") {
    let origen = null;
    const reiniciar = () => {
      const f = $("form", dialogo), c = $("[data-confirmacion]", dialogo);
      if (c && !c.hidden) { c.hidden = true; f.hidden = false; }
    };
    $$("[data-llamada]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); origen = a; reiniciar();
      dialogo.showModal();
      const primero = $("input:not([type=hidden]):not([tabindex='-1'])", dialogo); if (primero) primero.focus();
    }));
    dialogo.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]") || e.target === dialogo) dialogo.close(); });
    dialogo.addEventListener("close", () => { if (origen) origen.focus(); });
  }

  /* ── Entradas suaves ────────────────────────────────── */
  if ("IntersectionObserver" in window && !calma.matches) {
    const obs = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("visto"); obs.unobserve(x.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".aparece").forEach((el) => obs.observe(el));
  }
}
