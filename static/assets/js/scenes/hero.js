/* Estorkia · E1 hero: al salir del hero, las capas de la orilla suben a distinta profundidad y, en el último
   tramo (60-100 %), la cigüeña despega con el sobre y se va hacia arriba a la derecha, hacia el río de la escena
   siguiente. Todo con scrub; el texto no se mueve.
   El recorrido es el de la ilustración, no el de toda la sección: va de arriba del todo (o de cuando la
   ilustración asoma, si empieza más abajo) a cuando su centro llega al 15 % de la pantalla. Así el despegue se ve
   entero en escritorio (ilustración a la derecha, centrada) y en móvil (debajo del texto); con el recorrido de
   toda la sección, en escritorio ocurriría con la ilustración ya fuera de la pantalla.
   El encuadre es el mismo a cualquier ancho (xMinYMid slice): no hace falta gsap.matchMedia. */
export default function mount(root, { gsap }) {
  const art = root.querySelector('.hero-art');
  const stand = art?.querySelector('.stork-stand'), fly = art?.querySelector('.stork-fly');
  const suelo = art?.querySelector('.hero-suelo'), cerca = art?.querySelector('.orilla [data-depth="1"]');
  if (!stand || !fly || !suelo || !cerca) return () => {};
  const ctx = gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: art, start: 'clamp(top bottom)', end: 'center 15%', scrub: 0.6, invalidateOnRefresh: true },
    });
    // profundidad: cuanto más cerca, más sube (yPercent = −depth × 20, sobre la caja de cada capa)
    for (const g of art.querySelectorAll('[data-depth]')) tl.to(g, { yPercent: -parseFloat(g.dataset.depth) * 20, duration: 1 }, 0);
    // las cigüeñas y el zócalo van pegados a la capa cercana (el muelle): lo mismo que ella, en unidades del lienzo
    tl.to(suelo, { y: () => -0.2 * cerca.getBBox().height, duration: 1 }, 0);
    // despegue: la posada cede el sitio a la que vuela, que sube acelerando hacia la derecha y aletea
    tl.fromTo(fly, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.6)
      .to(stand, { opacity: 0, duration: 0.05 }, 0.6)
      .fromTo(fly, { x: 0 }, { x: 250, rotation: -9, duration: 0.4, ease: 'power1.in' }, 0.6)
      .fromTo(fly, { y: 0 }, { y: -340, duration: 0.4, ease: 'power2.in' }, 0.6)
      .fromTo(fly.querySelectorAll('.w, .wf'), { scaleY: 1 }, { scaleY: -0.55, transformOrigin: '0% 100%', duration: 0.1, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 0.6);
  }, root);
  return () => ctx.revert();
}
