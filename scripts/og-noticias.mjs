// Genera las imágenes para compartir (1200 × 630) de las noticias sin foto, una por ámbito,
// a partir de las ilustraciones SVG. Uso: npm run og-noticias  (necesita Playwright y Chromium).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }

const dir = path.resolve("src/assets/img/noticias");
const fuente = (f) => "data:font/woff2;base64," + fs.readFileSync(path.resolve("src/assets/fuentes", f)).toString("base64");
const sello = "data:image/png;base64," + fs.readFileSync(path.resolve("src/assets/img/sello-300.png")).toString("base64");
const AMBITOS = { euskadi: "Euskadi", alava: "Álava", bizkaia: "Bizkaia", gipuzkoa: "Gipuzkoa", estado: "Estado", europa: "Europa" };

const navegador = await pw.chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
for (const [clave, nombre] of Object.entries(AMBITOS)) {
  const svg = fs.readFileSync(path.join(dir, `ambito-${clave}.svg`), "utf8");
  await pagina.setContent(`<!doctype html><style>
    @font-face{font-family:A;src:url(${fuente("bricolage-grotesque-latin-wght-normal.woff2")});font-weight:200 800}
    @font-face{font-family:M;src:url(${fuente("figtree-latin-wght-normal.woff2")});font-weight:300 900}
    body{margin:0;width:1200px;height:630px;display:grid;grid-template-columns:400px 800px;background:#1d3557;color:#f7f4ee;overflow:hidden}
    .t{display:flex;flex-direction:column;justify-content:space-between;padding:56px 48px}
    .c{font:700 24px M;color:#ff9e85}
    h1{margin:0;font:800 76px/1 A;letter-spacing:-.035em}
    .i svg{width:800px;height:630px;display:block}
  </style><div class="t"><img src="${sello}" width="120" height="120" alt=""><div><p class="c">Noticias de ayudas</p><h1>${nombre}</h1></div></div><div class="i">${svg.replace('width="400" height="300"', 'preserveAspectRatio="xMidYMid slice"')}</div>`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.screenshot({ path: path.join(dir, `og-${clave}.jpg`), type: "jpeg", quality: 85 });
  console.log(`og-${clave}.jpg`);
}
await navegador.close();
