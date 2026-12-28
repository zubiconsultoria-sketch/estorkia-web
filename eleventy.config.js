// Configuración de Eleventy: genera la web estática en _site/ a partir de src/.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import matter from "gray-matter";
import { validar } from "./lib/noticias.js";
import { textoNumero, textoRecuento, textoVerMas, VISIBLES_POR_GRUPO } from "./src/assets/js/calendario-textos.js";

const PRODUCCION = process.env.ENTORNO === "produccion";
const ARTEFACTO = process.env.VISTA === "artefacto"; // vista previa en enlace privado de Claude

export default function (eleventyConfig) {
  for (const p of ["src/assets", "src/favicon.ico", "src/favicon.png", "src/apple-touch-icon.png",
    "src/icon-192.png", "src/icon-512.png", "src/CNAME", "src/.nojekyll"]) {
    eleventyConfig.addPassthroughCopy(p);
  }
  eleventyConfig.ignores.add("src/_data/**");

  // Enlaces internos. En producción, absolutos («/como-trabajamos/»). En la vista previa
  // del artefacto, relativos y con index.html, porque allí no hay servidor que complete la ruta.
  eleventyConfig.addFilter("url", function (destino) {
    if (!destino || /^(https?:|mailto:|tel:|#)/.test(destino)) return destino;
    if (!ARTEFACTO) return destino;
    const desde = (this.page && this.page.url) || "/";
    const [rutaConsulta, ancla] = destino.split("#");
    const [ruta, consulta] = rutaConsulta.split("?");
    let rel = path.posix.relative(desde.endsWith("/") ? desde : path.posix.dirname(desde), ruta) || ".";
    if (ruta.endsWith("/")) rel = (rel === "." ? "" : rel + "/") + "index.html";
    return rel + (consulta !== undefined ? "?" + consulta : "") + (ancla !== undefined ? "#" + ancla : "");
  });
  eleventyConfig.addFilter("abs", (r) => "https://estorkia.com" + r);
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  // Textos del calendario, los mismos que escribe el navegador.
  eleventyConfig.addFilter("textoNumero", textoNumero);
  eleventyConfig.addFilter("textoRecuento", textoRecuento);
  eleventyConfig.addFilter("textoVerMas", textoVerMas);
  eleventyConfig.addGlobalData("VISIBLES_POR_GRUPO", VISIBLES_POR_GRUPO);
  eleventyConfig.addFilter("fecha", (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  });
  eleventyConfig.addFilter("faqld", (lista) => lista.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })));
  const empresa = (sitio) => ({
    "@type": "ProfessionalService", "@id": "https://estorkia.com/#empresa", name: "Estorkia",
    description: "Consultoría de subvenciones en Vitoria-Gasteiz para pymes y autónomos de Euskadi. Estudio personalizado, solicitud y acompañamiento hasta el cobro.",
    url: "https://estorkia.com/", logo: "https://estorkia.com/icon-512.png", image: "https://estorkia.com/assets/img/og-estorkia.jpg",
    email: sitio.correo,
    address: { "@type": "PostalAddress", streetAddress: sitio.direccion.calle, postalCode: sitio.direccion.cp, addressLocality: sitio.direccion.localidad, addressRegion: sitio.direccion.provincia, addressCountry: "ES" },
    areaServed: ["Álava", "Bizkaia", "Gipuzkoa"].map((name) => ({ "@type": "AdministrativeArea", name })),
    knowsAbout: ["Subvenciones para empresas", "Subvenciones para autónomos", "Ayudas del Gobierno Vasco", "Ayudas de las diputaciones forales", "Fondos europeos"],
    sameAs: sitio.redes.map((r) => r.url),
  });
  eleventyConfig.addFilter("ldEmpresa", empresa);
  eleventyConfig.addFilter("ldPortada", (sitio) => ({ "@context": "https://schema.org", "@graph": [empresa(sitio),
    { "@type": "WebSite", "@id": "https://estorkia.com/#web", url: "https://estorkia.com/", name: "Estorkia", inLanguage: "es-ES", publisher: { "@id": "https://estorkia.com/#empresa" } }] }));
  eleventyConfig.addFilter("ldMigas", (migas) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [{ texto: "Inicio", url: "/" }, ...migas].map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.texto, item: "https://estorkia.com" + m.url })) }));
  eleventyConfig.addFilter("ldSobre", (socios, titulo) => ({ "@context": "https://schema.org", "@type": "AboutPage", name: titulo, url: "https://estorkia.com/sobre-nosotros/", inLanguage: "es-ES",
    mainEntity: { "@type": "Organization", "@id": "https://estorkia.com/#empresa", name: "Estorkia", url: "https://estorkia.com/",
      founder: socios.map((s) => ({ "@type": "Person", name: s.nombre, jobTitle: s.cargo })) } }));
  // Markdown mínimo para frases del archivo de «Sobre nosotros»: *cursiva* y **negrita**.
  eleventyConfig.addFilter("enlinea", (t) => String(t)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>"));

  // Lista filtrada por un campo. El «selectattr» de Nunjucks no compara valores: deja pasar toda la lista.
  eleventyConfig.addFilter("donde", (lista, campo, valor) => (lista || []).filter((x) => x[campo] === valor));

  // Política de contenido: solo se carga lo de casa, Formspree y, si hay identificador, Google Ads.
  // GitHub Pages no deja poner cabeceras, así que va en una etiqueta. Los guiones escritos en la página entran por su huella.
  // Dominios de Google: https://developers.google.com/tag-platform/security/guides/csp
  eleventyConfig.addTransform("politica", function (html) {
    if (ARTEFACTO || !String(this.page.outputPath || "").endsWith(".html") || !html.includes('<meta charset="utf-8">')) return html;
    const ads = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8")).google_ads;
    const g = (...d) => (ads ? " " + d.map((x) => "https://" + x).join(" ") : "");
    const huellas = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
    const avisos = ["www.googletagmanager.com", "www.googleadservices.com", "googleads.g.doubleclick.net", "pagead2.googlesyndication.com", "www.google.com", "www.google.es"];
    const p = ["default-src 'self'", `script-src 'self' ${[...new Set(huellas)].join(" ")}${g("www.googletagmanager.com", "www.googleadservices.com", "www.google.com")}`,
      "style-src 'self'", `img-src 'self' data:${g(...avisos)}`, "font-src 'self'", "media-src 'self'",
      `connect-src 'self' https://formspree.io${g(...avisos, "ad.doubleclick.net")}`, `frame-src ${ads ? "https://www.googletagmanager.com" : "'none'"}`,
      "form-action 'self' https://formspree.io", "base-uri 'none'", "object-src 'none'"].join("; ");
    return html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${p}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`);
  });

  // Comprobaciones de producción: si falta un dato obligatorio, la construcción se para con un mensaje claro.
  eleventyConfig.on("eleventy.before", () => {
    const sitio = JSON.parse(fs.readFileSync("src/_data/sitio.json", "utf8"));
    const fallos = [];
    if (process.env.MOSTRAR_BORRADORES && PRODUCCION) fallos.push("MOSTRAR_BORRADORES está puesto: los borradores no se publican.");
    if (!PRODUCCION) return;
    if (process.env.HOY) fallos.push("HOY está puesto: solo sirve para las pruebas.");
    if (process.env.AYUDAS_ARCHIVO) fallos.push("AYUDAS_ARCHIVO está puesto: en producción solo valen las ayudas del Excel.");
    if (!sitio.formspree) fallos.push("Falta el código de Formspree (sitio.json → formspree).");
    if (!sitio.legal.nif) fallos.push("Falta el NIF (sitio.json → legal.nif).");
    if (!sitio.legal.domicilio) fallos.push("Falta el domicilio (sitio.json → legal.domicilio).");
    const sobre = fs.readFileSync("encargos/archivos/sobre-nosotros.md", "utf8");
    if (/^\[.*\]\s*$/m.test(sobre)) fallos.push("«Sobre nosotros» aún tiene el párrafo entre corchetes (encargos/archivos/sobre-nosotros.md).");
    if (fallos.length) throw new Error("\n\nNo se puede publicar todavía:\n  - " + fallos.join("\n  - ") + "\n");
  });

  const isoDe = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ""));
  // Noticias visibles: las publicadas y, solo en local o en la vista previa, también los borradores.
  const BORRADORES = !!process.env.MOSTRAR_BORRADORES && !PRODUCCION;
  // Todas las noticias se validan, también los borradores; las que no se publican no se procesan:
  // así no generan página ni pasan por las plantillas.
  for (const f of fs.readdirSync("src/noticias").filter((n) => n.endsWith(".md"))) {
    const ruta = `src/noticias/${f}`, d = matter(fs.readFileSync(ruta, "utf8")).data;
    validar(d, ruta);
    if (!(d.publicar === true || BORRADORES)) eleventyConfig.ignores.add(ruta);
  }
  eleventyConfig.addCollection("noticias", (api) => api.getFilteredByGlob("src/noticias/*.md")
    .filter((p) => p.data.publicar === true || BORRADORES)
    .sort((a, b) => isoDe(b.data.fecha).localeCompare(isoDe(a.data.fecha)) || String(a.data.titulo).localeCompare(String(b.data.titulo), "es")));
  // Fecha de RSS (RFC 822) a partir de AAAA-MM-DD.
  eleventyConfig.addFilter("fechaRss", (iso) => new Date(iso + "T09:00:00+01:00").toUTCString().replace("GMT", "+0000"));
  eleventyConfig.addFilter("xml", (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"));
  eleventyConfig.addFilter("diasDesde", (iso, hoy) => Math.round((Date.parse(hoy) - Date.parse(iso)) / 864e5));
  eleventyConfig.addFilter("ambitos", (lista) => [...new Map(lista.map((n) => [n.data.ambitoSlug, { slug: n.data.ambitoSlug, nombre: n.data.ambito }])).values()]);
  eleventyConfig.addFilter("sinNoticia", (lista, url) => lista.filter((n) => n.url !== url));

  return {
    markdownTemplateEngine: false,
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "11ty.js"],
    htmlTemplateEngine: "njk",
  };
}
