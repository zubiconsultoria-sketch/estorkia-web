/* Estorkia · punto de entrada: monta los módulos de interfaz y, si la página tiene escenas y se permite el
   movimiento, el motor (GSAP + ScrollTrigger + Lenis) y cada escena al acercarse a ella.
   type="module": diferido, no bloquea el pintado. No exporta nada. */
import * as intro from './ui/intro.js';
import * as cabecera from './ui/cabecera.js';
import * as menu from './ui/menu.js';
import * as puentes from './ui/puentes.js';
import * as seguimiento from './ui/seguimiento.js';
import * as buscador from './ui/buscador.js';
import * as formulario from './ui/formulario.js';
import * as anio from './ui/anio.js';
import { reduced, onChange } from './motion/preferencias.js';

// El orden es el que tenía site.js
for (const m of [cabecera, intro, menu, puentes, seguimiento, buscador, formulario, anio]) m.init();

/* ── motor de movimiento ──────────────────────────────────────────────────────
   Contrato de escena (js/scenes/<nombre>.js, listado en scenes/indice.js, que genera build.py):
     export default function mount(root, { gsap, ScrollTrigger, mobile }) { …; return () => { limpieza } }
   ctx.mobile es una foto en el momento de montar: para cambios de punto de corte, la escena usa gsap.matchMedia.
   La clase html.motion-on solo está mientras el motor está montado: el CSS no oculta nada sin ella.
   Con «reducir movimiento» no se importa nada de esto ni se pide nada de vendor/. */
const roots = [...document.querySelectorAll('[data-scene]')];
const html = document.documentElement;
let engine = null; // { gsap, ScrollTrigger, lenis, io, cleanups } mientras está montado
let run = 0;       // cada arranque o parada invalida lo que siga pendiente del anterior

async function start() {
  if (!roots.length || engine || reduced) return;
  const id = ++run;
  try {
    const [{ loadMotion }, { loadLenis, startLenis }, { default: scenes }] = await Promise.all([
      import('./motion/cargar.js'), import('./motion/scroll.js'), import('./scenes/indice.js')]);
    const [{ gsap, ScrollTrigger }] = await Promise.all([loadMotion(), loadLenis().catch((err) => { if (err.name === 'AbortError') throw err; })]); // sin Lenis: scroll nativo
    if (id !== run || reduced) return;
    const e = engine = { gsap, ScrollTrigger, lenis: startLenis(gsap, ScrollTrigger), cleanups: [] };
    html.classList.add('motion-on');
    // cada escena se monta cuando está a una pantalla de distancia
    e.io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { e.io.unobserve(en.target); registerScene(e, en.target, scenes); }
    }, { rootMargin: '100% 0px' });
    roots.forEach((r) => e.io.observe(r));
  } catch (err) {
    // sin red o vendor/ bloqueado (o cancelado por «reducir movimiento»): la página ya está completa sin movimiento
    if (err.name !== 'AbortError') console.warn('Estorkia: sin movimiento.', err);
  }
}

async function registerScene(e, root, scenes) {
  const name = root.dataset.scene;
  try {
    if (!Object.hasOwn(scenes, name)) throw new Error(`escena desconocida: ${name}`);
    const { default: mount } = await scenes[name]();
    if (engine !== e) return; // se desmontó mientras llegaba el módulo
    const cleanup = mount(root, { gsap: e.gsap, ScrollTrigger: e.ScrollTrigger, mobile: matchMedia('(max-width: 900px)').matches });
    if (typeof cleanup === 'function') e.cleanups.push(cleanup);
    refresh(e);
  } catch (err) {
    console.warn(`Estorkia: la escena «${name}» no se ha montado.`, err);
  }
}

// Una escena con pin cambia la altura de la página: se recalculan todas las posiciones (una vez por fotograma)
function refresh(e) {
  cancelAnimationFrame(e.raf);
  e.raf = requestAnimationFrame(() => engine === e && e.ScrollTrigger.refresh());
}

function stop() {
  run++;
  const e = engine;
  if (!e) return;
  engine = null;
  cancelAnimationFrame(e.raf);
  e.io.disconnect();
  for (const c of e.cleanups.reverse()) { try { c(); } catch (err) { console.warn(err); } }
  e.ScrollTrigger.killAll();
  e.lenis?.destroy();
  html.classList.remove('motion-on');
}

onChange((r) => (r ? stop() : start()));
start();
