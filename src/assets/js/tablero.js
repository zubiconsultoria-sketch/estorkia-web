/* Tablero de convocatorias: recalcula los plazos con la fecha de hoy en Vitoria y filtra.
   Sin JavaScript se ve la lista tal como se construyó, sin filtros. */
import { hoyEnMadrid, estado } from './calendario-logica.js';
import { comparar, TERRITORIOS, NECESIDADES } from './tablero-logica.js';

const lista = document.querySelector('[data-tablero]');
if (lista) {
  const $ = (s) => document.querySelector(s);
  const anio = Number(lista.dataset.anio);
  const hoy = hoyEnMadrid();
  const form = $('[data-filtros-tablero]'), resultado = $('[data-resultado]');
  const sinResultados = $('[data-sin-resultados]'), vacioTotal = $('[data-vacio-total]');

  // 1. Plazos al día: fuera lo que ya ha cerrado, textos e iconos según hoy, y orden de nuevo.
  const vivas = [];
  for (const li of [...lista.children]) {
    const d = li.dataset;
    const a = { tipo: d.tipo, apertura: d.apertura ?? null, cierre: d.cierre ?? null, hasta_agotar: 'hastaAgotar' in d,
      meses: d.meses ? d.meses.split(',').map(Number) : [], nombre: li.querySelector('.titulo-ayuda').textContent };
    a.estado = estado(a, hoy, anio);
    if (!a.estado) { li.remove(); continue; }
    const p = li.querySelector('[data-estado]');
    p.className = `estado estado-${a.estado.clave}`;
    p.querySelector('use').setAttribute('href', `#estado-${a.estado.clave}`);
    p.querySelector('span').textContent = a.estado.texto;
    vivas.push({ li, a, territorios: d.territorios.split(' '), necesidad: d.necesidad });
  }
  vivas.sort((x, y) => comparar(x.a, y.a)).forEach(({ li }) => lista.append(li));

  // 2. Filtros, guardados en la dirección para poder compartirlos y volver atrás.
  const leerDireccion = () => {
    const q = new URLSearchParams(location.search);
    const t = q.get('territorio'), n = q.get('necesidad');
    return { territorio: t in TERRITORIOS ? t : '', necesidad: n in NECESIDADES ? n : '' };
  };
  const ponerControles = ({ territorio, necesidad }) => {
    form.querySelector(`input[name=territorio][value="${territorio}"]`).checked = true;
    form.querySelector('select[name=necesidad]').value = necesidad;
  };
  // Filtran al momento: no es un formulario que se envía, sino un grupo de controles.
  const leerControles = () => ({ territorio: form.querySelector('input[name=territorio]:checked').value, necesidad: form.querySelector('select[name=necesidad]').value });
  const plural = (n) => `${n} ${n === 1 ? 'convocatoria' : 'convocatorias'}`;

  const aplicar = ({ territorio, necesidad }) => {
    let n = 0;
    for (const v of vivas) {
      const si = (!territorio || v.territorios.includes(territorio)) && (!necesidad || v.necesidad === necesidad);
      v.li.hidden = !si; if (si) n++;
    }
    const filtrado = territorio || necesidad;
    const detalle = [territorio && TERRITORIOS[territorio], necesidad && NECESIDADES[necesidad]].filter(Boolean).join(' · ');
    resultado.textContent = !vivas.length ? '' : filtrado ? `${plural(n)} con el filtro ${detalle}` : plural(n);
    resultado.hidden = !vivas.length;
    lista.hidden = n === 0;
    if (sinResultados) sinResultados.hidden = !(vivas.length && n === 0);
    if (vacioTotal) vacioTotal.hidden = vivas.length > 0;
    if (form) form.hidden = vivas.length === 0;
    // El calendario de la misma página usa los mismos filtros.
    document.dispatchEvent(new CustomEvent('estorkia:filtros', { detail: { territorio, necesidad } }));
  };
  // El territorio elegido se recuerda para la próxima visita.
  const CLAVE = 'estorkia-territorio';
  const recordar = (t) => { try { if (t) localStorage.setItem(CLAVE, t); else localStorage.removeItem(CLAVE); } catch (_) {} };
  const recordado = () => { try { const t = localStorage.getItem(CLAVE); return t in TERRITORIOS ? t : ''; } catch (_) { return ''; } };

  if (form && vivas.length) {
    const cambiar = () => {
      const f = leerControles(), q = new URLSearchParams();
      if (f.territorio) q.set('territorio', f.territorio);
      if (f.necesidad) q.set('necesidad', f.necesidad);
      const nueva = location.pathname + (q.size ? `?${q}` : '') + location.hash;
      if (nueva !== location.pathname + location.search + location.hash) history.pushState(f, '', nueva);
      recordar(f.territorio);
      aplicar(f);
    };
    form.addEventListener('change', cambiar);
    addEventListener('popstate', () => { const f = leerDireccion(); ponerControles(f); aplicar(f); });
    const quitar = () => {
      ponerControles({ territorio: '', necesidad: '' });
      cambiar();
      form.querySelector('input[name=territorio]').focus();
    };
    document.querySelector('[data-quitar-filtros]')?.addEventListener('click', (e) => { e.preventDefault(); quitar(); });
    document.addEventListener('estorkia:quitar-filtros', quitar);
    const inicial = leerDireccion();
    if (!new URLSearchParams(location.search).has('territorio')) inicial.territorio = recordado();
    ponerControles(inicial);
    aplicar(inicial);
  } else {
    aplicar({ territorio: '', necesidad: '' });
  }
  // Hasta aquí el CSS reservaba el hueco de los filtros para que nada salte al aparecer.
  document.documentElement.classList.add('tablero-listo');
}
