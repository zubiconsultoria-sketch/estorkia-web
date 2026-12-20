// Imagen para compartir /convocatorias/ (1200 × 630): la lámina de los doce meses con el sello.
// Usa la foto de cada mes si ya está en src/assets/img/calendario/ y, si no, su bloque de color.
// Uso: npm run og-calendario  (vuelve a lanzarlo cada vez que añadas fotos).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }

const { default: cal } = await import(path.resolve("src/_data/calendario.js"));
const dato = (f, tipo) => `data:${tipo};base64,` + fs.readFileSync(path.resolve(f)).toString("base64");
const fuente = (f) => dato(`src/assets/fuentes/${f}`, "font/woff2");
const COLOR = { marino: ["#1d3557", "#a8c5da"], "marino-2": ["#253f64", "#e76f51"], niebla: ["#7f9fba", "#1d3557"],
  cielo: ["#a8c5da", "#1d3557"], coral: ["#e76f51", "#1d3557"], teja: ["#b4462a", "#fbe6de"] };
const casillas = cal.meses.map((m) => {
  const [fondo, num] = COLOR[m.color];
  const img = m.foto ? `<img src="${dato(`src/assets/img/calendario/${m.foto}-400.webp`, "image/webp")}" alt="">` : `<b style="color:${num}">${m.numTexto}</b>`;
  return `<div class="c"><div class="i" style="background:${fondo}">${img}</div><span>${m.nombre}</span></div>`;
}).join("");

const navegador = await pw.chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await pagina.setContent(`<!doctype html><style>
  @font-face{font-family:A;src:url(${fuente("archivo-latin-standard-normal.woff2")});font-weight:100 900;font-stretch:62% 125%}
  @font-face{font-family:M;src:url(${fuente("ibm-plex-mono-latin-500-normal.woff2")})}
  body{margin:0;width:1200px;height:630px;display:grid;grid-template-columns:350px 1fr;gap:36px;padding:40px;box-sizing:border-box;background:#1d3557;color:#f7f4ee;overflow:hidden}
  .t{display:flex;flex-direction:column;justify-content:space-between}
  .t p{margin:0 0 12px;font:500 20px M;letter-spacing:.1em;text-transform:uppercase;color:#a8c5da}
  h1{margin:0;font:800 44px/1.04 A;font-stretch:112%;letter-spacing:-.02em;text-transform:uppercase}
  .g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;align-content:center}
  .c{background:#fff;border:2px solid #34507a;border-radius:14px;overflow:hidden}
  .i{position:relative;aspect-ratio:16/11;overflow:hidden}.i img{width:100%;height:100%;object-fit:cover;display:block}
  .i b{position:absolute;left:8px;bottom:-8px;font:800 64px/1 A;font-stretch:112%;letter-spacing:-.04em}
  .c span{display:block;padding:6px 10px 8px;font:750 15px/1 A;font-stretch:112%;color:#14243a;text-transform:uppercase}
</style><div class="t"><img src="${dato("src/assets/img/sello-300.png", "image/png")}" width="120" height="120" alt=""><div><p>Estorkia · Convocatorias</p><h1>Calendario de ayudas ${cal.anio}</h1></div></div><div class="g">${casillas}</div>`);
await pagina.evaluate(() => document.fonts.ready);
await pagina.screenshot({ path: path.resolve("src/assets/img/og-calendario.jpg"), type: "jpeg", quality: 85 });
await navegador.close();
console.log("src/assets/img/og-calendario.jpg");
