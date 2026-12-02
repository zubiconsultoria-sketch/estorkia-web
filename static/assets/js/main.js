/* Estorkia · punto de entrada: monta los módulos de interfaz (type="module": diferido, no bloquea el pintado) */
import * as intro from './ui/intro.js';
import * as cabecera from './ui/cabecera.js';
import * as menu from './ui/menu.js';
import * as puentes from './ui/puentes.js';
import * as seguimiento from './ui/seguimiento.js';
import * as buscador from './ui/buscador.js';
import * as formulario from './ui/formulario.js';
import * as anio from './ui/anio.js';

// El orden es el que tenía site.js
for (const m of [cabecera, intro, menu, puentes, seguimiento, buscador, formulario, anio]) m.init();
