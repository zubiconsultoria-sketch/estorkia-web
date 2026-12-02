/* Estorkia · cabecera: transiciones entre páginas y filete al hacer scroll */
import { $ } from './util.js';

export function init() {
  /* cross-page transitions: a skipped transition is harmless, do not report it as an error */
  const quiet = (e) => { const t = e.viewTransition; if (t) ['ready', 'finished', 'updateCallbackDone'].forEach((k) => t[k] && t[k].catch(() => {})); };
  addEventListener('pageswap', quiet); // pagereveal is handled in <head>, before the first paint

  /* header: border once the page scrolls */
  const header = $('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}
