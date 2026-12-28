import { hoyEnMadrid } from "../assets/js/calendario-logica.js";

// HOY=AAAA-MM-DD solo para pruebas: construye la web como si fuera ese día.
const hoy = process.env.HOY || hoyEnMadrid();
export default {
  produccion: process.env.ENTORNO === "produccion",
  // Solo la web publicada envía a Formspree; la vista previa y las pruebas lo simulan (FORMULARIOS=reales: pruebas con Formspree interceptado).
  envia: process.env.ENTORNO === "produccion" || process.env.FORMULARIOS === "reales",
  artefacto: process.env.VISTA === "artefacto",
  borradores: !!process.env.MOSTRAR_BORRADORES && process.env.ENTORNO !== "produccion",
  hoy,
  anio: Number(hoy.slice(0, 4)),
};
