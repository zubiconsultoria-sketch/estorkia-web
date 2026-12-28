// Lighthouse en móvil: mediana de 3 por página. Se ejecuta sin nada más a la vez para que la nota sea fiable.
import fs from "node:fs";
import path from "node:path";

export async function lighthouse({ anota, sha, OUT, base, chrome, paginas }) {
  process.env.GZIP = "1"; // GitHub Pages comprime el texto: se mide lo que descarga un visitante
  const filas = [], fallos = [];
  for (const r of paginas) {
    const notas = [];
    for (let i = 0; i < 3; i++) {
      const salida = path.join(OUT, "lh.json"); fs.rmSync(salida, { force: true });
      await sha(`npx lighthouse "${base}${r}" --quiet --chrome-flags="--headless=new --no-sandbox" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path="${salida}"`, { CHROME_PATH: chrome });
      try { const j = JSON.parse(fs.readFileSync(salida, "utf8")); notas.push(Object.fromEntries(Object.entries(j.categories).map(([k, v]) => [k, Math.round(v.score * 100)]))); } catch (_) {}
    }
    if (notas.length < 3) { fallos.push(`${r}: Lighthouse no se pudo ejecutar`); continue; }
    const med = Object.fromEntries(Object.keys(notas[0]).map((k) => [k, notas.map((n) => n[k]).sort((a, b) => a - b)[1]]));
    filas.push(`${r} ${med.performance}/${med.accessibility}/${med["best-practices"]}/${med.seo}`);
    for (const [k, v] of Object.entries(med)) if (v < 90) fallos.push(`${r} ${k} ${v}`);
  }
  fs.writeFileSync(path.join(OUT, "lighthouse.txt"), filas.join("\n"));
  anota("Lighthouse móvil (mediana de 3): todo ≥ 90", !fallos.length, (fallos.length ? "BAJO: " + fallos.join(", ") + " · " : "") + "rend/acc/bp/seo: " + filas.join(" · "));
}
