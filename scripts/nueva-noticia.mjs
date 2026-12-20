// Crea una noticia nueva, sin publicar, con la fecha de hoy.
// Uso: npm run noticia -- "Titular de la noticia"
import fs from "node:fs";
import { slug } from "../lib/noticias.js";
import { hoyEnMadrid } from "../src/assets/js/calendario-logica.js";

const titulo = process.argv.slice(2).join(" ").trim();
if (!titulo) { console.error('Uso: npm run noticia -- "Titular de la noticia"'); process.exit(1); }
if (titulo.length > 90) console.warn(`Aviso: el titular tiene ${titulo.length} caracteres; el máximo es 90.`);
const archivo = `src/noticias/${slug(titulo)}.md`;
if (fs.existsSync(archivo)) { console.error(`Ya existe ${archivo}. Cambia el titular o edita ese archivo.`); process.exit(1); }
const comillas = (t) => '"' + t.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
fs.writeFileSync(archivo, `---
titulo: ${comillas(titulo)}
subtitulo: "Resumen de 140 a 180 caracteres: qué ha pasado y a quién afecta."
fecha: "${hoyEnMadrid()}"
ambito: "Euskadi"
fuente_nombre: "Nombre del boletín u organismo"
fuente_url: "https://"
publicar: false
---
## Qué ha pasado

## A quién afecta

## Plazos e importes

## Qué conviene hacer ahora
`);
console.log(`Creada: ${archivo}\nRellénala, revisa la fuente y cambia «publicar» a true cuando esté lista.`);
