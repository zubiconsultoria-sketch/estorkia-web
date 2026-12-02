# Rediseño de estorkia.com · plan de implementación

> **Para agentes:** SUB-SKILL OBLIGATORIA: usa superpowers:subagent-driven-development (recomendada) o superpowers:executing-plans para ejecutar este plan tarea a tarea. Los pasos usan casillas (`- [ ]`) para el seguimiento. Cada tarea es una rama `rediseno/NN-nombre` y un PR contra `main` que **no se fusiona** sin el visto bueno de los socios.

**Objetivo:** convertir estorkia.com en un único viaje de scroll («La cigüeña lleva la ayuda por el puente») con el nivel de oficio de un estudio, sin perder claridad, accesibilidad ni velocidad.

**Arquitectura:** el generador en Python (`src/*.py` → `public/`) sigue escribiendo todo el HTML con el texto dentro. Las ilustraciones son SVG generados en Python e insertados en el HTML. El movimiento lo añade una capa de módulos JS nativos (`type="module"`) que carga GSAP y Lenis auto-alojados solo cuando se permite el movimiento y después del primer pintado. Cada escena es un módulo que se monta al acercarse a su sección.

**Tecnología:** Python 3.11+ (solo biblioteca estándar), HTML, CSS, JS ES2022 sin empaquetador, GSAP 3.15.1 (núcleo, ScrollTrigger, DrawSVGPlugin y MotionPathPlugin), Lenis 1.3.27, Playwright (ya instalado) para las pruebas, Lighthouse 13.6.0 con `npx` (solo para medir; no se publica). Three.js 0.187.0 solo en la rama opcional 18.

**Diseño:** `docs/rediseno/DISENO.md` (aprobado por los socios el 2 de diciembre de 2026). Las reglas de marca, movimiento, textos, accesibilidad, rendimiento, técnica y flujo están en `CLAUDE.md`.

## Restricciones globales

Todas vienen de `CLAUDE.md` y del diseño. Se aplican a cada tarea aunque no se repitan en ella.

- Colores: marino `#1D3557`, coral `#E76F51` (logo y detalles sobre marino), coral accesible `#B4462A` (texto, enlaces y botones sobre claro), crema `#F7F4EE` de fondo (nunca blanco puro de fondo), blanco solo en tarjetas, cielo `#A8C5DA` solo decorativo, gris azulado `#55657A`.
- Tipografía: Inter 700-800 con tracking negativo en titulares; Atkinson Hyperlegible en el texto; IBM Plex Mono en cejas y etiquetas; Google Fonts con `display=swap`.
- Contenedor de 1180 px; secciones con 120 px de padding vertical (64 px en móvil); radios de 10, 18 y 24 px; separar con filetes, no con sombras; iconos de trazo de 1,8 px a 24 px.
- Logotipo: solo los SVG de `static/assets/img/` sin modificar. El descriptor «consultoría de subvenciones» solo en el hero de la portada.
- Curva `cubic-bezier(.16,1,.3,1)`; microinteracciones de 200-400 ms; entradas de abajo arriba; escenas de scroll con scrub, nunca autoplay largo; intro de menos de 1 s.
- `prefers-reduced-motion: reduce`: todo estático, nada oculto, y no se descarga GSAP ni Lenis.
- Textos: tuteo, frases cortas, títulos en frase normal; ayudas solo por tipos; frase clave «Si no hay subvención, no te cuesta nada.». Prohibido: precios, honorarios, porcentajes, importes, IA o herramientas internas, cifras, clientes o testimonios inventados. Marcadores visibles con `marker()`.
- Accesibilidad: contraste de 4,5:1 (3:1 a partir de 24 px), foco de 3 px en `#B4462A`, objetivos de 44 px, todo usable con teclado, alt, orden de encabezados y un solo H1.
- Rendimiento por página en móvil 4G: LCP < 2,5 s, CLS < 0,05, INP < 200 ms. JS de la carga inicial de la portada ≤ 120 KB gzip, con todo el JS medido (este plan es más estricto que la regla, que solo cuenta el añadido). Lo 3D va aparte, solo en escritorio con WebGL, después del LCP y con imagen de respaldo idéntica.
- Imágenes rasterizadas en AVIF o WebP con `width` y `height`, y `loading="lazy"` fuera del primer pantallazo. Excepción: `share.jpg` (las redes exigen JPG o PNG).
- Librerías en `static/assets/vendor/<nombre>-<versión>/` con su licencia. Sin CDNs salvo Google Fonts. Sin cookies, analítica ni terceros nuevos.
- **Publicación:** `main` despliega estorkia.com (Cloudflare). Nunca push ni merge a `main` sin el visto bueno de los socios. Las vistas previas se hacen **solo** con `python3 src/deploy.py --preview` (despliegue borrador en Netlify). Sin `--preview` se publicaría estorkia.netlify.app: prohibido.

## Puntos de revisión

Son situaciones que el diseño implica pero que ninguna tarea prueba por defecto. Cada una tiene su prueba en la tarea indicada.

1. **Enlace con ancla a una sección que está debajo de una escena fijada** (`/#buscador` desde /enlaces/ y desde el menú): tiene que aterrizar en el titular del test, no a mitad de la escena del puente. La prueba va en la tarea 14.
2. **Girar el móvil o cambiar el tamaño de la ventana a mitad del scroll:** las escenas se recalculan, el puente no se queda a medio fijar y nada se desborda. La prueba va en la tarea 08.
3. **Activar «reducir movimiento» con la página abierta:** las escenas se desmontan y queda la versión estática completa. La prueba va en la tarea 02.
4. **GSAP no carga** (error de red o bloqueado) **o JS desactivado:** la página se ve completa, con todo el texto y los pasos visibles. La prueba va en la tarea 02.
5. **Recorrer con el tabulador la sección fijada del puente:** cada elemento enfocado queda a la vista, por debajo de la cabecera fija, y el foco se ve. La prueba va en la tarea 08.

---

## Punto de partida: inventario (2 de diciembre de 2026)

### Cómo está hecho

| Pieza | Dónde | Qué hace |
|---|---|---|
| Generador | `src/build.py` | Copia `static/` en `public/`, minifica `site.css` y escribe cada página |
| Textos y datos | `src/content.py` | `STEPS`, `TYPES` (5), `TEAM` (Nicolás, Jorge, Andreas), `FAQ` (8), `QUIZ` (5 preguntas), `GUARANTEE`, `SOCIAL`, datos legales, y `QUOTES`, dos testimonios inventados que no se usan |
| Piezas comunes | `src/layout.py` | `head()`, `header()`, `footer()`, `page_hero()`, `cta_band()`, `bridge_rule()`, `hero_art()`, cigüeñas `STAND` y `FLY`, iconos, JSON-LD y `SPLASH_GATE` |
| Páginas | `src/pages.py` y `src/legal.py` | Portada, tipos de ayuda (más 5), cómo funciona, contacto, gracias, enlaces, 404, legales, sitemap, robots y `_redirects` |
| Estilos | `static/assets/site.css` | 42 KB (9 KB gzip). Tokens en `:root` |
| Interacción | `static/assets/site.js` | 12 KB (4,6 KB gzip), sin dependencias |
| Producción | `wrangler.jsonc` y `worker/` | Cloudflare sirve estorkia.com; el formulario va a `/api/contacto` y de ahí a Brevo |
| Vistas previas | `src/deploy.py --preview` | Despliegue borrador en Netlify |
| Pruebas | `src/check.js`, `src/test-intro.js`, `src/test-buscador.js` | Revisión a 1440 y 390 px (errores, desbordes, H1, enlaces, alt, tamaño táctil y JSON-LD), la intro y el test con teclado |

### Secciones por página

- **Portada `/`:** intro (telón), hero (logo con descriptor, H1 «Subvenciones para tu pyme, de la solicitud al cobro.», entrada, 2 botones y garantía, más el puente con cigüeña), test «¿Qué ayudas encajan con tu empresa?» (`#buscador`), garantía en marino con el sello, «Cuatro pasos, un solo equipo» (línea de 4 pasos), divisor de puente, equipo (3 personas con su inicial), FAQ (8) y pie.
- **/como-funciona/:** page-hero, «Qué hacemos nosotros y qué haces tú» (puente que se construye con 4 botones de fase y el detalle de los 4 pasos), divisor, «Lo que te pediremos, sin sorpresas», garantía con sello.
- **/tipos-de-ayuda/:** page-hero, 5 tarjetas, nota, divisor y banda de llamada a la acción. **Cada tipo (5):** page-hero con botón, «Qué se puede financiar», «Cuándo pedirla» y «Lo que te pediremos», divisor, «Otras ayudas que gestionamos» y banda de llamada a la acción.
- **/contacto/:** page-hero, formulario «Reserva tu llamada» (8 campos, día y franja, consentimiento), lateral (te llamamos, email, zona) y divisor.
- **/gracias/ y /404:** mensaje con una cigüeña posada. **/enlaces/:** tarjeta con 5 enlaces grandes y redes. **Legales (3):** page-hero y bloques de texto.

### Componentes

Cabecera fija con menú móvil a pantalla completa; botones `btn-primary`, `btn-ghost` y `btn-sm`; `link` con subrayado que se dibuja; `eyebrow`; `h1`, `h2`, `h3`, `lead` y `statement`; `card` y `grid-types`; `faq details`; `step-line`; `team` y `person`; `trust-head` con `seal`; `band` (llamada a la acción); `bridge_rule`; `page-hero` con `crumbs`; `checks`; `split`; `grid-2`; formulario (`field`, `opt`, `call-when` y `consent`); `quiz`; `biglinks`; `social`; `footer-grid`; `message`; `mini-stork`; `ph-marker`; `note`.

### Animaciones que ya existen

| Nombre | Dónde | Disparador | Qué pasa | Qué hacemos con ella |
|---|---|---|---|---|
| Intro (splash) | portada | Carga, solo al llegar desde fuera o al recargar | Telón marino con el logo y la cigüeña cruzando (3,6 s; se cierra sola a los 4,8 s o con Esc) | Se sustituye por la intro de menos de 1 s (tarea 06) |
| Puente del hero | portada | Carga | El puente se dibuja, la cigüeña llega y se posa, y luego cabecea cada 5 s sin parar | Se sustituye por la escena del hero; sin bucles infinitos |
| `data-enter` | todas | Carga | Los hijos suben 18 px, escalonados cada 90 ms | Se mantiene como entrada única del hero |
| View transitions | todas | Navegación | La página sale y entra en 0,35 s; la cabecera persiste | Se mantienen (tarea 05) |
| `data-bridge` | divisores | Al aparecer (IO 0,6) | El puente se dibuja y una cigüeña se posa | Se mantiene en interiores; sale de la portada |
| `data-build` | /como-funciona/ | Autoplay cada 1,7 s, en bucle | El puente se construye por fases | Se sustituye por scrub (tarea 15): incumple «nunca autoplay» |
| `data-finder` | portada | Interacción | Pregunta a pregunta, barra de progreso y resultado | Se mantiene la lógica y se rediseña (tarea 10) |
| Microinteracciones | todas | Hover y foco | Botones, enlaces, tarjetas, FAQ, menú y cabecera con borde al hacer scroll | Se unifican en la capa de hover (tarea 05) |

### Peso actual medido

Medido con Playwright a 390 px, con `public/` generado y sin las fuentes:

| Página | Archivos | Bruto | gzip |
|---|---|---|---|
| `/` | 8 | 167,7 KB | 41,5 KB |
| /como-funciona/ | 6 | 111,4 KB | 27,4 KB |
| /tipos-de-ayuda/ y cada tipo | 5 | 81,5 KB | 21,8 KB |
| /contacto/ | 5 | 81,5 KB | 22,2 KB |
| /enlaces/ | 4 | 82,9 KB | 22,3 KB |
| Legales, /gracias/ y 404 | 5 | 73-77 KB | 20-21 KB |

Fuentes de Google (subconjunto latino): Inter variable 48,4 KB, Atkinson 400 y 700 11,2 y 11,4 KB, Plex Mono 10,1 KB. Unos 81 KB en total por página. JS actual: 4,6 KB gzip. Imágenes rasterizadas: ninguna (`share.jpg` solo la usan las redes).

---

## Guion de la portada

He mantenido el orden que propusisteis, con un ajuste: la intro ya no es una pantalla aparte, sino el primer segundo del hero. El orden sigue el viaje: el problema (el río), la solución (el puente), la promesa al llegar (el sello), la acción (el test) y después el detalle y la confianza (tipos, «De aquí», equipo y FAQ).

Notas sobre el guion:
- Las frases marcadas con † son propuesta de Claude y las tienen que aprobar los socios.
- Todas las escenas tienen su texto en HTML (SEO y lectores de pantalla); el SVG va con `aria-hidden` salvo el mapa.
- «Scrub» significa ligado a la posición del scroll.

| # | Escena | Objetivo | Texto | Qué se mueve y con qué disparador | Móvil (≤ 900 px) | Sin movimiento |
|---|---|---|---|---|---|---|
| E0 | Intro (dentro del hero) | Presentar la cigüeña sin hacer esperar | Ninguno | Carga, solo con `html.with-splash`: un velo marino se abre en 450 ms mientras la cigüeña da un aleteo y aterriza en la orilla de la empresa con el sobre (total ≤ 900 ms). Cualquier `keydown`, `pointerdown`, `wheel` o `touchstart` la termina | Igual, con la cigüeña a escala 0,7 | No existe: la cigüeña ya está posada |
| E1 | Hero | Qué hacemos, para quién y la garantía, en el primer pantallazo | Logo con descriptor; ceja «Consultoría de subvenciones · Vitoria-Gasteiz»; H1 «Subvenciones para tu pyme, de la solicitud al cobro.»; entrada actual; botones «Pide tu estudio de ayudas» y «Ver tipos de ayuda»; «Si no hay subvención, no te cuesta nada.» | Carga: `data-enter` (una vez). Scrub en el tramo final del hero (del 60 % al 100 % de la salida): la cigüeña despega con el sobre y las capas de la orilla se desplazan a distinta profundidad (el texto no se mueve) | La ilustración va **debajo** del texto, a un máximo de 38 vh; los botones a todo el ancho | Ilustración fija: la orilla con la cigüeña posada |
| E2 | Río de papeles | Nombrar el problema: el papeleo separa la empresa del dinero | H2 † «Entre tu proyecto y la ayuda hay un río de papeles». Texto † «Memorias, plazos, requisitos, facturas. Las ayudas existen, pero llegar a ellas cuesta. Nosotros tendemos el puente.» | Scrub sin fijar: 10 papeles (impreso, calendario, sello, factura, carpeta) derivan de derecha a izquierda a 3 velocidades según su profundidad; la cigüeña cruza por encima; al final se ve el primer pilar del puente | 6 papeles con la mitad de recorrido | Composición estática de los papeles sobre el agua |
| E3 | El puente en 4 pasos | El momento memorable: el viaje hasta el cobro | H2 † «Cuatro tramos, un solo equipo». Una frase por paso †: Estudio «Vemos qué ayudas encajan con tu proyecto.»; Solicitud «La pedimos por ti, con todos los papeles.»; Justificación «Demostramos lo que has hecho y pagado.»; Cobro «El dinero llega a tu cuenta.». Enlace «Ver cómo funciona» | **Fijado** durante 300 % de la altura de la ventana con scrub 0,6. Línea de tiempo: en cada cuarto se dibuja un tramo (tablero con DrawSVG, después el arco, después los tirantes) y la cigüeña avanza con el sobre por la curva (MotionPath); el paso activo pasa de gris a marino con su número en mono («Paso 2 de 4»). Al final, el sobre llega a la orilla del dinero y aparece el círculo verde de cobrado | Fijado durante 200 %; el encuadre es el puente a todo el ancho arriba y el paso activo debajo; solo cambia el texto del paso | Sin fijar: el puente terminado con la cigüeña en la orilla del dinero y la lista `<ol>` de los 4 pasos completa |
| E4 | Sello de garantía | La promesa, justo al llegar | Ceja «Nuestra garantía»; frase «Si no hay subvención, no te cuesta nada.»; texto actual; botón | Scrub corto (de la entrada de la sección hasta su 40 %): el sello pasa de escala 1,15 y −8° a 1 y 0° como un estampado; las palabras de la frase pasan de 35 % a 100 % de opacidad una a una | Igual | Sello en su sitio y frase completa |
| E5 | Test de 60 s | Pasar a la acción sin compromiso | Textos actuales del test (`QUIZ`) | Solo interacción: la pregunta entra en 300 ms, la barra avanza y el resultado cambia (como hoy). Nada ligado al scroll | Igual que hoy | Sin transiciones |
| E6 | Tipos de ayuda | Que cada pyme se reconozca | H2 † «Cinco tipos de ayuda para lo que quieres hacer»; tarjetas con `name`, `short` y «Qué financia» | Solo hover: la tarjeta sube 2 px, el icono redibuja su trazo (300 ms) y la flecha avanza 4 px. Nada se mueve con el scroll | Lista de 1 columna | Sin hover animado |
| E7 | «De aquí» | Cercanía: estamos en Vitoria-Gasteiz y trabajamos en Euskadi | H2 † «De aquí, para empresas de aquí». Texto: «Estamos en Vitoria-Gasteiz. Trabajamos con pymes de Álava, Bizkaia y Gipuzkoa, por videollamada o en tu empresa.» | Scrub sin fijar: el contorno de los tres territorios se dibuja; Álava, Bizkaia y Gipuzkoa se rellenan en orden y la chincheta de Vitoria-Gasteiz cae (de −12 px a 0) | El mapa encima del texto, al 100 % del ancho | Mapa completo, con la chincheta |
| E8 | Equipo | Personas, no una gestoría anónima | H2 «Tres personas detrás de tu expediente»; texto actual; nombres y cargo | Solo hover en cada persona (el retrato o la inicial se acerca a 1,03) | 1 columna | Estático |
| E9 | Preguntas frecuentes | Resolver dudas sin llamar | `FAQ` actual | Al abrir: la respuesta se despliega en 300 ms (`interpolate-size` donde exista; si no, sin animación) | Igual | Sin animación |
| E10 | Pie | Cerrar el viaje y dar el siguiente paso | Banda «Pide tu estudio de ayudas» con su texto y botón; pie actual | Scrub corto en la banda: la cigüeña aterriza en la orilla del dinero con una moneda y se completa el último trozo de puente | Igual, más pequeño | Cigüeña posada con la moneda |

## Páginas interiores: cómo heredan el lenguaje

La regla es: **misma gramática y menos volumen**. Las páginas interiores no tienen escenas fijadas. Como mucho llevan una ilustración del sistema y un único momento ligado al scroll.

- **Page-hero común (todas):** breadcrumbs, ceja, H1 grande de Inter 800 con tracking −0,03 em y entrada `data-enter`. A la derecha (debajo en móvil) va medio arco de puente con la cigüeña posada, generado por `ilustraciones.puente_mini()`. Se dibuja una vez al cargar (≤ 900 ms).
- **/como-funciona/:** retoma **el mismo puente terminado** de la portada como cabecera de la sección de pasos. En escritorio, el puente se queda pegado arriba (`position: sticky`, sin pin de GSAP) mientras se leen los 4 capítulos (qué hacemos y qué haces tú), y el tramo del capítulo visible se resalta en coral (scrub). En móvil, cada capítulo lleva encima su tramo, estático. Se eliminan los botones de fase y el autoplay. Se mantienen «Lo que te pediremos» y la garantía con el sello (estampado como en E4).
- **/tipos-de-ayuda/:** las 5 tarjetas de E6 en grande (2 columnas en escritorio). **Cada tipo:** su icono grande (64 px, trazo de 1,8 px a escala) se dibuja al cargar; después el contenido actual, ya sin divisor de puente, y para terminar «Otras ayudas» con las tarjetas de E6 y la banda.
- **/contacto/:** sin movimiento de scroll. Microinteracciones del formulario: foco, error bajo cada campo y botón que se hunde al pulsar. En el lateral, la cigüeña posada con el sobre, «esperando tu proyecto».
- **/gracias/:** la cigüeña aterriza con el sobre (una vez, ≤ 900 ms) y aparece el círculo de recibido.
- **/enlaces/:** tarjeta actual con el estilo nuevo; entrada única.
- **Legales:** solo el page-hero sin ilustración y el texto; ningún movimiento.
- **404:** la cigüeña posada que mira a un lado y a otro (un giro de cabeza al cargar, nunca en bucle) y «Esta página no ha llegado a su destino.».
- **Navegación entre páginas:** view transitions actuales. La cabecera y el logo persisten (`view-transition-name`).

## Activos

| Activo | Origen | Formato | Tamaño | Peso máximo |
|---|---|---|---|---|
| Cigüeña en vuelo con sobre o moneda (ala arriba y ala abajo) | SVG en código, `src/ilustraciones.py` (a partir de `FLY`) | SVG en línea | viewBox 132 × 84 | 3 KB gzip |
| Cigüeña posada con sobre o moneda | SVG en código (a partir de `STAND`) | SVG en línea | viewBox 60 × 80 | 2 KB gzip |
| Orilla de la empresa (nave, árbol y muelle) y orilla del dinero (casa con tejado, alcancía y moneda) | SVG en código | SVG en línea | viewBox 1440 × 720 por capa | 6 KB gzip las dos |
| Puente por tramos (tablero, arco, tirantes y pilares; `data-tramo` 0-3) | SVG en código (a partir de `build_svg()`) | SVG en línea | viewBox 1440 × 720 | 4 KB gzip |
| Río (3 franjas de olas) y cielo (sol cielo y 2 nubes) | SVG en código | SVG en línea | viewBox 1440 × 720 | 2 KB gzip |
| Papeles (5 modelos × 2 variantes) | SVG en código | `<symbol>` en línea + `<use>` | 64 × 80 cada uno | 3 KB gzip |
| Puente mini (page-hero interior) | SVG en código | SVG en línea | viewBox 480 × 240 | 1,5 KB gzip |
| Mapa de Euskadi (Álava, Bizkaia y Gipuzkoa) | Límites provinciales del IGN (datos abiertos, CC BY 4.0) simplificados con `design/scripts/mapa.py` | SVG archivo `static/assets/img/ilustraciones/euskadi.svg` | viewBox 600 × 420 | 12 KB gzip |
| Sello | Existente (`sello.svg`) optimizado en la tarea 09 (precisión de 1 decimal) | SVG | 150 × 150 | 4 KB gzip |
| Retratos del equipo (si los socios eligen fotos) | Sesión de fotos real, retocada en Canva | AVIF + WebP en `static/assets/img/equipo/` | 480 y 960 px de ancho, 4:5 | 45 KB AVIF y 70 KB WebP cada uno |
| Retratos ilustrados (si los socios eligen ilustración) | Canva, exportado a SVG | SVG | 240 × 300 | 8 KB gzip cada uno |
| Imagen para redes `share.jpg` | Canva (portada del puente con la cigüeña y el logo) | JPG | 1200 × 630 | 120 KB |
| Póster del puente 3D (solo rama 18) | Blender (render de la misma cámara que el glTF) | AVIF + WebP | 1600 × 1000 | 90 KB AVIF y 140 KB WebP |
| Puente 3D (solo rama 18) | Blender, low poly con materiales planos y sin texturas | `.glb` en `static/assets/3d/` | Hasta 15.000 triángulos | 350 KB |
| Fuentes de diseño | Blender (`.blend`), enlaces a Canva y SVG de trabajo | En `design/` (no se publica) | — | — |

## Librerías

| Librería | Versión exacta (publicada) | Archivos | gzip | Licencia | Por qué |
|---|---|---|---|---|---|
| GSAP | 3.15.1 (4 de noviembre de 2026) | `gsap.min.js` | 28,4 KB | Standard «no charge» de GSAP: gratis, también para uso comercial | Línea de tiempo y scrub fiables en todos los navegadores. Es el estándar para escenas de scroll |
| ScrollTrigger | 3.15.1 | `ScrollTrigger.min.js` | 18,0 KB | Igual que GSAP | Fijado, scrub y recálculo al cambiar el tamaño; resuelve los puntos de revisión 2 y 5 mejor que hacerlo a mano |
| DrawSVGPlugin | 3.15.1 | `DrawSVGPlugin.min.js` | 2,2 KB | Igual que GSAP | Dibuja el puente, el mapa y los iconos por porcentaje del trazo |
| MotionPathPlugin | 3.15.1 | `MotionPathPlugin.min.js` | 9,7 KB | Igual que GSAP | La cigüeña sigue la curva del arco con su orientación |
| Lenis | 1.3.27 (15 de octubre de 2026) | `lenis.min.js` + `lenis.css` | 5,4 + 0,3 KB | MIT | Scroll suave con rueda de ratón, sincronizado con ScrollTrigger; en táctil se queda el nativo |
| Three.js | 0.187.0 (30 de octubre de 2026) | `three.module.min.js` + `GLTFLoader.js` | ≈ 170 KB (medir en la tarea 18) | MIT | Solo en la rama 18, y solo si el 3D compensa |
| Lighthouse | 13.6.0 (27 de octubre de 2026) | Con `npx`, no se publica | — | Apache-2.0 | Medir LCP, CLS y TBT en móvil |

Sobre las versiones:
- Lenis 1.3.28 y posteriores tienen menos de dos semanas: no se usan.
- Total en la carga de la portada: 28,4 + 18,0 + 2,2 + 9,7 + 5,4 = **63,7 KB**. Con `site.js` (4,6 KB) y las escenas (≤ 25 KB entre todas) quedan **≤ 94 KB**. El margen hasta 120 KB es de 26 KB.

## Presupuesto de rendimiento

| Página | JS inicial gzip | CSS gzip | Ilustración en línea gzip | Total sin fuentes | LCP (Lighthouse móvil) | CLS | TBT (en lugar de INP) |
|---|---|---|---|---|---|---|---|
| `/` | ≤ 120 KB (sin el 3D) | ≤ 16 KB | ≤ 25 KB | ≤ 190 KB | < 2,5 s | < 0,05 | < 200 ms |
| /como-funciona/ | ≤ 70 KB | ≤ 16 KB | ≤ 8 KB | ≤ 110 KB | < 2,0 s | < 0,05 | < 150 ms |
| Tipos (hub y 5) | ≤ 45 KB | ≤ 16 KB | ≤ 4 KB | ≤ 80 KB | < 2,0 s | < 0,05 | < 150 ms |
| Contacto, gracias, enlaces y 404 | ≤ 45 KB | ≤ 16 KB | ≤ 4 KB | ≤ 80 KB | < 2,0 s | < 0,05 | < 150 ms |
| Legales | ≤ 10 KB | ≤ 16 KB | 0 | ≤ 45 KB | < 1,8 s | < 0,05 | < 100 ms |
| 3D (rama 18, solo escritorio) | +≤ 200 KB después del LCP | — | — | +≤ 550 KB con el `.glb` | sin cambios | sin cambios | — |

**Cómo se mide** (en cada rama, ver «Cierre de cada rama»):
1. `node src/test-rendimiento.js` suma el gzip de cada recurso servido desde `public/` hasta `load` + 3 s, a 390 × 844. También mide el CLS con `PerformanceObserver('layout-shift')` mientras recorre toda la página. Además, emula 4× de CPU con CDP, pulsa opciones del test y mide la `duration` máxima de las entradas `event` (INP de laboratorio, < 200 ms). Falla si se pasa alguna cifra de la tabla.
2. Lighthouse 13.6.0 en modo móvil (perfil por defecto: 4G lento y CPU 4×) contra `python3 -m http.server -d public 8080`. Se guardan los informes en `shots/NN/lighthouse/` (ignorado por git) y las cifras en el PR.
3. Después de publicar: Search Console, en Core Web Vitals (datos reales), a los 28 días.

## Estructura de archivos nueva

```
src/
  build.py              + une static/assets/css/*.css en assets/site.css y pone huella (?v=) a CSS y JS
  layout.py             + Ctx.asset(), page_hero() con puente mini, carga de módulos
  ilustraciones.py      NUEVO: SVG de la cigüeña, orillas, puente, río, papeles y puente mini
  content.py            + textos de escenas (ESCENAS), − QUOTES
  pages.py              portada por escenas; interiores
  test/servidor.js      NUEVO: servidor de pruebas compartido (sale de check.js)
  test-movimiento.js    NUEVO: reducir movimiento, sin JS, GSAP bloqueado y cambio en caliente
  test-escenas.js       NUEVO: estados de cada escena por posición de scroll
  test-rendimiento.js   NUEVO: presupuesto, CLS e INP de laboratorio
  test-intro.js         adaptado a la intro de menos de 1 s
static/assets/
  css/tokens.css base.css componentes.css motion.css escenas.css paginas.css   (fuentes de site.css)
  js/main.js            módulo de entrada: decide si hay movimiento y monta escenas
  js/motion/preferencias.js cargar.js scroll.js
  js/scenes/intro.js hero.js rio.js puente.js sello.js mapa.js pie.js como-funciona.js
  js/ui/*.js            menú, test, formulario y FAQ (lo que hoy está en site.js)
  vendor/gsap-3.15.1/   gsap.min.js ScrollTrigger.min.js DrawSVGPlugin.min.js MotionPathPlugin.min.js LICENSE.md
  vendor/lenis-1.3.27/  lenis.min.js lenis.css LICENSE
  vendor/three-0.187.0/ (solo rama 18)
  3d/                   puente.glb (solo rama 18)
  img/ilustraciones/    euskadi.svg
  img/equipo/           retratos (según decidan los socios)
design/                 NO se publica (está fuera de static/)
  blender/ canva/enlaces.md svg/ scripts/mapa.py fuentes/euskadi-ign.geojson LEEME.md
```

**Cómo se cargan los módulos sin compilar:**
- Cada página lleva `<script type="module" src=".../assets/js/main.js?v=HASH">`. Es diferido por naturaleza y no bloquea el pintado.
- `main.js` importa `./ui/*.js` (siempre) y, si `preferencias.reduced` es `false`, llama a `cargar.loadMotion()`. Esta función inserta los `<script>` UMD de `vendor/` en orden con `requestIdleCallback` (o `setTimeout(…, 1)` como respaldo) después de `load`, y devuelve `{ gsap, ScrollTrigger }` ya con los plugins registrados.
- Cada `<section data-scene="nombre">` se monta con `import('./scenes/nombre.js')` cuando está a una pantalla de distancia (IntersectionObserver, `rootMargin: '100% 0px'`).
- Sin `type="module"` (navegadores muy viejos) la página funciona igual: todo el contenido está en el HTML.
- `site.js` desaparece cuando todo su contenido se ha movido a `js/ui/` (tarea 01).

---

## Orden de trabajo y dependencias

Cada rama sale de la anterior y abre un PR contra `main`. En la descripción va un enlace de comparación con la rama anterior para ver solo su cambio. **Ningún PR se fusiona** hasta que los socios den el visto bueno final. Entonces se fusiona `rediseno/17-interiores` (que contiene todo) y, si se aprueba, `rediseno/18-3d`.

```
00 plan ─ 01 cimientos ─ 02 motor ─ 03 contenido ─ 04 ilustraciones ─ 05 sistema ─ 06 intro-hero
  ─ 07 rio ─ 08 puente ─ 09 sello ─ 10 test ─ 11 tipos ─ 12 de-aqui ─ 13 equipo-faq-pie
  ─ 14 portada-completa ─ 15 como-funciona ─ 16 tipos-de-ayuda ─ 17 interiores ─ (18 3d, opcional)
```

Dependencias reales:
- La 03 solo depende de la 01, y las de la 09 a la 13 solo dependen de la 05. Se hacen en cadena para no pisarse en `pages.py` y en el CSS.
- La 14 necesita de la 06 a la 13.
- De la 15 a la 17 necesitan la 05 y la 08 (el puente) y la 14 (el presupuesto ya medido).
- La 18 necesita la 17 y la decisión de los socios.

### Cierre de cada rama (procedimiento común, a partir de la 01)

- [ ] `python3 src/build.py`. Esperado: «N archivos generados en public/».
- [ ] `node src/check.js shots/NN`. Esperado: sin filas con errores, desbordes, H1 ≠ 1, enlaces rotos, alt ausente ni objetivos pequeños.
- [ ] `node src/test-movimiento.js`, `node src/test-escenas.js`, `node src/test-rendimiento.js`, `node src/test-intro.js` y `node src/test-buscador.js`. Esperado: todas las líneas en «ok» y salida con código 0.
- [ ] Lighthouse móvil de las páginas tocadas:

```bash
python3 -m http.server -d public 8080
```

```bash
CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())") npx -y lighthouse@13.6.0 http://localhost:8080/ --form-factor=mobile --chrome-flags="--headless --no-sandbox" --output=json --output=html --output-path=shots/NN/lighthouse/portada
```

  Esperado: LCP, CLS y TBT dentro del presupuesto. Accesibilidad = 100.
- [ ] Capturas a 1440 × 900 y 390 × 844 (en `shots/NN/`, que genera `check.js`) y, en escenas, a 0, 25, 50, 75 y 100 % de su recorrido (`test-escenas.js` con una carpeta como argumento). Se revisan a mano con la lista de la sección 6 del diseño.
- [ ] Recorrido con teclado: el tabulador desde el enlace para saltar al contenido hasta el pie; el foco se ve siempre.
- [ ] `python3 src/deploy.py --preview` y apuntar la URL borrador.
- [ ] Commit y `git push -u origin rediseno/NN-nombre`. PR contra `main` con: qué cambia, la URL de la vista previa, las capturas, las cifras de Lighthouse y la casilla «Visto bueno de los socios: pendiente».

---

### Task 0 · Tarea 00: plan (esta rama)

**Archivos:** crear `CLAUDE.md`, `docs/rediseno/DISENO.md` y `docs/rediseno/PLAN.md`.

- [x] Inventario y medición (en la sección «Punto de partida» de este documento).
- [x] Documento de diseño aprobado por los socios.
- [ ] Commit, push y PR `rediseno/00-plan` contra `main`, sin fusionar.

### Task 1 · Tarea 01: cimientos (sin cambio visible)

**Archivos:**
- Crear: `static/assets/css/{tokens,base,componentes,motion,escenas,paginas}.css`, `static/assets/js/main.js`, `static/assets/js/ui/{cabecera,menu,buscador,formulario,anio}.js`, `src/test/servidor.js`, `src/test-rendimiento.js` y `design/LEEME.md`.
- Modificar: `src/build.py`, `src/deploy.py` (sin `--preview` pide escribir «publicar» para continuar), `src/layout.py` (`head()` y `Ctx`), `src/check.js`, `src/test-intro.js` y `src/test-buscador.js` (que usen `test/servidor.js`), y `.gitignore` (+ `shots/`, ya está).
- Borrar: `static/assets/site.css` y `static/assets/site.js` (su contenido se reparte sin cambios).

**Interfaces:**
- Produce `Ctx.asset(target: str) -> str`: lo mismo que `href()` más `?v=` con los 8 primeros caracteres del SHA-1 del archivo en `public/`.
- Produce `build.bundle_css(dir: Path) -> str`: une en el orden tokens, base, componentes, motion, escenas y paginas, minifica con el `minify_css` actual y escribe `public/assets/site.css`. Borra `public/assets/css/`.
- Produce `src/test/servidor.js`: `module.exports = { ROOT, serve(route) }`, con el mismo comportamiento que el servidor de `check.js`.
- Produce los módulos `js/ui/*.js`: cada uno `export function init(): void`. `main.js` los importa y los llama.

- [ ] **Paso 1: prueba que falla.** `src/test-rendimiento.js` con el presupuesto de la tabla. Mientras exista el archivo `static/assets/site.js`, debe fallar con «site.js todavía existe».

```js
ok(!fs.existsSync(path.join(ROOT, 'assets/site.js')), 'site.js todavía existe');
ok(kb('/', 'js') <= 120, `/: JS inicial ${kb('/', 'js')} KB ≤ 120`);
ok(cls('/') < 0.05, `/: CLS ${cls('/')} < 0,05`);
ok(pageTotal('/legal') <= 45, '...'); // una línea por fila de la tabla de presupuesto
```

- [ ] **Paso 2:** `node src/test-rendimiento.js`. Esperado: FALLA «site.js todavía existe».
- [ ] **Paso 3:** dividir el CSS y el JS. Esto incluye `bundle_css`, `Ctx.asset` y `<script type="module">` en `head()`. El JS va sin el `defer` clásico; la interacción queda igual.
- [ ] **Paso 4:** `python3 src/build.py && node src/test-rendimiento.js && node src/check.js shots/01 && node src/test-buscador.js && node src/test-intro.js`. Esperado: todo «ok» y las capturas idénticas a las de `main` (compararlas por píxeles con `shots/main/`, generada antes desde `main`, con un 0,1 % de tolerancia).
- [ ] **Paso 5:** cierre de la rama.

### Task 2 · Tarea 02: motor de movimiento

**Archivos:**
- Crear: `static/assets/vendor/gsap-3.15.1/*` y `static/assets/vendor/lenis-1.3.27/*` (copiados de los paquetes npm con su licencia), `static/assets/js/motion/{preferencias,cargar,scroll}.js` y `src/test-movimiento.js`.
- Modificar: `static/assets/js/main.js` y `static/assets/css/motion.css`.

**Interfaces:**
- `preferencias.js`: `export const reduced: boolean` y `export function onChange(cb: (reduced: boolean) => void): void`.
- `cargar.js`: `export function loadScript(src: string): Promise<void>` y `export function loadMotion(): Promise<{ gsap, ScrollTrigger }>`. Registra ScrollTrigger, DrawSVGPlugin y MotionPathPlugin. En las escenas con scrub se usa `ease: 'none'`; en GSAP, las microinteracciones usan `'power3.out'`, el equivalente más cercano a la curva de marca (que se usa en CSS).
- `scroll.js`: `export function startLenis(gsap, ScrollTrigger): Lenis | null`. Devuelve `null` si `matchMedia('(pointer: coarse)')` o `reduced`. Sincroniza con `lenis.on('scroll', ScrollTrigger.update)` y `gsap.ticker`.
- `main.js`: `registerScene(name: string)` lee `[data-scene]` y monta `import(\`./scenes/${name}.js\`)`. La firma de cada escena: `export default function mount(root: HTMLElement, ctx: { gsap, ScrollTrigger, mobile: boolean }): () => void` (devuelve la limpieza). Con `onChange(true)` llama a todas las limpiezas, `ScrollTrigger.killAll()` y `lenis.destroy()`.
- Clase en `<html>`: `motion-on` cuando el motor está montado. **El CSS nunca oculta nada si `.motion-on` no está.**

- [ ] **Paso 1: pruebas que fallan** en `src/test-movimiento.js` con una escena de prueba `data-scene="demo"`, que solo existe con `build.py --demo`:

```js
// reducir movimiento
ok(!requested.some((u) => /vendor\//.test(u)), 'reducido: no se descarga vendor/');
ok(await hiddenCount(p) === 0, 'reducido: nada con opacity 0 o visibility hidden dentro de main');
// sin JS y con vendor bloqueado (punto de revisión 4)
ok(await hiddenCount(pNoJs) === 0, 'sin JS: nada oculto');
ok(await hiddenCount(pBlocked) === 0 && errs.length === 0, 'vendor bloqueado: nada oculto y sin errores sin capturar');
// cambio en caliente (punto de revisión 3)
await p.emulateMedia({ reducedMotion: 'reduce' });
ok(await p.evaluate(() => !document.documentElement.classList.contains('motion-on') && !document.querySelector('.pin-spacer')), 'cambio en caliente: escenas desmontadas');
// con movimiento
ok(await p.evaluate(() => typeof gsap === 'object' && !!ScrollTrigger), 'con movimiento: GSAP cargado después de load');
```

- [ ] **Paso 2:** `node src/test-movimiento.js`. Esperado: FALLA en «con movimiento: GSAP cargado».
- [ ] **Paso 3:** implementar `preferencias`, `cargar`, `scroll`, `main` y la escena demo, y copiar `vendor/` desde los tarballs de npm (`gsap@3.15.1` y `lenis@1.3.27`), con `LICENSE` incluida.
- [ ] **Paso 4:** `node src/test-movimiento.js`. Esperado: todo «ok». `node src/test-rendimiento.js`. Esperado: la portada sigue ≤ 120 KB de JS (unos 69 KB).
- [ ] **Paso 5:** cierre de la rama (la demo no se publica: `build.py` sin `--demo`).

### Task 3 · Tarea 03: contenido de las escenas

**Archivos:** modificar `src/content.py` y `src/pages.py`. Crear `src/test-contenido.py`.

**Interfaces:**
- Produce `content.ESCENAS: dict`, con las claves `rio`, `puente` y `de_aqui`, y cada valor `{'h2': str, 'texto': str}`. `puente` lleva además `pasos: list[str]` con 4 frases.
- Produce `content.TIPOS_H2: str`.
- Retira `QUOTES` y las variables `quotes` y `avatar` de `pages.home()`.

- [ ] **Paso 1: prueba que falla** `src/test-contenido.py`:

```python
assert not hasattr(content, 'QUOTES')
assert len(content.ESCENAS['puente']['pasos']) == 4
PROHIBIDO = re.compile(r'\d+\s?%|€|euros?|honorario|precio|tarifa|\bIA\b|inteligencia artificial|automatiz', re.I)
for f in public.rglob('*.html'): assert not PROHIBIDO.search(texto_visible(f)), f  # texto_visible: html.parser sin <script>, <style> ni atributos
```

- [ ] **Paso 2:** `python3 src/test-contenido.py`. Esperado: FALLA en `QUOTES`.
- [ ] **Paso 3:** escribir los textos † del guion en `ESCENAS` y `TIPOS_H2` y retirar `QUOTES`.
- [ ] **Paso 4:** `python3 src/build.py && python3 src/test-contenido.py`. Esperado: sin errores.
- [ ] **Paso 5:** cierre de la rama. En el PR va la lista de frases † para que la aprueben los socios.

### Task 4 · Tarea 04: ilustraciones

**Archivos:**
- Crear: `src/ilustraciones.py`, `design/svg/` (las mismas ilustraciones como archivos de trabajo), `design/scripts/mapa.py`, `design/fuentes/euskadi-ign.geojson`, `static/assets/img/ilustraciones/euskadi.svg` y `src/test-ilustraciones.py`.
- Modificar: `src/layout.py` (`STAND`, `FLY` y `hero_art` pasan a `ilustraciones.py`) y `src/pages.py` (página de muestras `muestras/index.html`, `noindex`, solo con `build.py --muestras`, para revisar las ilustraciones en la vista previa).

**Interfaces** (todas devuelven `str` con el marcado SVG):
- `stork_fly(carry: Literal['sobre', 'moneda', None] = 'sobre') -> str`: un grupo `<g class="stork-fly">` con las alas `.w` y `.wf`.
- `stork_stand(carry=...) -> str`.
- `orilla(lado: Literal['empresa', 'dinero']) -> str`: un `<g data-depth="0.2|0.5|1">` por capa.
- `puente_tramos() -> str`: 4 `<g data-tramo="i">` con `.deck`, `.arch`, `.hanger` y `.pier`, más `<path id="ruta-cigüeña">` para MotionPath.
- `rio() -> str`, `papeles(n: int, seed: int = 7) -> str` (posiciones deterministas) y `puente_mini() -> str`.
- `escena(svg_id: str, *partes: str, viewbox='0 0 1440 720') -> str`: envuelve con `<svg aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">`.
- `mapa.py`: lee el GeoJSON, simplifica (Douglas-Peucker, tolerancia 0,002°), proyecta (UTM 30N aproximada lineal) y escribe 3 `<path id="alava|bizkaia|gipuzkoa">` y `<circle id="vitoria">`, con `role="img"` y `<title>`.

- [ ] **Paso 1: prueba que falla** `src/test-ilustraciones.py`: cada función devuelve XML válido (`xml.dom.minidom.parseString` dentro de `<svg>`); `len(gzip(escena(...))) ≤` el peso máximo de la tabla de activos; ningún `fill` o `stroke` fuera de la paleta (`#1D3557`, `#E76F51`, `#B4462A`, `#F7F4EE`, `#FFFFFF`, `#A8C5DA`, `#55657A`, `currentColor`, `none` o `var(--…)`); `stroke-width` de los iconos = 1.8.
- [ ] **Paso 2:** `python3 src/test-ilustraciones.py`. Esperado: FALLA en el import.
- [ ] **Paso 3:** dibujar. Se parte de las cigüeñas actuales y se añade el sobre: un rectángulo crema con la solapa en coral, colgado del pico. Sin bebés ni hatillos.
- [ ] **Paso 4:** `python3 src/test-ilustraciones.py && python3 src/build.py --muestras && node src/check.js shots/04 /muestras/`. Esperado: sin errores; revisar las capturas.
- [ ] **Paso 5:** cierre de la rama (la vista previa se hace con `--muestras`).

### Task 5 · Tarea 05: sistema visual común

**Archivos:** modificar `static/assets/css/{tokens,base,componentes,motion}.css`, `src/layout.py` (`header`, `footer`, `page_hero` con `puente_mini()`, `cta_band`) y `static/assets/js/ui/cabecera.js`. Crear `src/test-sistema.js`.

**Interfaces:**
- Tokens en `:root`: `--ease: cubic-bezier(.16,1,.3,1)`, `--t-fast: 200ms`, `--t: 300ms`, `--t-slow: 400ms`, `--r-btn: 10px`, `--r-card: 18px`, `--r-hero: 24px`, `--pad-section: 120px` (64 px en ≤ 700 px), `--focus: 3px solid #B4462A`.
- Escala de titulares: `h1` `clamp(2.5rem, 6vw, 5.5rem)`/0.98, −0.035 em; `h2` `clamp(2rem, 4.2vw, 3.75rem)`/1.02, −0.03 em; `statement` `clamp(2.25rem, 5.5vw, 5rem)`.
- Capa de hover: `a.card` sube 2 px con borde marino; `.btn:hover` sube 1 px y `:active` baja 1 px y escala 0,98; `.link` subraya de 0 a 100 %. Todo a `var(--t)` con `var(--ease)`.

- [ ] **Paso 1: prueba que falla** `src/test-sistema.js`:

```js
ok(await focusOutline(p, '.btn-primary') === '3px solid rgb(180, 70, 42)', 'foco de 3 px en #B4462A');
ok(await bodyBg(p) === 'rgb(247, 244, 238)', 'fondo crema');
ok(await transformOnHover(p, 'a.card') === 'matrix(1, 0, 0, 1, 0, -2)', 'tarjeta sube 2 px');
ok(await sectionPadding(p, 1440) === 120 && await sectionPadding(p, 390) === 64, 'padding de sección');
```

- [ ] **Paso 2:** `node src/test-sistema.js`. Esperado: FALLA en el padding o en el hover.
- [ ] **Paso 3:** implementar los tokens, la escala, la capa de hover, el page-hero con puente mini y el pie. Las view transitions se mantienen; el logo lleva `view-transition-name: logo`.
- [ ] **Paso 4:** `node src/test-sistema.js && node src/check.js shots/05`. Esperado: «ok» y sin errores.
- [ ] **Paso 5:** cierre de la rama.

### Task 6 · Tarea 06: intro y hero (E0 y E1)

**Archivos:** modificar `src/pages.py` (`home()`, hero), `src/layout.py` (`SPLASH_GATE` se mantiene) y `static/assets/css/escenas.css`. Crear `static/assets/js/scenes/{intro,hero}.js`. Reescribir `src/test-intro.js`. Crear `src/test-escenas.js` (con un caso por escena).

**Interfaces:**
- `<section class="hero" data-scene="hero">` contiene el SVG `escena('hero-art', orilla('empresa'), rio(), stork_stand('sobre'))`.
- `intro.js`: `export default function mount(root, ctx)`. Solo actúa con `html.with-splash`. Duración total ≤ 900 ms. Termina con `keydown`, `pointerdown`, `wheel` y `touchstart`. Al terminar, quita `with-splash`.
- `src/test-escenas.js` exporta su ayuda `stateAt(page, sectionSelector, progress: 0..1) -> Promise<object>`: hace scroll hasta ese progreso de la sección y lee `data-*` y estilos calculados.

- [ ] **Paso 1: pruebas que fallan:**

```js
// test-intro.js
ok(introMs <= 900, `la intro dura ${introMs} ms ≤ 900`);
ok(await h1Painted(p, 0), 'el H1 está pintado en el primer fotograma');
ok(await endsOn(p, 'wheel') && await endsOn(p, 'keydown'), 'cualquier gesto la termina');
ok(!(await visible(pReduced)), 'reducido: no hay intro');
// test-escenas.js
ok((await stateAt(p, '.hero', 1)).storkY < (await stateAt(p, '.hero', 0)).storkY, 'hero: la cigüeña despega con el scroll');
ok(await textTransform(p, '.hero h1') === 'none', 'hero: el texto no se mueve con el scroll');
```

- [ ] **Paso 2:** `node src/test-intro.js && node src/test-escenas.js`. Esperado: FALLA.
- [ ] **Paso 3:** implementar la intro (velo + aleteo + aterrizaje) y el despegue con scrub en el 60-100 % de la salida del hero. Las capas `data-depth` usan `yPercent = −depth × 20`.
- [ ] **Paso 4:** las mismas pruebas, más `node src/test-rendimiento.js` (LCP: el H1 sigue siendo el elemento LCP; en Lighthouse se comprueba en «Largest Contentful Paint element»).
- [ ] **Paso 5:** cierre de la rama. **Primera vista previa visual para los socios.**

### Task 7 · Tarea 07: río de papeles (E2)

**Archivos:** `src/pages.py` (sección `rio`), `scenes/rio.js` y `escenas.css`. Pruebas en `test-escenas.js`.

- [ ] **Paso 1: prueba que falla:**

```js
const a = await stateAt(p, '#rio', 0), b = await stateAt(p, '#rio', 1);
ok(b.papers.every((x, i) => x < a.papers[i]), 'río: todos los papeles avanzan a la izquierda');
ok(new Set(speeds(a, b)).size === 3, 'río: tres velocidades');
ok(!(await isPinned(p, '#rio')), 'río: no se fija');
```

- [ ] **Paso 2:** `node src/test-escenas.js`. Esperado: FALLA.
- [ ] **Paso 3:** implementar. Las velocidades por `data-depth` son 0,3, 0,6 y 1; el recorrido es `−40vw × depth` en escritorio y la mitad en móvil (6 papeles).
- [ ] **Paso 4:** `node src/test-escenas.js`. Esperado: «ok».
- [ ] **Paso 5:** cierre de la rama.

### Task 8 · Tarea 08: el puente en 4 pasos (E3)

**Archivos:** `src/pages.py` (sección `#puente` con `<ol class="puente-pasos">` de 4 `<li data-paso="i">`), `scenes/puente.js` y `escenas.css`. Pruebas en `test-escenas.js`.

**Interfaces:**
- `puente.js` produce `root.dataset.paso = '0'|'1'|'2'|'3'|'4'` (4 = cobrado), que actualiza el `onUpdate` de la línea de tiempo. El `<li>` activo lleva `aria-current="step"`.
- La duración del pin es `+=300%` en escritorio y `+=200%` en móvil (`ScrollTrigger.matchMedia`, o `gsap.matchMedia` en 3.15). `invalidateOnRefresh: true`.

- [ ] **Paso 1: pruebas que fallan** (incluyen los puntos de revisión 2 y 5):

```js
for (const [prog, paso] of [[0.1, '0'], [0.35, '1'], [0.6, '2'], [0.85, '3'], [1, '4']])
  ok((await stateAt(p, '#puente', prog)).paso === paso, `puente: al ${prog * 100} % el paso es ${paso}`);
ok(await isPinned(p, '#puente'), 'puente: se fija');
await p.setViewportSize({ width: 844, height: 390 }); // girar el móvil a mitad del recorrido
ok((await stateAt(p, '#puente', 0.6)).paso === '2' && await overflowX(p) === 0, 'puente: sigue bien después de girar');
await tabUntil(p, '#puente a'); // «Ver cómo funciona»
ok(await inViewBelowHeader(p, ':focus'), 'puente: el foco queda a la vista bajo la cabecera');
ok(await liCount(pReduced, '#puente li') === 4 && !(await isPinned(pReduced, '#puente')), 'reducido: 4 pasos visibles y sin fijar');
```

- [ ] **Paso 2:** `node src/test-escenas.js`. Esperado: FALLA.
- [ ] **Paso 3:** implementar la línea de tiempo, en cuartos: `drawSVG` del tablero (0 → 100 %), después el arco y después los tirantes (`scaleY` de 0 a 1, escalonados 0,02). La cigüeña recorre `motionPath: { path: '#ruta-cigüeña', align: '#ruta-cigüeña', autoRotate: true, start: i/4, end: (i+1)/4 }`. Al final, el círculo `.goal` aparece con escala de 0 a 1.
- [ ] **Paso 4:** `node src/test-escenas.js && node src/test-rendimiento.js`. Esperado: «ok»; INP de laboratorio < 200 ms; CLS < 0,05 (el pin-spacer no debe provocar saltos de layout).
- [ ] **Paso 5:** cierre de la rama.

### Task 9 · Tarea 09: sello de garantía (E4)

**Archivos:** `static/assets/img/sello.svg` (precisión de 1 decimal, ≤ 4 KB gzip, mismo aspecto), `scenes/sello.js` y `src/pages.py` (cada palabra de la frase en `<span class="w">`, sin cambiar el texto). Pruebas en `test-escenas.js`.

- [ ] **Paso 1: prueba que falla:** al 0 % el sello tiene escala > 1,1; al 40 %, escala 1 y rotación 0; todas las `.w` con opacidad 1 al 40 %; `gzipSize('assets/img/sello.svg') ≤ 4096`; diferencia por píxeles con el sello anterior < 1 %.
- [ ] **Paso 2:** `node src/test-escenas.js`. Esperado: FALLA.
- [ ] **Paso 3:** implementar y optimizar el SVG.
- [ ] **Paso 4:** las pruebas pasan.
- [ ] **Paso 5:** cierre de la rama.

### Task 10 · Tarea 10: test de 60 segundos (E5)

**Archivos:** `static/assets/css/componentes.css` (`.quiz*`) y `src/pages.py` (sección `#buscador` con el nuevo encabezado; misma lógica). No se cambia `js/ui/buscador.js` salvo las clases.

- [ ] **Paso 1:** `node src/test-buscador.js` debe seguir pasando sin cambios. Se añade una prueba: cada opción ≥ 44 px de alto y el foco visible en `input:focus-visible + span`.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA en el foco (hoy no tiene el estilo nuevo).
- [ ] **Paso 3:** rediseño visual: tarjeta blanca de radio 24 px, número de pregunta en mono y barra de progreso coral.
- [ ] **Paso 4:** `node src/test-buscador.js && node src/test-rendimiento.js` (INP de laboratorio al pulsar opciones < 200 ms).
- [ ] **Paso 5:** cierre de la rama.

### Task 11 · Tarea 11: tipos de ayuda en la portada (E6)

**Archivos:** `src/pages.py` (`type_cards()`, compartida con la tarea 16) y `componentes.css`.

**Interfaces:** `type_cards(c, exclude=None, size: Literal['portada', 'hub'] = 'portada') -> str`.

- [ ] **Paso 1: prueba que falla** en `test-sistema.js`: 5 tarjetas en la portada; al pasar el ratón, el `stroke-dashoffset` del icono termina en 0; ninguna tarjeta tiene transformación ligada al scroll (`transform` igual al 0 % y al 100 % de la sección).
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** implementarlo.
- [ ] **Paso 4:** la prueba pasa.
- [ ] **Paso 5:** cierre de la rama.

### Task 12 · Tarea 12: «De aquí» (E7)

**Archivos:** `src/pages.py` (sección `#de-aqui` con el SVG del mapa en línea, leído de `euskadi.svg`), `scenes/mapa.js`, `escenas.css` y `layout.footer()` (atribución «Límites: © Instituto Geográfico Nacional, CC BY 4.0»).

- [ ] **Paso 1: prueba que falla:** al 100 %, los 3 territorios con `fill-opacity` 1 y la chincheta con `translateY` 0; el SVG del mapa tiene `role="img"` y `<title>` que menciona los tres territorios; la atribución del IGN aparece en el pie de la portada.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** implementarlo.
- [ ] **Paso 4:** la prueba pasa.
- [ ] **Paso 5:** cierre de la rama.

### Task 13 · Tarea 13: equipo, FAQ y pie (E8, E9 y E10)

**Archivos:** `src/pages.py`, `src/content.py` (`TEAM` pasa a `list[dict(name, role, foto: str|None)]`), `componentes.css`, `scenes/pie.js` y `layout.cta_band()`.

**Interfaces:** `TEAM = [dict(name='Nicolás', role='Consultor de subvenciones', foto=None), ...]`. Con `foto=None` se muestra la inicial como hoy; con un nombre de archivo, `<picture>` AVIF + WebP con `width`, `height` y `loading="lazy"`.

- [ ] **Paso 1: prueba que falla:** con `foto` rellena en una entrada de prueba, `<picture>` tiene `source[type="image/avif"]`, `img[width][height][loading=lazy]` y `alt="Nicolás, consultor de subvenciones"`; la FAQ se abre con Enter y Espacio; en el pie, la cigüeña con moneda está posada al 100 %.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** implementarlo. Los retratos dependen de la decisión de los socios: mientras tanto se muestran las iniciales, nunca fotos de stock.
- [ ] **Paso 4:** la prueba pasa.
- [ ] **Paso 5:** cierre de la rama.

### Task 14 · Tarea 14: portada completa

**Archivos:** todo lo de la portada; sin funciones nuevas.

- [ ] **Paso 1: prueba que falla** (punto de revisión 1):

```js
await p.goto(base + '/enlaces/'); await p.click('a[href$="#buscador"]');
ok(await inViewBelowHeader(p, '#finder-title'), 'ancla #buscador: el titular del test queda a la vista');
ok(await p.evaluate(() => scrollY) === await expectedTop(p, '#buscador'), 'ancla: sin desfase por el pin');
```

- [ ] **Paso 2:** ejecutarla. Esperado: FALLA (el pin del puente desplaza el ancla) o pasa (se deja la prueba igualmente).
- [ ] **Paso 3:** coreografía de toda la portada:
  - ritmo entre escenas (sin dos escenas grandes seguidas sin respiro);
  - `ScrollTrigger.refresh()` después de `document.fonts.ready`;
  - anclas con `lenis.scrollTo(target, { offset: -headerH })`;
  - ajustes de rendimiento: `will-change` solo durante el pin y escenas desmontadas cuando quedan lejos.
- [ ] **Paso 4:** todas las pruebas, más Lighthouse de la portada en 3 pasadas; se toma la mediana. Esperado: dentro del presupuesto.
- [ ] **Paso 5:** cierre de la rama. **Revisión grande de los socios de la portada entera.**

### Task 15 · Tarea 15: /como-funciona/

**Archivos:** `src/pages.py` (`how()`, `build_svg()` pasa a `ilustraciones.puente_tramos()`), `scenes/como-funciona.js` y `paginas.css`. Se borra el código de `data-build` (autoplay y botones de fase).

- [ ] **Paso 1: prueba que falla:** no hay ningún `setInterval` activo (se instrumenta `window.setInterval` antes de cargar); con el capítulo 3 en el centro de la pantalla, `[data-tramo="2"]` tiene la clase `is-active`; en reducido, los 4 tramos están a la vista sin resaltar.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA (hoy hay autoplay).
- [ ] **Paso 3:** implementarlo (puente sticky + scrub por capítulo).
- [ ] **Paso 4:** la prueba pasa, `check.js` y Lighthouse.
- [ ] **Paso 5:** cierre de la rama.

### Task 16 · Tarea 16: tipos de ayuda (hub y 5 páginas)

**Archivos:** `src/pages.py` (`types_hub()` y `type_page()`) y `paginas.css`.

- [ ] **Paso 1: prueba que falla:** el hub usa `type_cards(size='hub')` en 2 columnas a 1440 y 1 a 390; en cada tipo, el icono de 64 px tiene `stroke-width` 1.8 en su escala (`vector-effect: non-scaling-stroke`) y termina dibujado; no hay `data-bridge` en las páginas de tipo.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** implementarlo.
- [ ] **Paso 4:** la prueba pasa, `check.js` y Lighthouse de una página de tipo.
- [ ] **Paso 5:** cierre de la rama.

### Task 17 · Tarea 17: contacto, gracias, enlaces, legales y 404

**Archivos:** `src/pages.py` (`contact()`, `thanks()`, `links()` y `not_found()`), `src/legal.py` (`_page` sin ilustración) y `paginas.css`.

- [ ] **Paso 1: prueba que falla:** el formulario muestra el error bajo cada campo y lleva el foco al primero inválido (ya existe; se mantiene). En /gracias/ la cigüeña termina posada en ≤ 900 ms. Las legales no descargan `vendor/`. En la 404 no hay animaciones infinitas (`document.getAnimations().every(a => a.effect.getComputedTiming().iterations !== Infinity)`).
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** implementarlo.
- [ ] **Paso 4:** todas las pruebas del repositorio y Lighthouse de contacto y de una legal.
- [ ] **Paso 5:** cierre de la rama. **Visto bueno final de los socios. Solo entonces se fusiona en `main` (publicación en estorkia.com).**

### Task 18 · Tarea 18 (opcional): puente 3D en escritorio

Solo se hace si los socios lo aprueban después de ver la 17 publicada en la vista previa.

**Archivos:** `design/blender/puente.blend`, `static/assets/3d/puente.glb`, `static/assets/img/ilustraciones/puente-3d.{avif,webp}`, `static/assets/vendor/three-0.187.0/*` y `scenes/puente-3d.js`.

**Interfaces:** `puente-3d.js` se monta solo si `matchMedia('(min-width: 1024px) and (pointer: fine)')`, hay WebGL2 y no `reduced`. Se carga después de `load` + `requestIdleCallback`. Sustituye a la capa SVG del puente en E3 con la misma línea de tiempo (`root.dataset.paso`) y, si falla, deja el póster AVIF, idéntico al encuadre del SVG.

- [ ] **Paso 1: prueba que falla:** a 390 px no se pide ningún archivo de `three-` ni `.glb`; a 1440 px, el `.glb` se pide después del LCP; con WebGL desactivado (`--disable-webgl`) se ve el póster; el JS inicial de la portada sigue ≤ 120 KB.
- [ ] **Paso 2:** ejecutarla. Esperado: FALLA.
- [ ] **Paso 3:** modelar (≤ 15.000 triángulos), exportar el `.glb` (≤ 350 KB) y el póster, y montar la escena.
- [ ] **Paso 4:** la prueba pasa y Lighthouse de escritorio. **Comparar con los socios: con 3D y sin 3D.**
- [ ] **Paso 5:** cierre de la rama.

---

## Riesgos

| Riesgo | Cómo se mitiga |
|---|---|
| Que una escena con scroll vaya a tirones en Android de gama baja | Solo `transform` y `opacity`; nada de filtros ni de `clip-path` animados; INP de laboratorio con CPU 4× en cada rama; las escenas lejanas se desmontan |
| Que el pin del puente rompa las anclas, la búsqueda del navegador (Ctrl+F) o el tabulador | Puntos de revisión 1 y 5 con su prueba; el texto de los pasos está siempre en el HTML |
| Que el peso crezca rama a rama | `test-rendimiento.js` falla en cuanto se pasa una cifra; las cifras van en cada PR |
| Fusionar por error en `main`: Cloudflare publica estorkia.com al momento | Regla en `CLAUDE.md`; se propone proteger `main` en GitHub con revisión obligatoria (decisión de los socios) |
| Ejecutar `deploy.py` sin `--preview`: publica estorkia.netlify.app | Regla en `CLAUDE.md`; `deploy.py` pide escribir «publicar» si se ejecuta sin `--preview` (tarea 01) |
| Las vistas previas borrador son URLs públicas (aunque no estén enlazadas) y el formulario no envía en ellas | Avisarlo en cada PR; en la vista previa no se pone ningún dato que no deba verse |
| La licencia de GSAP no es MIT | Es gratuita incluso para uso comercial; la única restricción es no usarla en herramientas que compitan con Webflow, que no es nuestro caso. Se guarda copia de la licencia en `vendor/` |
| Que, siendo crema y coral, la web «parezca generada» | La distinción depende de la ilustración propia (puente y cigüeña) y de la tipografía grande. Si hace falta, revisión externa de la tarea 06 |
| Que los activos de personas (fotos y Canva) lleguen tarde | Todo funciona con marcadores e iniciales; los retratos entran sin tocar el código (`TEAM[].foto`) |
| estorkia.netlify.app es una copia pública de la web | El canonical apunta a estorkia.com; los socios deciden si se mantiene |

## Decisiones que tienen que tomar los socios

1. **Equipo:** fotos reales (sesión de fotos, AVIF), retratos ilustrados (Canva, SVG) o seguir con las iniciales. ¿Para cuándo? ¿Cargo de cada persona? ¿Queréis una frase personal ([FRASE DE JORGE]) o nada?
2. **Frases propuestas** (las marcadas con †): las del río, el puente, los tipos y «De aquí». Se aprueban o se cambian en el PR de la tarea 03.
3. **Imagen para redes nueva** (`share.jpg` en Canva con el puente y la cigüeña): ¿sí o no?
4. **Tipografías:** seguir con Google Fonts (lo permite la regla, pero envía la IP a Google y la página de cookies lo explica) o alojarlas en el propio servidor (unos 81 KB, igual que ahora, sin terceros).
5. **Proteger `main` en GitHub** (PR con revisión obligatoria) para que nada se publique por error.
6. **3D:** sí o no, después de ver la tarea 17 (rama 18).
7. **estorkia.netlify.app:** se mantiene como vista previa o se deja sin producción.
8. **Mapa:** los límites oficiales dejan el Condado de Treviño fuera de Álava. ¿Os parece bien así?
