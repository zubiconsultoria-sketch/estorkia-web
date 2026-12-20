// Lee encargos/archivos/sobre-nosotros.md tal cual: la web copia su texto sin cambiar nada.
import fs from "node:fs";

export default function () {
  const md = fs.readFileSync("encargos/archivos/sobre-nosotros.md", "utf8");
  const secciones = {};
  let actual = null;
  for (const linea of md.split("\n")) {
    const h = linea.match(/^## (.+)/);
    if (h) { actual = h[1].trim(); secciones[actual] = []; continue; }
    if (actual) secciones[actual].push(linea);
  }
  const parrafos = (titulo) => (secciones[titulo] || []).join("\n").split(/\n\s*\n/)
    .map((p) => p.trim().replace(/\s*\n\s*/g, " ")).filter(Boolean)
    .map((texto) => ({ texto, pendiente: /^\[.*\]$/.test(texto) }));
  const socios = (secciones["Los socios"] || []).map((l) => l.match(/^- \*\*(.+?)\*\* · (.+?) · Frase: \[(.*)\]\s*$/))
    .filter(Boolean).map((m) => ({ nombre: m[1], cargo: m[2], frase: m[3].trim() || null }));
  return {
    empezamos: parrafos("Cómo empezamos y por qué"),
    nombre: parrafos("De dónde viene el nombre"),
    socios,
    pendiente: /^\[.*\]\s*$/m.test(md),
  };
}
