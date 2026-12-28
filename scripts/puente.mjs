// Foto fija de la escena del puente, para quien no tiene JavaScript o pide menos movimiento.
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }
const guion = fs.readFileSync("src/assets/js/puente.js", "utf8"), navegador = await pw.chromium.launch();
for (const [archivo, ancho, alto, escala] of [["puente", 1920, 560, 1], ["puente-movil", 430, 300, 2]]) {
  const p = await (await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala })).newPage();
  await p.setContent(`<!doctype html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}div{position:absolute;top:0;height:9px;left:50%;translate:-50%;width:${ancho > 760 ? 1180 : ancho}px}</style><canvas></canvas><div></div>`);
  await p.addScriptTag({ content: guion });
  const dato = await p.evaluate(() => { const c = document.querySelector("canvas"); window.EstorkiaPuente(c, { marco: document.querySelector("div") }).fija(1, 13.45); return c.toDataURL("image/webp", .84); });
  fs.writeFileSync(`src/assets/img/${archivo}.webp`, Buffer.from(dato.split(",")[1], "base64"));
}
await navegador.close();
