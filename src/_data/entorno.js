export default {
  produccion: process.env.ENTORNO === "produccion",
  artefacto: process.env.VISTA === "artefacto",
  borradores: !!process.env.MOSTRAR_BORRADORES && process.env.ENTORNO !== "produccion",
  hoy: new Date().toISOString().slice(0, 10),
  anio: new Date().getFullYear(),
};
