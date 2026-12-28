// Calendario de ayudas: doce meses con sus ayudas, calculados con calendario-logica.js
// (la misma lógica que usa el navegador). El año sale de los datos, no del código.
import fs from "node:fs";
import { ayudasDelMes, mesInicial, semanasDelMes, fechasDelMes, franjaDelMes, MESES } from "../assets/js/calendario-logica.js";
import { TERRITORIOS } from "../assets/js/tablero-logica.js";
import entorno from "./entorno.js";
import { leerDestacadas } from "../../lib/leer-ayudas.js";

const datos = leerDestacadas(); // el calendario, como el resto de la web, solo enseña las destacadas
const slugTerritorio = (t) => Object.keys(TERRITORIOS).find((k) => TERRITORIOS[k] === t);
const CON_PLAZO = ["ultimo-mes", "abierta", "proxima"];
// Color de la hoja de cada mes mientras no haya foto: bloques del kit, con la luz de la estación.
const COLORES = ["marino", "marino-2", "niebla", "marino", "cielo", "niebla", "coral", "coral", "teja", "marino-2", "teja", "marino"];
const ANCHOS = [800, 1600];
const hayFoto = (slug) => ANCHOS.every((w) => ["avif", "webp"].every((f) => fs.existsSync(`src/assets/img/calendario/${slug}-${w}.${f}`)));
const creditos = fs.existsSync("src/assets/img/calendario/creditos.json")
  ? JSON.parse(fs.readFileSync("src/assets/img/calendario/creditos.json", "utf8")) : {};

const hoy = entorno.hoy, anio = datos.anio;
const inicial = mesInicial(hoy, anio);
const [aHoy, mHoy] = hoy.split("-").map(Number);

const meses = MESES.map((nombre, i) => {
  const num = i + 1, slug = nombre;
  const ayudas = ayudasDelMes(datos, num, { hoy, incluirBorradores: entorno.borradores })
    .map((a) => ({ ...a, territoriosSlug: a.territorios.map(slugTerritorio) }));
  const publicadasDelMes = datos.ayudas.filter((a) => (a.publicar || entorno.borradores) && a.meses.includes(num)).length;
  // Días de la hoja: hoy marcado, y las aperturas y últimos días de las ayudas que se ven.
  const fechas = fechasDelMes(datos, num, { hoy, incluirBorradores: entorno.borradores });
  const idsDelMes = new Set(ayudas.map((a) => a.id));
  const destacadas = new Set(datos.ayudas.filter((a) => a.destacada).map((a) => a.id));
  const semanas = semanasDelMes(anio, num).map((s) => s.map((c) => c.dia ? {
    ...c, hoy: c.fecha === hoy,
    eventos: (fechas[c.fecha] || []).map((e) => ({ ...e, ancla: idsDelMes.has(e.id) ? `c-${slug}-${e.id}` : destacadas.has(e.id) ? `conv-${e.id}` : null })),
  } : c));
  return {
    num, slug, numTexto: String(num).padStart(2, "0"), semanas, abrev: slug.slice(0, 3),
    agenda: semanas.flat().filter((c) => c.dia && c.eventos.length),
    nombre: nombre[0].toUpperCase() + nombre.slice(1),
    color: COLORES[i],
    foto: hayFoto(slug) ? slug : null,
    credito: creditos[slug] || null,
    conPlazo: ayudas.filter((a) => CON_PLAZO.includes(a.estado.clave)),
    seEsperan: ayudas.filter((a) => !CON_PLAZO.includes(a.estado.clave)),
    // Franja de la hoja: solo las destacadas que se esperan, como mucho seis.
    franja: franjaDelMes(ayudas),
    total: ayudas.length,
    enRevision: publicadasDelMes === 0,
    actual: aHoy === anio && mHoy === num,
    pasado: aHoy > anio || (aHoy === anio && num < mHoy),
    elegido: num === inicial,
  };
});

// Lo mínimo que necesita el navegador para recalcular plazos y filtros con la fecha del día.
const ayudasCliente = datos.ayudas.filter((a) => a.publicar || entorno.borradores).map((a) => ({
  id: a.id, nombre: a.nombre, tipo: a.tipo, apertura: a.apertura, cierre: a.cierre, hasta_agotar: a.hasta_agotar,
  meses: a.meses, territorios: a.territorios, necesidad: a.necesidad, destacada: a.destacada, publicar: true,
}));

// Fondo del rectángulo de la portada: la foto de Vitoria del cliente si ya está; si no, la de la portada.
const fotoPortada = [800, 1600].every((w) => ["avif", "webp"].every((f) => fs.existsSync(`src/assets/img/calendario/portada-${w}.${f}`))) ? "calendario/portada" : null;

export default { anio, fotoPortada, generado: datos.generado, meses, inicial, conPlazo: CON_PLAZO, cliente: { anio, ayudas: ayudasCliente } };
