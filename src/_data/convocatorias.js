// Datos del tablero de convocatorias, ya filtrados con la fecha de la construcción.
// Las ayudas salen del JSON que genera «npm run ayudas» a partir del Excel de los socios.
import { ayudasVisibles, TERRITORIOS, NECESIDADES } from "../assets/js/tablero-logica.js";
import entorno from "./entorno.js";
import { leerAyudas } from "../../lib/leer-ayudas.js";

// AYUDAS_ARCHIVO (lo usan las pruebas) cambia el archivo de ayudas sin tocar los reales.
const datos = leerAyudas();
const visibles = ayudasVisibles(datos, { hoy: entorno.hoy, incluirBorradores: entorno.borradores });
const slug = (t) => Object.keys(TERRITORIOS).find((k) => TERRITORIOS[k] === t);

export default {
  anio: datos.anio,
  visibles: visibles.map((a) => ({ ...a, territoriosSlug: a.territorios.map(slug) })),
  // El listado de Convocatorias solo enseña las destacadas, nunca todas.
  destacadas: visibles.filter((a) => a.destacada).map((a) => ({ ...a, territoriosSlug: a.territorios.map(slug) })),
  // Lo justo para el resultado del test de la portada (ya en orden: primero las que tienen plazo).
  paraTest: visibles.filter((a) => a.destacada).map((a) => ({ id: a.id, nombre: a.nombre, organismo: a.organismo, territorios: a.territorios, necesidad: a.necesidad, cierre: a.cierre, estado: a.estado.texto })),
  publicadas: datos.ayudas.filter((a) => a.publicar).length,
  territorios: TERRITORIOS,
  necesidades: NECESIDADES,
  // Necesidades que tienen alguna ayuda visible, para no ofrecer filtros vacíos de entrada.
  necesidadesConAyudas: Object.keys(NECESIDADES).filter((n) => visibles.some((a) => a.necesidad === n)),
};
