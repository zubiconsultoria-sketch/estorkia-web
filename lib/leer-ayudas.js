// Lee las ayudas del año y les pone la marca «destacada» (src/_data/destacadas.json).
// La lista de destacadas va aparte para que «npm run ayudas» (que rehace el JSON desde el Excel) no la borre.
import fs from "node:fs";

export function leerAyudas(archivo = process.env.AYUDAS_ARCHIVO || "src/_data/ayudas-2027.json") {
  const datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const ids = new Set(JSON.parse(fs.readFileSync("src/_data/destacadas.json", "utf8")).ids);
  return { ...datos, ayudas: datos.ayudas.map((a) => ({ ...a, destacada: a.destacada ?? ids.has(a.id) })) };
}

// Lo único que llega a la web: las destacadas. Las demás no salen ni en el código de la página.
export function leerDestacadas(archivo) {
  const datos = leerAyudas(archivo);
  return { ...datos, ayudas: datos.ayudas.filter((a) => a.destacada) };
}
