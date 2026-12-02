/* Estorkia · intro de la portada */
import { $ } from './util.js';

export function init() {
  /* intro on the home page: remove the curtain when the stork has crossed, or at once with Esc */
  const splash = $('.splash');
  if (splash) {
    const done = () => { splash.remove(); document.documentElement.classList.remove('with-splash'); removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') done(); };
    if (!document.documentElement.classList.contains('with-splash')) splash.remove();
    else {
      $('.splash-stork', splash).addEventListener('animationend', (e) => { if (e.animationName === 'splashFly') done(); });
      addEventListener('keydown', esc);
      setTimeout(() => { if (splash.isConnected) done(); }, 4800);
    }
  }
}
