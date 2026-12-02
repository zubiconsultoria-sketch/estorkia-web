/* Estorkia · menú móvil */
import { $ } from './util.js';

export function init() {
  /* mobile menu */
  const btn = $('.menu-btn'), menu = $('#mobile-menu');
  if (btn && menu) {
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.classList.toggle('is-open', open);
      menu.toggleAttribute('inert', !open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    set(false);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); btn.focus(); } });
  }
}
