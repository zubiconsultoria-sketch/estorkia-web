// Direcciones antiguas → nuevas. GitHub Pages no admite 301: se sirven páginas mínimas
// con meta refresh inmediato, canónica a la nueva dirección y noindex.
export default [
  ["/ayudas.html", "/tipos-de-ayuda/"],
  ["/como-trabajamos.html", "/como-trabajamos/"],
  ["/tarifas.html", "/como-trabajamos/"],
  ["/nosotros.html", "/sobre-nosotros/"],
  ["/preguntas.html", "/como-trabajamos/#preguntas"],
  ["/contacto.html", "/contacto/"],
  ["/gracias.html", "/gracias/"],
  ["/subvenciones-alava.html", "/tipos-de-ayuda/"],
  ["/subvenciones-bizkaia.html", "/tipos-de-ayuda/"],
  ["/subvenciones-gipuzkoa.html", "/tipos-de-ayuda/"],
  ["/aviso-legal.html", "/aviso-legal/"],
  ["/privacidad.html", "/privacidad/"],
  ["/cookies.html", "/cookies/"],
  ["/como-funciona/", "/como-trabajamos/"],
].map(([desde, hacia]) => ({ desde, hacia }));
