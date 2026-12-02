/* Estorkia · año del pie */
import { $$ } from './util.js';

export function init() {
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
}
