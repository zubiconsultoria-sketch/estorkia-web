// Tablero de convocatorias: qué ayudas se ven y en qué orden. Lo usan la construcción y el navegador.
// Se apoya en calendario-logica.js (estados y textos) y no lo modifica.
import { estado } from './calendario-logica.js';

export const TERRITORIOS = { alava: 'Álava', bizkaia: 'Bizkaia', gipuzkoa: 'Gipuzkoa' };
export const NECESIDADES = {
  contratar: 'Contratar', energia: 'Energía y medio ambiente', invertir: 'Invertir y comprar maquinaria',
  digitalizar: 'Digitalizar', innovar: 'Innovar', emprender: 'Empezar un negocio',
  comercio: 'Comercio y hostelería', exportar: 'Vender fuera', gestion: 'Mejorar la gestión',
};
const ORDEN = { 'ultimo-mes': 0, abierta: 1, proxima: 2, prevista: 3, 'por-confirmar': 4 };

/** Ordena: primero las que cierran pronto, luego abiertas, próximas y previstas. */
export function comparar(a, b) {
  return ORDEN[a.estado.clave] - ORDEN[b.estado.clave]
    || (a.cierre ?? a.apertura ?? '9999').localeCompare(b.cierre ?? b.apertura ?? '9999')
    || Math.min(...a.meses) - Math.min(...b.meses)
    || a.nombre.localeCompare(b.nombre, 'es');
}

/** Ayudas visibles hoy, con su estado. Solo las publicadas, salvo que se pidan los borradores. */
export function ayudasVisibles(datos, { hoy, territorio = null, necesidad = null, incluirBorradores = false } = {}) {
  return datos.ayudas
    .filter(a => a.publicar || incluirBorradores)
    .filter(a => !territorio || a.territorios.includes(TERRITORIOS[territorio] ?? territorio))
    .filter(a => !necesidad || a.necesidad === necesidad)
    .map(a => ({ ...a, estado: estado(a, hoy, datos.anio) }))
    .filter(a => a.estado)
    .sort(comparar);
}
