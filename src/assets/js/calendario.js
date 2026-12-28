/* Calendario de subvenciones (Convocatorias). Sin JavaScript: las doce hojas, una debajo de otra.
   Con JavaScript: plazos, «hoy» y días señalados al día con la fecha de Vitoria; una sola hoja a la vista;
   dirección por mes (#enero…); los filtros del listado; y la hoja se pasa hacia arriba al cambiar de mes.
   Las reglas están en calendario-logica.js: aquí no se repiten. */
import { hoyEnMadrid, estado, ayudasDelMes, fechasDelMes, mesInicial, franjaDelMes, MESES } from './calendario-logica.js';
import { TERRITORIOS, NECESIDADES } from './tablero-logica.js';
import { textoNumero, textoRecuento, textoVerMas, VISIBLES_POR_GRUPO } from './calendario-textos.js';

const raiz = document.querySelector('[data-calendario]');
if (raiz) {
  const $$ = (s, r = raiz) => [...r.querySelectorAll(s)];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const datos = JSON.parse(raiz.querySelector('[data-ayudas-calendario]').textContent);
  const anio = datos.anio, hoy = hoyEnMadrid();
  const paneles = $$('[data-panel]');
  const anuncio = raiz.querySelector('[data-cal-anuncio]');
  // El mes de una dirección: «#junio» o cualquier ancla que esté dentro de una hoja («#c-junio-…»).
  const mesDeHash = (h) => {
    const id = decodeURIComponent(h.replace(/^#/, '')), i = MESES.indexOf(id);
    if (i !== -1) return i + 1;
    const panel = id && document.getElementById(id)?.closest('[data-panel]');
    return panel ? Number(panel.dataset.panel) : null;
  };
  const nombreMes = (m) => MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1);
  let filtro = { territorio: '', necesidad: '' };
  let elegido = null;
  const abiertos = new Set(); // meses en los que se ha pulsado «Ver las … restantes»

  const opciones = (f = filtro) => ({
    hoy, territorio: f.territorio ? TERRITORIOS[f.territorio] : null, necesidad: f.necesidad || null, incluirBorradores: true,
  });
  const ayudasMes = (m, f = filtro) => ayudasDelMes(datos, m, opciones(f));
  const destacadas = new Set(datos.ayudas.filter((a) => a.destacada).map((a) => a.id));

  /* 1. Días de la hoja: hoy, aperturas y últimos días (con los filtros) */
  const crear = (etiqueta, clase, texto) => { const e = document.createElement(etiqueta); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
  const pintarDias = (panel, m, ids) => {
    const fechas = fechasDelMes(datos, m, opciones());
    // A su tarjeta del mes; si no la tiene, a la del listado (solo destacadas) o, si no, al listado.
    const ancla = (e) => `#${ids.has(e.id) ? `c-${MESES[m - 1]}-${e.id}` : destacadas.has(e.id) ? `conv-${e.id}` : 'tablero'}`;
    const tipo = (e) => crear('span', 'ev-tipo', e.clase === 'abre' ? 'Abre' : 'Último día');
    // Lista de fechas (la que se ve en el móvil, donde los días solo llevan una marca de color).
    const agenda = panel.querySelector('[data-agenda]'), lista = agenda.querySelector('ul');
    lista.replaceChildren(...Object.keys(fechas).sort().flatMap((f) => fechas[f].map((e) => {
      const li = crear('li', `ev-${e.clase}`), a = crear('a');
      a.href = ancla(e);
      a.append(crear('span', 'agenda-fecha', `${Number(f.slice(8))} ${MESES[m - 1].slice(0, 3)}`), tipo(e), crear('span', 'ev-nombre', e.nombre));
      li.append(a);
      return li;
    })));
    agenda.hidden = !lista.children.length;
    for (const td of $$('td[data-fecha]', panel)) {
      const f = td.dataset.fecha, esHoy = f === hoy, eventos = fechas[f] || [];
      td.classList.toggle('hoy', esHoy);
      if (esHoy) td.setAttribute('aria-current', 'date'); else td.removeAttribute('aria-current');
      td.querySelector('.dia-hoy')?.remove();
      if (esHoy) td.querySelector('.dia-num').after(crear('span', 'dia-hoy', 'Hoy'));
      td.querySelector('.dia-eventos')?.remove();
      td.classList.toggle('tiene-abre', eventos.some((e) => e.clase === 'abre'));
      td.classList.toggle('tiene-cierra', eventos.some((e) => e.clase === 'cierra'));
      if (!eventos.length) continue;
      const ul = crear('ul', 'dia-eventos');
      for (const e of eventos) {
        const li = crear('li', `ev ev-${e.clase}`), a = crear('a');
        a.href = ancla(e);
        a.append(tipo(e), ' ', crear('span', 'ev-nombre', e.nombre));
        li.append(a); ul.append(li);
      }
      td.append(ul);
    }
  };

  /* 2. Hoja y explicación: tarjetas al día, en el orden de la lógica, filtradas */
  const pintarPanel = (panel) => {
    const m = Number(panel.dataset.panel);
    const lista = ayudasMes(m), todas = ayudasMes(m, { territorio: '', necesidad: '' });
    const porId = new Map(lista.map((a) => [a.id, a]));
    pintarDias(panel, m, new Set(porId.keys()));
    let conPlazo = 0, previstas = 0;
    for (const grupo of $$('[data-grupo]', panel)) {
      const ul = grupo.querySelector('ul'), boton = grupo.querySelector('[data-ver-mas]');
      const items = $$(':scope > li', ul);
      const vivos = items.filter((li) => porId.has(li.dataset.id))
        .sort((x, y) => lista.indexOf(porId.get(x.dataset.id)) - lista.indexOf(porId.get(y.dataset.id)));
      for (const li of items) {
        const a = porId.get(li.dataset.id);
        li.hidden = !a;
        li.classList.toggle('cerrada', !estado(datos.ayudas.find((x) => x.id === li.dataset.id), hoy, anio));
        if (!a) continue;
        const p = li.querySelector('[data-estado]');
        p.className = `estado estado-${a.estado.clave}`;
        p.querySelector('use').setAttribute('href', `#estado-${a.estado.clave}`);
        p.querySelector('span').textContent = a.estado.texto;
      }
      vivos.forEach((li) => ul.append(li));
      if (boton) {
        const abierto = abiertos.has(m);
        vivos.forEach((li, i) => { li.hidden = !abierto && i >= VISIBLES_POR_GRUPO; });
        const resto = vivos.length - VISIBLES_POR_GRUPO;
        boton.hidden = abierto || resto <= 0;
        if (resto > 0) boton.textContent = textoVerMas(resto);
      }
      grupo.hidden = vivos.length === 0;
      if (grupo.dataset.grupo === 'plazo') conPlazo = vivos.length; else previstas = vivos.length;
    }
    // Franja «Se esperan»: solo las destacadas, como mucho seis, en el orden del grupo de abajo.
    // Con un filtro puede entrar una destacada que no venía en la página: se crea su enlace.
    const franja = panel.querySelector('[data-esperan]'), chips = franja.querySelector('ul');
    const esperadas = franjaDelMes(lista);
    for (const li of $$(':scope > li', chips)) li.hidden = !esperadas.some((a) => a.id === li.dataset.id);
    esperadas.forEach((a) => {
      let li = chips.querySelector(`[data-id="${CSS.escape(a.id)}"]`);
      if (!li) {
        li = document.createElement('li'); li.dataset.id = a.id;
        const en = document.createElement('a'); en.href = `#c-${panel.id}-${a.id}`; en.textContent = a.nombre;
        li.append(en);
      }
      chips.append(li);
    });
    franja.hidden = esperadas.length === 0;
    panel.querySelector('[data-recuento]').textContent = textoRecuento(conPlazo, previstas);
    panel.querySelector('[data-panel-revision]').hidden = todas.length > 0;
    panel.querySelector('[data-panel-filtro]').hidden = !(todas.length > 0 && lista.length === 0);
    panel.querySelector('[data-panel-cierre]').hidden = lista.length === 0;
    return lista.length;
  };

  /* 3. Pasar la hoja: hacia arriba al ir adelante; al volver, la hoja anterior baja desde arriba */
  let pasando = null;
  const pasar = (viejo, nuevo, adelante) => {
    pasando?.finish?.();
    if (!viejo || viejo === nuevo || calma.matches || !nuevo.animate) return;
    const hojaNueva = nuevo.querySelector('[data-hoja]');
    // La hoja es papel: sube opaca y solo se desvanece al final, cuando ya está casi de canto.
    const plana = { transform: 'perspective(2200px) rotateX(0deg) translateY(0)', opacity: 1 };
    const casi = { transform: 'perspective(2200px) rotateX(62deg) translateY(-4%)', opacity: 1, offset: 0.75 };
    const levantada = { transform: 'perspective(2200px) rotateX(84deg) translateY(-6%)', opacity: 0 };
    const opcionesAnim = { duration: 400, easing: 'cubic-bezier(.45,0,.2,1)' };
    if (adelante) {
      const copia = viejo.querySelector('[data-hoja]').cloneNode(true);
      copia.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      copia.setAttribute('aria-hidden', 'true');
      copia.inert = true;
      copia.classList.add('hoja-copia');
      // Fuera del mes, para que nada de lo que busca en la hoja nueva encuentre la copia.
      copia.style.top = `${nuevo.offsetTop}px`;
      nuevo.parentElement.append(copia);
      pasando = copia.animate([plana, casi, levantada], opcionesAnim);
      pasando.onfinish = pasando.oncancel = () => copia.remove();
    } else {
      pasando = hojaNueva.animate([levantada, { ...casi, offset: 0.25 }, plana], opcionesAnim);
    }
  };

  /* 4. Elegir mes: una sola hoja, dirección, foco y anuncio */
  const cabecera = () => (document.querySelector('.cabecera')?.getBoundingClientRect().height || 0) + 16;
  const elegir = (m, { empujar = false, enfocar = false, animar = true, desplazar = false } = {}) => {
    const viejo = elegido ? paneles[elegido - 1] : null, nuevo = paneles[m - 1];
    const adelante = !elegido || m > elegido;
    elegido = m;
    for (const p of paneles) p.hidden = p !== nuevo;
    pintarPanel(nuevo);
    if (animar) pasar(viejo, nuevo, adelante);
    if (empujar && location.hash !== `#${MESES[m - 1]}`) history.pushState({ mes: m }, '', `#${MESES[m - 1]}`);
    const arriba = nuevo.getBoundingClientRect().top;
    if (desplazar || (enfocar && (arriba < cabecera() || arriba > innerHeight * 0.6))) {
      scrollTo({ top: arriba + scrollY - cabecera(), behavior: calma.matches || !enfocar ? 'auto' : 'smooth' });
    }
    if (enfocar) nuevo.querySelector('h3').focus({ preventScroll: true });
  };

  const anunciar = () => {
    if (!anuncio || !elegido) return;
    const partes = [filtro.territorio && TERRITORIOS[filtro.territorio], filtro.necesidad && NECESIDADES[filtro.necesidad]].filter(Boolean);
    anuncio.textContent = `${nombreMes(elegido)} de ${anio}${partes.length ? `, con el filtro ${partes.join(' · ')}` : ''}: ${textoNumero(ayudasMes(elegido).length)}.`;
  };

  // Enseña la tarjeta de una ayuda del mes elegido (aunque estuviera tras «Ver más») y abre su información.
  const mostrarAyuda = (id) => {
    const destino = id && document.getElementById(id)?.closest('li');
    if (!destino || !destino.closest('[data-panel]')) return null;
    if (destino.hidden) { abiertos.add(elegido); pintarPanel(paneles[elegido - 1]); }
    destino.querySelector('.mas-info')?.setAttribute('open', '');
    return destino.hidden ? null : destino;
  };

  /* 5. Arranque */
  paneles.forEach((p) => pintarPanel(p));
  raiz.addEventListener('click', (e) => {
    const enlace = e.target.closest('[data-ir-mes]');
    if (enlace && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      elegir(Number(enlace.dataset.irMes), { empujar: true, enfocar: true });
      window.medir?.('calendario_mes', { mes: MESES[elegido - 1] });
      anunciar();
      return;
    }
    const verMas = e.target.closest('[data-ver-mas]');
    if (verMas) {
      const panel = verMas.closest('[data-panel]');
      abiertos.add(Number(panel.dataset.panel));
      pintarPanel(panel);
      $$(':scope ul > li:not([hidden])', verMas.closest('[data-grupo]'))[VISIBLES_POR_GRUPO]?.querySelector('summary')?.focus();
      return;
    }
    // Un nombre de la franja o de un día abre su «Más información» al llegar.
    const ancla = e.target.closest('.hoja-esperan a, .dia-eventos a, .agenda a');
    if (ancla) { mostrarAyuda(ancla.hash.slice(1)); return; }
    if (e.target.closest('[data-cal-quitar]')) { e.preventDefault(); document.dispatchEvent(new CustomEvent('estorkia:quitar-filtros')); }
  });
  addEventListener('popstate', () => { const m = mesDeHash(location.hash); if (m && m !== elegido) elegir(m); });
  addEventListener('hashchange', () => {
    const m = mesDeHash(location.hash);
    if (!m || m === elegido) return;
    const esMes = MESES.includes(decodeURIComponent(location.hash.slice(1)));
    elegir(m, { desplazar: esMes });
    if (!esMes) mostrarAyuda(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  });
  // Filtros del listado: los mismos para el calendario.
  document.addEventListener('estorkia:filtros', (e) => {
    filtro = { territorio: e.detail.territorio || '', necesidad: e.detail.necesidad || '' };
    paneles.forEach((p) => pintarPanel(p));
    anunciar();
  });
  // Imprimir: todos los meses, todas las tarjetas, con su información.
  addEventListener('beforeprint', () => $$('.mas-info').forEach((d) => { d.dataset.antes = d.open ? '1' : ''; d.open = true; }));
  addEventListener('afterprint', () => $$('.mas-info').forEach((d) => { d.open = d.dataset.antes === '1'; }));

  const desdeHash = mesDeHash(location.hash);
  const esMes = desdeHash && MESES.includes(decodeURIComponent(location.hash.slice(1)));
  elegir(desdeHash || mesInicial(hoy, anio), { animar: false, desplazar: !!esMes });
  // Enlace directo a una ayuda de una hoja: se abre su mes y se llega a ella.
  if (desdeHash && !esMes) mostrarAyuda(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  raiz.classList.add('cal-listo');
}
