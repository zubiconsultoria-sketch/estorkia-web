// Datos del tablero de convocatorias, ya filtrados con la fecha de la construcción.
// Las ayudas salen del JSON que genera «npm run ayudas» a partir del Excel de los socios.
import fs from "node:fs";
import { ayudasVisibles, TERRITORIOS, NECESIDADES } from "../assets/js/tablero-logica.js";
import entorno from "./entorno.js";

// AYUDAS_ARCHIVO solo lo usan las pruebas, con datos de prueba, sin tocar los reales.
const archivo = process.env.AYUDAS_ARCHIVO || "src/_data/ayudas-2027.json";
const datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
const visibles = ayudasVisibles(datos, { hoy: entorno.hoy, incluirBorradores: entorno.borradores });
const slug = (t) => Object.keys(TERRITORIOS).find((k) => TERRITORIOS[k] === t);

export default {
  anio: datos.anio,
  visibles: visibles.map((a) => ({ ...a, territoriosSlug: a.territorios.map(slug) })),
  publicadas: datos.ayudas.filter((a) => a.publicar).length,
  territorios: TERRITORIOS,
  necesidades: NECESIDADES,
  // Necesidades que tienen alguna ayuda visible, para no ofrecer filtros vacíos de entrada.
  necesidadesConAyudas: Object.keys(NECESIDADES).filter((n) => visibles.some((a) => a.necesidad === n)),
};
