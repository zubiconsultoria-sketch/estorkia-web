# Revisión final y publicación

Lee primero `encargos/0_Reglas_y_marca.md`. Rama `revision-final`, creada desde `web-nueva`. Haz este encargo **en una conversación nueva**, para mirar la web con ojos limpios.

## Papel

Eres un revisor externo. No has hecho esta web y tu trabajo es encontrar motivos para no publicarla. No te fíes de los informes anteriores: comprueba todo de nuevo.

## Parte 1. Revisión

1. **Persona real.** Recorre la web en un móvil de 390 px como tres clientes: una peluquera de Vitoria que quiere contratar, el gerente de un taller de Álava que va a comprar una máquina y un autónomo que no sabe si hay algo para él. Para cada uno: cuántos toques hasta pedir contacto, qué duda le queda y dónde se iría.
2. **Reglas.** Lee todos los textos de todas las páginas, incluidos títulos, descripciones, textos alternativos y JSON-LD. Comprueba una a una las prohibiciones del archivo de reglas.
3. **Datos.** Toma 10 ayudas publicadas al azar y compara nombre, quién puede pedirla y plazo con su enlace oficial. Si no puedes abrir alguno, dilo. Si encuentras una diferencia, revísalas todas.
4. **SEO.** Títulos, descripciones, H1, canónicas, sitemap, robots, `noindex`, datos estructurados válidos, enlaces internos y ninguna página huérfana. Compara las direcciones con las de la web publicada: ninguna se pierde.
5. **Marca.** Colores, tipografías, radios, logotipos, proporciones y espacios contra el kit. Busca colores escritos a mano en el código.
6. **Accesibilidad, rendimiento y seguridad.** Protocolo completo en todas las páginas. Añade cabeceras de seguridad en Netlify, con una política de contenido que no rompa nada. Busca claves o datos privados en el repositorio y en su historial.
7. **Navegadores.** Chromium, Firefox y WebKit con Playwright.

Clasifica cada hallazgo: **impide publicar**, **conviene arreglar** o **detalle**. Arregla todos los de los dos primeros grupos, repite la revisión entera y para cuando salga limpia.

## Parte 2. Lista para publicar

No se publica si falta algo de esto. Márcalo con su prueba:

- [ ] NIF y domicilio completos, y legales validados por el asesor
- [ ] Al menos 4 ayudas de Euskadi publicadas y revisadas
- [ ] Texto de Sobre nosotros escrito por los socios, sin corchetes
- [ ] Al menos 3 noticias publicadas con fuente oficial
- [ ] Ningún mes del calendario, de enero a marzo, sin ayudas publicadas
- [ ] Los formularios llegan de verdad: un envío real de cada uno desde la vista previa de Netlify, recibido por los socios
- [ ] Avisos por correo de Netlify activados hacia estorkia@estorkia.com
- [ ] Límite de envíos del plan de Netlify comprobado y suficiente
- [ ] Copia de la web actual guardada y forma de volver atrás probada
- [ ] «Sí, publicad» de los socios, por escrito en esta conversación

## Parte 3. Publicación, solo tras el «sí»

1. Fusiona `web-nueva` en la rama principal, publica y comprueba en https://estorkia.com: certificado, redirección de `www`, páginas, formularios y redirecciones.
2. Da instrucciones paso a paso, para alguien que no programa, para enviar el sitemap en Google Search Console y pedir la indexación de la portada, `/convocatorias/`, `/noticias/`, `/sobre-nosotros/` y `/como-trabajamos/`.
3. Repite la revisión rápida a la hora y al día siguiente, o deja las instrucciones si no puedes volver.
4. Si algo esencial falla, vuelve a la versión anterior primero e investiga después.

Entrega con el informe de las reglas, la lista de hallazgos por gravedad y lo que quede para más adelante.
