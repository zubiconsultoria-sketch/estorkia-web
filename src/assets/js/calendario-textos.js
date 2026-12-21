/* Textos del calendario. Los usan la construcción (filtros de Eleventy) y el navegador, para que digan lo mismo. */

/** Número de ayudas de un mes (para los anuncios del lector de pantalla): «13 ayudas», «1 ayuda» o «En revisión» si el mes no tiene ninguna publicada. */
export function textoNumero(n, enRevision = false) {
  if (enRevision) return 'En revisión';
  return n === 1 ? '1 ayuda' : `${n} ayudas`;
}

/** Recuento del panel: «5 con plazo conocido y 8 previstas». */
export function textoRecuento(conPlazo, previstas) {
  const partes = [];
  if (conPlazo) partes.push(`${conPlazo} con plazo conocido`);
  if (previstas) partes.push(previstas === 1 ? '1 prevista' : `${previstas} previstas`);
  return partes.length ? partes.join(' y ') : 'Ninguna ayuda revisada todavía';
}

/** Texto del botón que enseña el resto de un grupo largo. */
export const textoVerMas = (n) => (n === 1 ? 'Ver la restante' : `Ver las ${n} restantes`);

/** Cuántas tarjetas se ven en cada grupo antes de pulsar «Ver las … restantes». */
export const VISIBLES_POR_GRUPO = 6;
