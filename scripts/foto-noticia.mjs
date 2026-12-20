// Prepara una foto propia para una noticia: la recorta a 4:3 y crea las versiones AVIF y WebP
// a 400, 800 y 1200 px, más la imagen para compartir de 1200 × 630 en JPG.
// Uso: npm run foto-noticia -- ruta/a/la/foto.jpg nombre-base     Necesita ffmpeg instalado.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const [origen, nombre] = process.argv.slice(2);
if (!origen || !nombre || !/^[a-z0-9-]+$/.test(nombre)) {
  console.error("Uso: npm run foto-noticia -- ruta/a/la/foto.jpg nombre-base   (nombre en minúsculas y guiones)"); process.exit(1);
}
if (!fs.existsSync(origen)) { console.error(`No encuentro ${origen}`); process.exit(1); }
if (spawnSync("ffmpeg", ["-version"]).status !== 0) { console.error("Hace falta ffmpeg (https://ffmpeg.org) para convertir la foto."); process.exit(1); }

const dir = "src/assets/img/noticias";
const ff = (args) => { const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", origen, ...args]); if (r.status !== 0) { console.error(r.stderr.toString()); process.exit(1); } };
const recorte43 = "crop='min(iw,ih*4/3)':'min(ih,iw*3/4)'";
for (const ancho of [400, 800, 1200]) {
  const vf = `${recorte43},scale=${ancho}:${ancho * 3 / 4}`;
  ff(["-vf", vf, "-frames:v", "1", "-c:v", "libaom-av1", "-still-picture", "1", "-crf", "34", "-b:v", "0", `${dir}/${nombre}-${ancho}.avif`]);
  ff(["-vf", vf, "-frames:v", "1", "-c:v", "libwebp", "-quality", "78", `${dir}/${nombre}-${ancho}.webp`]);
}
ff(["-vf", "crop='min(iw,ih*1200/630)':'min(ih,iw*630/1200)',scale=1200:630", "-frames:v", "1", "-q:v", "4", `${dir}/${nombre}-og.jpg`]);
console.log(`Listo: ${dir}/${nombre}-{400,800,1200}.{avif,webp} y ${nombre}-og.jpg\nEn la noticia pon:  imagen: "${nombre}"`);
