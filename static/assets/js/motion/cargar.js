/* Estorkia · carga diferida de GSAP (auto-alojado en vendor/, UMD) después de «load» y en un momento ocioso.
   Nunca se llama con «reducir movimiento»: main.js lo importa solo si hay escenas y se permite el movimiento.
   Ritmo: en las escenas con scrub se usa ease: 'none'; las microinteracciones con GSAP usan 'power3.out'
   (lo más parecido a la curva de marca cubic-bezier(.16,1,.3,1), que se usa en CSS). */
const VENDOR = new URL('../../vendor/', import.meta.url);
export const GSAP = new URL('gsap-3.15.1/', VENDOR);
export const LENIS = new URL('lenis-1.3.27/', VENDOR);

const scripts = new Map();

/** Inserta un <script> clásico. Con async = false los scripts se ejecutan en el orden de inserción
    aunque se descarguen a la vez. Si falla, se olvida para poder reintentarlo más tarde. */
export function loadScript(src) {
  src = String(src);
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = () => resolve();
      s.onerror = () => { scripts.delete(src); s.remove(); reject(new Error(`No se pudo cargar ${src}`)); };
      document.head.append(s);
    }));
  }
  return scripts.get(src);
}

let idle;
/** Se resuelve después de «load», en el primer momento ocioso (o al siguiente turno si no hay requestIdleCallback). */
export function afterLoad() {
  return idle ||= new Promise((resolve) => {
    const go = () => (window.requestIdleCallback ? requestIdleCallback(() => resolve(), { timeout: 2000 }) : setTimeout(resolve, 1));
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  });
}

let motion;
/** GSAP con ScrollTrigger, DrawSVGPlugin y MotionPathPlugin registrados. */
export function loadMotion() {
  return motion ||= afterLoad()
    .then(() => Promise.all(['gsap', 'ScrollTrigger', 'DrawSVGPlugin', 'MotionPathPlugin'].map((n) => loadScript(new URL(`${n}.min.js`, GSAP)))))
    .then(() => {
      const { gsap, ScrollTrigger, DrawSVGPlugin, MotionPathPlugin } = window;
      gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);
      gsap.defaults({ ease: 'power3.out' });
      return { gsap, ScrollTrigger };
    })
    .catch((e) => { motion = null; throw e; });
}
