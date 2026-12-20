import { hoyEnMadrid } from "../assets/js/calendario-logica.js";

// HOY=AAAA-MM-DD solo para pruebas: construye la web como si fuera ese día.
const hoy = process.env.HOY || hoyEnMadrid();
export default {
  produccion: process.env.ENTORNO === "produccion",
  artefacto: process.env.VISTA === "artefacto",
  borradores: !!process.env.MOSTRAR_BORRADORES && process.env.ENTORNO !== "produccion",
  hoy,
  anio: Number(hoy.slice(0, 4)),
};
