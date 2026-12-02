/* Estorkia · puentes: divisores que se dibujan y «cómo funciona» que se construye */
import { $, $$, reduced, once } from './util.js';

export function init() {
  /* bridge dividers: the bridge draws itself and a small stork lands on top */
  $$('[data-bridge]').forEach((el) => once(el, () => el.classList.add('is-on'), 0.6));

  /* the bridge that builds itself, phase by phase, with a stork flying ahead */
  $$('[data-build]').forEach((root) => {
    const segs = $$('.seg', root), goal = $('.goal', root), flier = $('.flier', root);
    const btns = $$('[data-phase]', root.closest('section') || document);
    const ends = [250, 500, 750, 940];
    const ay = (x) => 150 - 128 * (1 - Math.pow((x - 500) / 440, 2));
    let step = -1, timer = 0, manual = false;
    const show = (s) => {
      step = s;
      segs.forEach((g, i) => g.classList.toggle('built', s >= i));
      if (goal) goal.classList.toggle('built', s >= 4);
      btns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.phase === Math.min(s, 3) && s >= 0)));
      if (flier) {
        const x = s < 0 ? 20 : s >= 4 ? 905 : ends[s];
        const y = s >= 4 ? 78 : ay(Math.min(940, Math.max(60, x))) - 34;
        flier.classList.toggle('is-off', s < 0);
        flier.classList.toggle('is-landed', s >= 4);
        flier.style.transform = `translate(${x}px, ${y}px)`;
      }
    };
    const SEQ = [0, 1, 2, 3, 4, 4, 4, -1];
    let k = -1;
    const tick = () => { if (manual) return; k = (k + 1) % SEQ.length; show(SEQ[k]); };
    if (reduced) { show(4); btns.forEach((b) => b.addEventListener('click', () => show(+b.dataset.phase === 3 ? 4 : +b.dataset.phase))); return; }
    show(-1);
    once(root, () => {
      tick(); timer = setInterval(tick, 1700);
    });
    btns.forEach((b) => b.addEventListener('click', () => { manual = true; clearInterval(timer); show(+b.dataset.phase === 3 ? 4 : +b.dataset.phase); }));
  });
}
