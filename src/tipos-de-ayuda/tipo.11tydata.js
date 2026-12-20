export default {
  eleventyComputed: {
    migas: (data) => [
      { texto: "Tipos de ayuda", url: "/tipos-de-ayuda/" },
      { texto: data.tipo.nombre, url: `/tipos-de-ayuda/${data.tipo.slug}/` },
    ],
  },
};
