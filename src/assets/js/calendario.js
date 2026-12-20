/* Calendario de ayudas. Sin JavaScript: doce casillas que enlazan a doce secciones, una debajo de otra.
   Con JavaScript: plazos al día con la fecha de Vitoria, un único panel, dirección por mes (#enero…),
   filtros (los del listado de Convocatorias) y la cigüeña que vuela hasta el mes elegido.
   Las reglas están en calendario-logica.js: aquí no se repiten. */
import { hoyEnMadrid, estado, ayudasDelMes, mesInicial, MESES } from './calendario-logica.js';
import { TERRITORIOS, NECESIDADES } from './tablero-logica.js';
import { textoNumero, textoRecuento, textoVerMas, VISIBLES_POR_GRUPO } from './calendario-textos.js';

const raiz = document.querySelector('[data-calendario]');
if (raiz) {
  const $$ = (s, r = raiz) => [...r.querySelectorAll(s)];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const completo = raiz.dataset.modo === 'completo';
  const datos = JSON.parse(raiz.querySelector('[data-ayudas-calendario]').textContent);
  const anio = datos.anio, hoy = hoyEnMadrid();
  const [aHoy, mHoy] = hoy.split('-').map(Number);
  const casillas = $$('.casilla');
  const casilla = (m) => casillas[m - 1];
  const paneles = $$('[data-panel]');
  const cigüeña = raiz.querySelector('.cal-ciguena');
  const anuncio = raiz.querySelector('[data-cal-anuncio]');
  const mesDeHash = (h) => { const i = MESES.indexOf(decodeURIComponent(h.replace(/^#/, ''))); return i === -1 ? null : i + 1; };
  // Meses con alguna ayuda (sin filtros): si no hay ninguna, la casilla dice «En revisión».
  const conAyudas = new Set(datos.ayudas.flatMap((a) => a.meses));
  let filtro = { territorio: '', necesidad: '' };
  let elegido = null;
  const abiertos = new Set(); // grupos en los que se ha pulsado «Ver las … restantes»

  /* 1. Casillas: «Este mes», «Pasado» y número de ayudas */
  const ayudasMes = (m, f = filtro) => ayudasDelMes(datos, m, {
    hoy, territorio: f.territorio ? TERRITORIOS[f.territorio] : null, necesidad: f.necesidad || null, incluirBorradores: true,
  });
  const pintarCasillas = () => {
    casillas.forEach((li, i) => {
      const m = i + 1, actual = aHoy === anio && mHoy === m, pasado = aHoy > anio || (aHoy === anio && m < mHoy);
      li.classList.toggle('actual', actual);
      li.classList.toggle('pasado', pasado);
      const etiqueta = actual ? 'Este mes' : pasado ? 'Pasado' : '', num = textoNumero(ayudasMes(m).length, !conAyudas.has(m));
      li.querySelector('[data-etiqueta]').textContent = etiqueta;
      li.querySelector('[data-num]').textContent = num;
      // Lo que oye un lector de pantalla: «Enero, 13 ayudas, Este mes» (el número grande es decorativo).
      const a = li.querySelector('[data-casilla]');
      a.setAttribute('aria-label', [li.querySelector('.casilla-mes').textContent, num, etiqueta].filter(Boolean).join(', '));
    });
  };

  /* 2. Paneles: tarjetas al día, en el orden de la lógica, filtradas y con «Ver las … restantes» */
  const pintarPanel = (panel) => {
    const m = Number(panel.dataset.panel);
    const lista = ayudasMes(m), todas = ayudasMes(m, { territorio: '', necesidad: '' });
    const orden = new Map(lista.map((a, i) => [a.id, a]));
    let conPlazo = 0, previstas = 0;
    for (const grupo of $$('[data-grupo]', panel)) {
      const ul = grupo.querySelector('ul'), boton = grupo.querySelector('[data-ver-mas]');
      const items = $$(':scope > li', ul);
      const vivos = items.filter((li) => orden.has(li.dataset.id))
        .sort((x, y) => lista.indexOf(orden.get(x.dataset.id)) - lista.indexOf(orden.get(y.dataset.id)));
      for (const li of items) {
        const a = orden.get(li.dataset.id);
        li.hidden = !a;
        li.classList.toggle('cerrada', !estado(datos.ayudas.find((x) => x.id === li.dataset.id), hoy, anio));
        if (!a) continue;
        const p = li.querySelector('[data-estado]');
        p.className = `estado estado-${a.estado.clave}`;
        p.querySelector('use').setAttribute('href', `#estado-${a.estado.clave}`);
        p.querySelector('span').textContent = a.estado.texto;
      }
      vivos.forEach((li) => ul.append(li));
      const clave = `${m}-${grupo.dataset.grupo}`, abierto = abiertos.has(clave);
      vivos.forEach((li, i) => { li.hidden = !abierto && i >= VISIBLES_POR_GRUPO; });
      const resto = vivos.length - VISIBLES_POR_GRUPO;
      boton.hidden = abierto || resto <= 0;
      if (resto > 0) boton.textContent = textoVerMas(resto);
      grupo.hidden = vivos.length === 0;
      if (grupo.dataset.grupo === 'plazo') conPlazo = vivos.length; else previstas = vivos.length;
    }
    panel.querySelector('[data-recuento]').textContent = textoRecuento(conPlazo, previstas);
    panel.querySelector('[data-panel-revision]').hidden = todas.length > 0;
    panel.querySelector('[data-panel-filtro]').hidden = !(todas.length > 0 && lista.length === 0);
    panel.querySelector('[data-panel-cierre]').hidden = lista.length === 0;
    return lista.length;
  };

  /* 3. La cigüeña vuela en arco hasta la casilla elegida (solo transform; cambia de rumbo sin saltos) */
  let vuelo = null;
  const destino = (m) => {
    const li = casilla(m), w = cigüeña.getBoundingClientRect().width || 46, h = cigüeña.getBoundingClientRect().height || 66;
    return [li.offsetLeft + li.offsetWidth - w * 0.95, li.offsetTop - h * 0.8];
  };
  const posar = (m, animar) => {
    if (!cigüeña) return;
    cigüeña.removeAttribute('hidden');
    const [x1, y1] = destino(m), final = `translate(${x1}px, ${y1}px)`;
    if (!animar || calma.matches || !cigüeña.animate) { vuelo?.cancel(); vuelo = null; cigüeña.style.transform = final; return; }
    const actual = new DOMMatrixReadOnly(getComputedStyle(cigüeña).transform === 'none' ? undefined : getComputedStyle(cigüeña).transform);
    const x0 = actual.m41, y0 = actual.m42;
    vuelo?.cancel();
    cigüeña.style.transform = final;
    const distancia = Math.hypot(x1 - x0, y1 - y0);
    if (distancia < 1) return;
    const alto = Math.min(y0, y1) - Math.min(120, 40 + distancia * 0.25);
    vuelo = cigüeña.animate([
      { transform: `translate(${x0}px, ${y0}px)` },
      { transform: `translate(${(x0 + x1) / 2}px, ${alto}px) rotate(${x1 >= x0 ? -8 : 8}deg)`, offset: 0.5 },
      { transform: final },
    ], { duration: Math.min(600, 260 + distancia * 0.5), easing: 'cubic-bezier(.45,0,.25,1)' });
    vuelo.onfinish = () => { vuelo = null; };
  };

  /* 4. Elegir mes: un único panel, aria-current, dirección y foco */
  const cabecera = () => (document.querySelector('.cabecera')?.getBoundingClientRect().height || 0) + 16;
  const elegir = (m, { empujar = false, enfocar = false, animar = true, desplazar = false } = {}) => {
    elegido = m;
    if (completo) casillas.forEach((li, i) => {
      li.classList.toggle('elegida', i + 1 === m);
      const a = li.querySelector('a');
      if (i + 1 === m) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    posar(m, animar);
    if (!completo) return;
    let panel = null;
    for (const p of paneles) { const si = Number(p.dataset.panel) === m; p.hidden = !si; if (si) panel = p; }
    pintarPanel(panel);
    if (empujar && location.hash !== `#${MESES[m - 1]}`) history.pushState({ mes: m }, '', `#${MESES[m - 1]}`);
    if (enfocar || desplazar) {
      const y = panel.getBoundingClientRect().top + scrollY - cabecera();
      scrollTo({ top: y, behavior: calma.matches || !enfocar ? 'auto' : 'smooth' });
    }
    if (enfocar) panel.querySelector('h3').focus({ preventScroll: true });
  };

  const anunciar = () => {
    if (!anuncio || !elegido) return;
    const partes = [filtro.territorio && TERRITORIOS[filtro.territorio], filtro.necesidad && NECESIDADES[filtro.necesidad]].filter(Boolean);
    const n = ayudasMes(elegido).length;
    anuncio.textContent = `Calendario${partes.length ? ` con el filtro ${partes.join(' · ')}` : ''}: ${MESES[elegido - 1]}, ${textoNumero(n)}.`;
  };

  /* 5. Arranque */
  pintarCasillas();
  if (completo) {
    paneles.forEach((p) => { if (Number(p.dataset.panel) !== elegido) pintarPanel(p); });
    raiz.addEventListener('click', (e) => {
      const enlace = e.target.closest('[data-casilla], [data-ir-mes]');
      if (enlace && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const m = enlace.dataset.irMes ? Number(enlace.dataset.irMes) : MESES.indexOf(enlace.dataset.casilla) + 1;
        e.preventDefault();
        elegir(m, { empujar: true, enfocar: true });
        anunciar();
        return;
      }
      const verMas = e.target.closest('[data-ver-mas]');
      if (verMas) {
        const grupo = verMas.closest('[data-grupo]'), panel = verMas.closest('[data-panel]');
        abiertos.add(`${panel.dataset.panel}-${grupo.dataset.grupo}`);
        pintarPanel(panel);
        $$(':scope ul > li:not([hidden])', grupo)[VISIBLES_POR_GRUPO]?.querySelector('summary')?.focus();
        return;
      }
      if (e.target.closest('[data-cal-quitar]')) { e.preventDefault(); document.dispatchEvent(new CustomEvent('estorkia:quitar-filtros')); }
    });
    addEventListener('popstate', () => { const m = mesDeHash(location.hash); if (m) elegir(m); });
    addEventListener('hashchange', () => { const m = mesDeHash(location.hash); if (m && m !== elegido) elegir(m, { desplazar: true }); });
    // Filtros del listado: los mismos para el calendario.
    document.addEventListener('estorkia:filtros', (e) => {
      filtro = { territorio: e.detail.territorio || '', necesidad: e.detail.necesidad || '' };
      pintarCasillas();
      if (elegido) pintarPanel(paneles[elegido - 1]);
      anunciar();
    });
    // Imprimir: todos los meses, todas las tarjetas, con su información.
    addEventListener('beforeprint', () => $$('.mas-info').forEach((d) => { d.dataset.antes = d.open ? '1' : ''; d.open = true; }));
    addEventListener('afterprint', () => $$('.mas-info').forEach((d) => { d.open = d.dataset.antes === '1'; }));
  }
  const desdeHash = completo ? mesDeHash(location.hash) : null;
  elegir(desdeHash || mesInicial(hoy, anio), { animar: false, desplazar: !!desdeHash });
  raiz.classList.add('cal-listo');
  new ResizeObserver(() => elegido && posar(elegido, false)).observe(raiz.querySelector('.cal-rejilla'));

  // Entrada en orden, al llegar a la vista.
  if (!calma.matches && 'IntersectionObserver' in window) {
    const rejilla = raiz.querySelector('.cal-rejilla');
    if (rejilla.getBoundingClientRect().top > innerHeight) {
      raiz.classList.add('anima');
      const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { raiz.classList.add('visto'); io.disconnect(); } }, { threshold: 0.15 });
      io.observe(rejilla);
    }
  }
}
