// Noticias: una por archivo Markdown en esta carpeta. La lógica está en lib/noticias.js.
import { AMBITOS, slug, validar, visible, archivo, tituloSeo } from "../../lib/noticias.js";

export default {
  layout: "noticia.njk",
  eleventyComputed: {
    permalink: (d) => (visible(d) ? `/noticias/${slug(d.titulo)}/` : false),
    fechas: (d) => validar(d, archivo(d)),
    ambitoSlug: (d) => AMBITOS[d.ambito],
    tituloPagina: (d) => tituloSeo(d.titulo),
    descripcion: (d) => d.subtitulo,
    h1: (d) => d.titulo,
    migas: (d) => [{ texto: "Noticias", url: "/noticias/" }, { texto: d.titulo, url: `/noticias/${slug(d.titulo)}/` }],
    esNoticia: () => true,
  },
};
