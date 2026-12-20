// Noticias (src/noticias/*.md): validación, dirección y título. Lo usan noticias.11tydata.js y la configuración.
// Si falta un campo obligatorio o una fecha no es válida, la construcción se para con un mensaje claro.
import fs from "node:fs";
import entorno from "../src/_data/entorno.js";

export const AMBITOS = { Euskadi: "euskadi", "Álava": "alava", Bizkaia: "bizkaia", Gipuzkoa: "gipuzkoa", Estado: "estado", Europa: "europa" };
const OBLIGATORIOS = ["titulo", "subtitulo", "fecha", "ambito", "fuente_nombre", "fuente_url", "publicar"];
const ayudas = JSON.parse(fs.readFileSync(process.env.AYUDAS_ARCHIVO || "src/_data/ayudas-2027.json", "utf8")).ayudas;

export const slug = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Fecha AAAA-MM-DD válida (acepta texto o la fecha que crea YAML). */
export function fechaISO(v, campo, archivo) {
  const iso = v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "");
  const d = new Date(iso + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== iso)
    throw new Error(`Noticia ${archivo}: «${campo}» no es una fecha válida (usa AAAA-MM-DD): ${v}`);
  return iso;
}

export function validar(d, archivo) {
  const faltan = OBLIGATORIOS.filter((c) => d[c] === undefined || d[c] === null || d[c] === "");
  if (faltan.length) throw new Error(`Noticia ${archivo}: faltan campos obligatorios: ${faltan.join(", ")}`);
  if (typeof d.publicar !== "boolean") throw new Error(`Noticia ${archivo}: «publicar» debe ser true o false`);
  if (!(d.ambito in AMBITOS)) throw new Error(`Noticia ${archivo}: ámbito «${d.ambito}» no válido (${Object.keys(AMBITOS).join(", ")})`);
  if (!/^https?:\/\/[^/\s]+\.[^/\s]+/.test(d.fuente_url)) throw new Error(`Noticia ${archivo}: «fuente_url» debe empezar por https://`);
  if (d.imagen && (!d.imagen_alt || !d.credito_imagen)) throw new Error(`Noticia ${archivo}: con «imagen» hacen falta «imagen_alt» y «credito_imagen»`);
  if (d.imagen) for (const t of ["400.avif", "800.avif", "1200.avif", "400.webp", "800.webp", "1200.webp", "og.jpg"]) {
    if (!fs.existsSync(`src/assets/img/noticias/${d.imagen}-${t}`)) throw new Error(`Noticia ${archivo}: falta la foto src/assets/img/noticias/${d.imagen}-${t}`);
  }
  if (d.convocatoria && !ayudas.some((a) => a.id === d.convocatoria)) throw new Error(`Noticia ${archivo}: la convocatoria «${d.convocatoria}» no existe en el JSON de ayudas`);
  const fecha = fechaISO(d.fecha, "fecha", archivo);
  const actualizada = d.actualizada ? fechaISO(d.actualizada, "actualizada", archivo) : null;
  return { fecha, actualizada };
}

export const visible = (d) => d.publicar === true || entorno.borradores;
export const archivo = (d) => d.page.inputPath.replace(/^\.\//, "");
// Título para la pestaña y los buscadores: titular y «| Estorkia», 60 caracteres como máximo.
export const tituloSeo = (t) => {
  const fin = " | Estorkia";
  if (t.length + fin.length <= 60) return t + fin;
  let corto = t.slice(0, 60 - fin.length - 1);
  corto = corto.slice(0, corto.lastIndexOf(" ")).replace(/[\s,:;.–-]+$/, "");
  return corto + "…" + fin;
};

