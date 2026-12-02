/* Estorkia · intro de la portada (E0), sin GSAP: llega antes que el motor.
   SPLASH_GATE (en <head>) pone html.with-splash antes del primer pintado solo al llegar desde fuera o al recargar y
   nunca con «reducir movimiento»; el CSS (escenas.css, animaciones «intro…») hace el resto en 840 ms.
   Aquí solo se decide cuándo acaba: al terminar sus animaciones, con cualquier gesto (tecla, clic, rueda o toque)
   o, por si algo se queda colgado, a los 1,6 s. Al acabar se quita with-splash y queda el estado de reposo.
   Si la ilustración no está a la vista al arrancar (en móvil va debajo del texto; o el navegador ha restaurado el
   scroll más abajo), la intro no tendría público: se termina en el acto. */
const GESTOS = ['keydown', 'pointerdown', 'wheel', 'touchstart'];
const OPC = { capture: true, passive: true };

export function init() {
  const html = document.documentElement;
  if (!html.classList.contains('with-splash')) return;
  let respaldo = 0;
  const fin = () => {
    clearTimeout(respaldo);
    for (const g of GESTOS) removeEventListener(g, fin, OPC);
    html.classList.remove('with-splash');
  };
  const art = document.querySelector('.hero-art');
  const r = art?.getBoundingClientRect();
  if (!r || r.top > innerHeight * 0.6 || r.bottom < innerHeight * 0.2) return fin();
  for (const g of GESTOS) addEventListener(g, fin, OPC);
  respaldo = setTimeout(fin, 1600);
  const anims = document.getAnimations().filter((a) => /^intro/.test(a.animationName || ''));
  if (!anims.length) return fin(); // sin ilustración o sin CSS: nada que esperar
  Promise.all(anims.map((a) => a.finished)).then(fin, fin); // cancelada (p. ej. al quitar la clase) = terminada
}
