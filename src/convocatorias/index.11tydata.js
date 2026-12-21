export default {
  eleventyComputed: {
    ld: (data) => ({ "@context": "https://schema.org", "@type": "ItemList",
      name: "Convocatorias destacadas de ayudas y subvenciones 2027 en Euskadi", url: "https://estorkia.com/convocatorias/",
      numberOfItems: data.convocatorias.destacadas.length,
      itemListElement: data.convocatorias.destacadas.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.nombre, url: a.enlace,
        description: `${a.organismo}. ${a.que_financia}. ${a.estado.texto}.` })) }),
  },
};
