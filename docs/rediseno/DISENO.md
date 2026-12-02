# Rediseño de estorkia.com · diseño

Fecha: 2 de diciembre de 2026 · Estado: aprobado por los socios el 2 de diciembre de 2026

## 1. Intención

La web pública de Estorkia tiene que transmitir el oficio de un estudio de primer nivel (referencia: Zajno). Eso significa una sola metáfora visual contada con un scroll de cine, tipografía grande, profundidad y microinteracciones cuidadas. Y tiene que hacerlo sin perder lo que ya es la marca: cálida, cercana y clara para el dueño de una pyme que entra desde el móvil.

La metáfora es **«La cigüeña lleva la ayuda por el puente»**. La portada es un único viaje que se recorre con el scroll. La cigüeña cruza el puente con un sobre, de la orilla de la empresa a la orilla del dinero. Mientras cruza, el puente se construye tramo a tramo: Estudio → Solicitud → Justificación → Cobro.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- Que la portada se entienda en el primer pantallazo sin hacer scroll: qué hacemos, para quién y la frase clave «Si no hay subvención, no te cuesta nada».
- Que el viaje del puente sea el momento memorable y el único lugar donde se concentra el movimiento grande.
- Que las páginas interiores hablen el mismo lenguaje con menos intensidad.
- Que se mantenga o mejore lo que ya funciona: el SEO con el HTML ya escrito, el test de 60 segundos, el formulario, la accesibilidad y las pruebas automáticas.

**No objetivos**
- Cambiar los textos de fondo, los tipos de ayuda o el servicio.
- Cambiar de alojamiento, de generador o de formulario.
- Añadir analítica, cookies, CMS o un blog.

**Antiobjetivos** (cosas que harían fracasar el proyecto aunque técnicamente funcione)
- Que la web sea más lenta de entender: si hay que hacer scroll para saber qué hacemos, hemos fallado.
- Que el movimiento secuestre el scroll, maree o impida leer. Que la web no se entienda sin movimiento.
- Que parezca una plantilla o una demo técnica en lugar de Estorkia.
- Que se rompa el móvil en 4G (LCP > 2,5 s) o el uso con teclado.
- Que aparezcan precios, cifras inventadas, testimonios falsos o menciones a herramientas internas.
- Que algo llegue a estorkia.com sin el visto bueno de los socios.

## 3. Restricciones

Mandan las «Reglas de Estorkia» de `CLAUDE.md`. Además, el repositorio impone estas:

- **Generador en Python.** No hay HTML a mano: `src/build.py` genera `public/` a partir de `src/content.py`, `src/layout.py`, `src/pages.py` y `src/legal.py`, solo con la biblioteca estándar. Se mantiene. La regla «sin paso de compilación obligatorio» se interpreta como «sin npm, sin empaquetador y sin transpilar»: el JS y el CSS se sirven tal cual (el CSS solo se minifica con el propio `build.py`).
- **Producción.** estorkia.com la sirve Cloudflare: un Worker más los recursos estáticos, con el build en cada push a `main` (`wrangler.jsonc`). El formulario va por `worker/contacto.js` con Brevo. Hacer merge a `main` equivale a publicar.
- **Vistas previas.** `python3 src/deploy.py --preview` crea un despliegue borrador en Netlify (sitio estorkia.netlify.app) con una URL propia. No toca estorkia.com ni la producción de Netlify. Es el canal para enseñar cada rama. En esas vistas el formulario no envía (no hay Worker), y se avisa.
- **Política de contenidos de `content.py`.** Hasta ahora los cuatro pasos se explicaban una sola vez, en /como-funciona/. Decisión de los socios (opción A): la portada los cuenta como viaje, con una frase por paso, y /como-funciona/ sigue siendo el detalle de qué hacemos nosotros y qué haces tú.

## 4. Enfoques considerados

| Enfoque | Qué es | A favor | En contra |
|---|---|---|---|
| **1. Escena 2,5D en SVG + GSAP (elegido)** | Capas SVG hechas en código (cielo, orillas, agua, puente por tramos, cigüeña, papeles), cada una con su profundidad, movidas por ScrollTrigger con scrub. Lenis para un scroll suave. | Pesa poco (unos 60 KB gzip de librerías), nítida en cualquier pantalla, editable en el repositorio; la versión estática es el puente terminado. | La profundidad es de capas, no de volumen real. |
| 2. Escena 1 + puente 3D (Three.js) en escritorio | glTF de Blender cargado después del LCP, con el SVG como respaldo. | Efecto «estudio» de verdad. | Unos 170 KB gzip más, dos versiones idénticas del puente que mantener, y el móvil no lo ve nunca. |
| 3. Secuencia de fotogramas renderizada en Blender | 120-180 imágenes en un canvas según el scroll. | El acabado más cinematográfico. | De 1,5 a 4 MB, rompe el LCP en 4G, no se puede editar el texto ni el color y se adapta mal al móvil. Descartado. |

**Decisión de los socios:** enfoque 1. El enfoque 2 queda como rama opcional al final (18). Se decidirá con la 1 ya terminada y midiendo si el 3D aporta algo de verdad.

## 5. Lo que han decidido los socios

- El concepto, la metáfora y el orden de escenas de partida (intro, hero, río de papeles, puente en 4 pasos, sello, test, tipos, «De aquí», equipo, FAQ, pie).
- La opción A para los cuatro pasos (ver la sección 3).
- El enfoque 1, con el 3D como rama opcional.
- **Intro de menos de 1 segundo, dentro del hero.** Sustituye al telón actual de unos 4 s. Con un aleteo, la cigüeña aterriza en la orilla de la empresa con el sobre. Se salta con cualquier tecla, clic o scroll. No sale con «reducir movimiento» y nunca retrasa el titular, que está pintado desde el primer momento. Se mantiene la condición actual de mostrarla solo al llegar desde fuera o al recargar. `src/test-intro.js` se adapta.
- **Nada se publica en estorkia.com sin su visto bueno.** Cada rama se enseña en una vista previa borrador, se ajusta desde la conversación y solo al final pasa a `main`.
- GSAP + ScrollTrigger y Lenis auto-alojados; Three.js solo si compensa.

## 6. Criterios de calidad visual (design-taste-frontend y frontend-design, filtrados por la marca)

La marca manda sobre las dos skills cuando chocan. Por ejemplo, la skill de gusto reserva las escenas de scroll a webs de tecnología, pero aquí la escena es la petición de los socios. Y el crema con coral es un rasgo «genérico» según frontend-design, pero es la marca de Estorkia. De las dos skills se aplica esto:

- **Una sola cosa memorable:** el viaje del puente. Todo lo demás, tranquilo y disciplinado. Nada de fundidos al aparecer en cada sección, nada de parallax sobre el texto, nada de inclinaciones (tilt), carruseles ni pestañas con temporizador.
- **El hero entra una vez al cargar** (`data-enter`). Las escenas ligadas al scroll viven dentro de su propia sección.
- **Capa de hover consistente:** la tarjeta con enlace sube 2 px, el botón «da un paso» al pasar por encima y se hunde al pulsar, y el subrayado se dibuja.
- **Una sección por pantalla** en escritorio (1 o 2 pantallas de alto a 1440 × 900), salvo la escena del puente, que va fijada durante 3 o 4 pantallas.
- **Mismos márgenes a izquierda y derecha;** el contenedor de 1180 px manda.
- **Estructura con sentido:** numeración solo donde hay secuencia (los 4 pasos, las preguntas del test). Las cejas en IBM Plex Mono solo donde aportan información, no encima de cada titular. Y sin «→» de texto: se usa la flecha SVG que ya existe.
- **La tipografía como protagonista:** Inter 800 grande y con tracking negativo en los titulares de escena. Sin resaltar una sola palabra en otro color, salvo la frase de garantía, que es la promesa.
- **Sin testimonios ni cifras inventadas;** marcadores visibles.

## 7. Decisiones de detalle tomadas por Claude (corregibles)

- **Río de papeles = el problema de partida.** La pyme está en su orilla y entre ella y el dinero corre un río de impresos, plazos y requisitos. Es una escena corta, con 1 pantalla de texto y papeles que derivan a distintas velocidades, ligada al scroll pero sin fijarse. Prepara el puente: el primer tramo se apoya en ella.
- **El hero es HTML ligero** (titular, entrada y botones) más una ilustración SVG en línea: la orilla de la empresa con la cigüeña esperando con el sobre. El titular es el LCP. La escena grande del puente es una sección aparte y su JS se ejecuta después de la carga. El viaje es continuo para quien mira (la misma cigüeña y el mismo río), pero técnicamente son tres secciones.
- **Móvil:** el puente también se fija, pero durante unas 2 pantallas en lugar de 3 o 4, con encuadre vertical y los textos de cada paso debajo de la escena. Lenis solo suaviza la rueda del ratón; en táctil, el scroll es el nativo del sistema.
- **«De aquí»:** un mapa estilizado y decorativo de los tres territorios con los límites oficiales (simplificados a partir de datos abiertos del IGN, con su atribución en el pie). Lleva Vitoria-Gasteiz marcada y un texto en HTML que dice lo mismo que el mapa. No es interactivo.
- **Páginas interiores:** entran en este proyecto todas (/como-funciona/, los tipos de ayuda con sus 5 subpáginas, /contacto/, /gracias/, /enlaces/, las legales y la 404), cada una con su rama.
- **Testimonios de `content.py` (David y Elena):** se retiran. No se usan en ninguna página y la regla prohíbe inventarlos. Si fueran reales, vuelven con permiso por escrito del cliente.

## 8. Lo que queda para quien lo construya

El guion detallado, los activos, las librerías y sus versiones exactas, el presupuesto, la estructura de archivos y el orden de ramas están en `docs/rediseno/PLAN.md`. Allí también se marcan como «propuesta» las decisiones de detalle que no han tomado los socios.
