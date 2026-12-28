// Imagen para compartir la web (1200 × 630): la cigüeña de la portada, el sello y el titular.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }
const dato = (f, tipo) => `data:${tipo};base64,` + fs.readFileSync(path.resolve(f)).toString("base64");
const navegador = await pw.chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await pagina.setContent(`<!doctype html><style>
  @font-face{font-family:A;src:url(${dato("src/assets/fuentes/bricolage-grotesque-latin-wght-normal.woff2", "font/woff2")});font-weight:200 800}
  @font-face{font-family:F;font-style:italic;src:url(${dato("src/assets/fuentes/fraunces-latin-wght-italic.woff2", "font/woff2")});font-weight:100 900}
  @font-face{font-family:B;src:url(${dato("src/assets/fuentes/figtree-latin-wght-normal.woff2", "font/woff2")})}
  body{margin:0;width:1200px;height:630px;display:flex;align-items:center;gap:56px;padding:0 60px;box-sizing:border-box;color:#f7f4ee;background:linear-gradient(#1d3557b8,#1d3557e0),url(${dato("src/assets/img/hero-final.jpg", "image/jpeg")}) center/cover}
  h1{margin:0;font:800 74px/1.02 A;letter-spacing:-.035em}h1 em{display:block;font:italic 600 74px/1.1 F;color:#e76f51}p{margin:26px 0 0;font:400 28px/1.4 B}
</style><img src="${dato("encargos/archivos/logo-sello-2026-12-28.png", "image/png")}" width="380" height="380" alt=""><div><h1>Subvenciones para tu empresa. <em>Te ayudamos a crecer.</em></h1><p>Estudio personalizado, solicitud y seguimiento hasta el cobro.</p></div>`);
await pagina.evaluate(() => document.fonts.ready);
await pagina.screenshot({ path: path.resolve("src/assets/img/og-estorkia.jpg"), type: "jpeg", quality: 85 });
await navegador.close();
