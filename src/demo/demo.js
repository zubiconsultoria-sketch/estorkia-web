/* Estorkia · escena de demostración del motor (solo con `python3 src/build.py --demo`; no se publica).
   Sirve de ejemplo del contrato de escena: export default mount(root, { gsap, ScrollTrigger, mobile }) → limpieza. */
export default function mount(root, { gsap, mobile }) {
  root.dataset.mounted = mobile ? 'movil' : 'escritorio';
  // gsap.context recoge todo lo creado dentro (tweens, ScrollTriggers y el pin) para deshacerlo de una vez
  const ctx = gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' }, // escena con scrub: el scroll marca el ritmo
      scrollTrigger: { trigger: root, start: 'top top', end: mobile ? '+=200%' : '+=300%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
    tl.from('.demo-line', { drawSVG: '0%', duration: 1 })
      .to('.demo-dot', { motionPath: { path: '.demo-line', align: '.demo-line', alignOrigin: [0.5, 0.5] }, duration: 1 }, 0)
      .from('.demo-card', { yPercent: 30, opacity: 0, stagger: 0.25, duration: 0.5 }, 0.2);
  }, root);
  return () => { ctx.revert(); delete root.dataset.mounted; };
}
