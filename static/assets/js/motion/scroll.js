/* Estorkia · scroll suave con Lenis, solo con rueda de ratón: en táctil (puntero grueso) se queda el scroll nativo.
   lenis.css se añade solo cuando Lenis arranca y se retira al destruirlo. */
import { reduced } from './preferencias.js';
import { LENIS, afterLoad, loadScript } from './cargar.js';

const wanted = () => !reduced && !matchMedia('(pointer: coarse)').matches;

/** Descarga lenis.min.js si se va a usar (después de «load», como GSAP). */
export function loadLenis() {
  return wanted() ? afterLoad().then(() => loadScript(new URL('lenis.min.js', LENIS))) : Promise.resolve();
}

/** Arranca Lenis sincronizado con ScrollTrigger y con el reloj de GSAP. null si no procede. */
export function startLenis(gsap, ScrollTrigger) {
  if (!wanted() || typeof window.Lenis !== 'function') return null;
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('lenis.css', LENIS).href });
  document.head.append(css);
  const lenis = new window.Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t) => lenis.raf(t * 1000); // el ticker de GSAP da segundos; Lenis espera milisegundos
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  // destroy() deja todo como estaba: sin el tic de GSAP, sin lenis.css y con el lagSmoothing por defecto
  const destroy = lenis.destroy.bind(lenis);
  lenis.destroy = () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); css.remove(); destroy(); };
  return lenis;
}
