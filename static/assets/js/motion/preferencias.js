/* Estorkia · preferencia de movimiento del sistema («reducir movimiento»).
   `reduced` es un enlace vivo: quien lo importa lee siempre el valor actual (se actualiza antes de avisar a onChange). */
const mq = matchMedia('(prefers-reduced-motion: reduce)');

export let reduced = mq.matches;

const listeners = [];
mq.addEventListener('change', (e) => {
  reduced = e.matches;
  for (const cb of listeners) cb(reduced);
});

/** Avisa con `true` cuando se activa «reducir movimiento» y con `false` cuando se desactiva. */
export function onChange(cb) {
  listeners.push(cb);
}
