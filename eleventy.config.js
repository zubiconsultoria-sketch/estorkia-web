// Configuración de Eleventy: genera la web estática en _site/ a partir de src/.
import fs from "node:fs";
import path from "node:path";

const PRODUCCION = process.env.ENTORNO === "produccion";
const ARTEFACTO = process.env.VISTA === "artefacto"; // vista previa en enlace privado de Claude

export default function (eleventyConfig) {
  for (const p of ["src/assets", "src/favicon.ico", "src/favicon.svg", "src/apple-touch-icon.png",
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

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "11ty.js"],
    htmlTemplateEngine: "njk",
  };
}
