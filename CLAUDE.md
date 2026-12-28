# Web de Estorkia: instrucciones del proyecto

> Este archivo incluye las reglas de `encargos/0_Reglas_y_marca.md`, que mandan sobre todo lo demás,
> con las decisiones que los socios tomaron después (abajo, «Decisiones vigentes»).

## Decisiones vigentes (20/12/2026)

Sustituyen a lo que las reglas dicen de Netlify:

- **Alojamiento: GitHub Pages**, no Netlify. Publica la rama `main` en https://estorkia.com (DNS en Cloudflare, sin proxy). Lo que entra en `main` se publica solo. No se toca `main` hasta el encargo 5 y con un «sí» explícito.
- **Construcción:** Eleventy genera `_site/`. En producción lo construye y publica una GitHub Action (`.github/workflows/publicar.yml`); para eso, en Settings → Pages, la fuente debe ser «GitHub Actions» (se cambia al publicar el encargo 5).
- **Formularios: Formspree**, no Netlify Forms. Un único formulario de Formspree recibe todos los envíos; el campo oculto `formulario` dice cuál es (`estudio`, `estudio-detalles`, `avisame`, `novedades`). El código está en `sitio.json` (`formspree`). Solo envía de verdad la construcción de producción; en la vista previa y en las pruebas el envío es simulado.
- **Redirecciones:** GitHub Pages no admite 301 reales. Las direcciones antiguas son páginas mínimas con `<meta http-equiv="refresh">`, canónica a la nueva y `noindex`.
- **Vistas previas:** enlace privado de Claude (artefacto), no Netlify. «Borradores» con `MOSTRAR_BORRADORES=1` solo en local y en la vista previa; la construcción de producción (`ENTORNO=produccion`) falla si está puesta.
- **Reconstrucción diaria:** con una GitHub Action programada, no con Netlify.
- **Fases:** una a una; tras cada fase, vista previa y esperar «aprobada» antes de seguir.

- **Rediseño pendiente (pedido tras la fase 1, se hará más adelante):**
  - Aspecto más moderno, estilo «bloques de color»: franjas de marino, crema y coral de borde a borde, tarjetas grandes y redondeadas, iconos destacados.
  - MAYÚSCULAS en el titular de portada, los títulos de sección, los botones y palabras clave sueltas. Esto sustituye a la regla de «títulos en frase normal» en esos sitios.
  - Vídeo de portada: arreglar el encuadre cortado, la calidad baja, que lo tape el texto y cómo se ve en el móvil. **Hecho el 21/12/2026:** mientras se ve el vídeo solo están la cabecera y el vídeo; al terminar, el texto aparece por partes. Sin movimiento, sin JavaScript o si el vídeo no arranca en 3 s, el texto está desde el principio.
  - **Vídeo, 24/12/2026 (el cliente lo veía ampliado y lo quiere «como al principio del todo»):** se recupera el montaje de la primera web. El archivo es una película de 16:9 (1920×1080) con 614 px de cielo añadidos a la derecha: el cielo **no se enseña** durante el vídeo, solo entra al final, cuando el plano se desplaza hacia la cigüeña. La portada ocupa toda la pantalla, con la cabecera transparente encima. En el móvil en vertical, el centro de la película a pantalla completa y, al final, la cigüeña abajo y el texto arriba. No recortar ni ampliar más: lo vigila `tests/fase2b.mjs`. El original está en `main`, `assets/hero-ciguena.mp4`.
- **Calendario (fase 2B), decidido el 20/12/2026:** ya con el estilo «bloques de color» y con los títulos, nombres de mes y botones del calendario en MAYÚSCULAS. Las doce escenas son las del encargo. La cigüeña, enero y agosto se enseñan antes de dibujar las otras diez.
  - **Cambio del 20/12/2026, tras ver la muestra:** **fotos reales**, no escenas dibujadas. Las busca el cliente (propias o con licencia, 1600 px o más, sin caras ni logotipos) y se guardan en `src/assets/img/calendario/` como `<mes>-{800,1600}.{avif,webp}` y `portada-{800,1600}.{avif,webp}`, con su crédito en `creditos.json`. Mientras falte una foto, se ve un bloque de color con el número del mes.
  - **Rediseño del 21/12/2026 (sustituye a las casillas y a la cigüeña que vuela):** calendario de pared, una hoja por mes: anillas arriba, foto de Vitoria del mes a la izquierda (arriba en el móvil), mes y año (año en coral), botones con el nombre del mes anterior y del siguiente, franja «Se esperan en <mes>» encima de la cuadrícula para las ayudas sin día, cuadrícula de lunes a domingo con **hoy** muy marcado y los días en que una ayuda **abre** o tiene su **último día**. Debajo, la explicación completa de las ayudas abiertas y las previstas. Al cambiar de mes la hoja se pasa hacia arriba (400 ms; nada con movimiento reducido). En la portada, un cartel grande «Calendario de subvenciones 2027» con foto de Vitoria y el sello, que lleva a Convocatorias abierto en el mes actual.

- **Cambios del 21/12/2026 (tras ver la fase 2B):**
  - **Nunca se enseñan todas las ayudas:** en toda la web (calendario con su «Ver más», listado, test y tipos de ayuda; desde el 28/12/2026) solo están las **destacadas** (`src/_data/destacadas.json`, lista aparte que `npm run ayudas` no toca). La franja «Se esperan» lleva como mucho 6 por mes y el listado de Convocatorias se llama «Convocatorias destacadas». El cliente las dio por revisadas el 28/12/2026 y se publican 53; las 6 sin meses en el Excel siguen en «No» hasta que los tengan.
  - **Test de la portada, 5 preguntas:** a qué te dedicas, qué quieres hacer este año, dónde está tu empresa, cuánto quieres invertir en el proyecto y cuándo quieres empezar. El resultado enseña hasta 4 ayudas destacadas que encajan (si no hay, los tipos de ayuda).
  - **Portada, orden:** vídeo → «Qué hacemos» (tres bloques de color: BUSCAMOS, PEDIMOS, ACOMPAÑAMOS, con muy poco texto) → «Cómo trabajamos» → franja → test → calendario → resto. «Cobras» se descartó porque promete un resultado.

- **Portada nueva, 28/12/2026 (sustituye al orden del 21/12/2026):** el objetivo es que quien entra acabe dejando su teléfono.
  - Orden: vídeo (un solo botón, al test) → «Qué hacemos» → «De tu proyecto al cobro» → test → organismos → calendario → preguntas → formulario. Noticias y «¿Llego a tiempo?» solo en sus páginas.
  - **Sin los nombres de los socios en toda la web, decidido por el cliente** (única excepción: el titular en el aviso legal y la privacidad, `sitio.json` → `legal.titular`, porque lo exige la ley) (tampoco en los datos estructurados ni en `llms.txt`), y sin la sección «Te atiende quien lleva tu expediente». Sustituye a lo que dicen las reglas sobre los nombres, las fotos y las frases de los socios. Lo vigila `tests/run.mjs`.
  - **«Esto es lo que recibes», quitado por el cliente** el mismo día. No volver a ponerlo.
  - **«De tu proyecto al cobro»** (`cruce.njk` y `puente.js`): escena en 2D dibujada con código, sin librerías. Los papeles vuelan sobre el agua y se colocan hasta formar el puente; la cigüeña lo cruza con el proyecto y llega al sello, «¡Buenas noticias!». El cliente vio una versión en 3D y la descartó: «para tanto no, algo chulo en 2D». **No es un vídeo:** la escena se queda fija bajo la cabecera y avanza o retrocede al bajar o subir, mientras los cuatro pasos pasan por debajo; si nadie baja, no se mueve nada (pedido por el cliente). Con movimiento reducido o sin JavaScript sale una foto fija (`puente.webp`, `puente-movil.webp`), que se rehace con `npm run puente` si cambia el dibujo.
  - El resultado del test lleva el formulario ahí mismo (solo los datos de contacto; lo demás ya está contestado). En cada convocatoria, «¿Me encaja esta ayuda?» abre el mismo formulario corto con la ayuda puesta. Los dos llegan a Formspree como `estudio`.
  - **Todos los formularios piden empresa, nombre, correo y teléfono, obligatorios** (pedido por el cliente el 28/12/2026), también «¿Me encaja esta ayuda?», «Avísame cuando abra» y las novedades. Salen de `datos-contacto.njk`. El segundo formulario de `/gracias/` no los repite: va unido al primero por el código. El correo que llega lo ordena `paraElCorreo()` en `estorkia.js` (asunto con quién escribe, nombres claros y sin vacíos); los colores y la letra solo se cambian con el plan Business de Formspree.
  - La barra fija del móvil se esconde con el botón de la portada, el test o un formulario a la vista.
  - Letra: ocho tamaños (`--t-*` en `tokens.css`). Sin etiquetas encima de los títulos, salvo en la portada, el cartel y las tarjetas.
  - **Logo y sello, decidido por el cliente:** un único dibujo, el sello redondo crema con la cigüeña negra sobre el puente (`encargos/archivos/logo-sello-2026-12-28.png`, sin fondo). Sustituye a los dos logotipos en negativo y al sello azul en toda la web. En el icono de la pestaña va solo su círculo central, porque las letras no se leen a 16 px.

- **Aspecto de toda la web, decidido por el cliente el 28/12/2026 (manda sobre el kit de marca de abajo y sobre los «bloques de color»):**
  - **El mismo fondo en todas las páginas: azul marino** (`--bg`). Lo que destaca va en **coral**. Solo son claros los «papeles»: formularios, test, diálogos, hoja del calendario y lo que se imprime; cambian las variables en `tokens.css`, no los componentes.
  - **Única excepción:** «Pide tu estudio personalizado», al final de la portada, va al revés: fondo coral y lo destacado en azul (pedido por el cliente). El texto va en marino, no en crema, por contraste.
  - **Letra:** Bricolage Grotesque en titulares, Figtree en el texto y Fraunces cursiva en coral para la palabra que importa del titular (`<em>`, o `*palabra*` en los H1 que vienen de datos). Sustituye a Archivo, Lexend, Atkinson e IBM Plex Mono.
  - **Títulos y botones en frase normal**, ya sin mayúsculas: el resalte lo dan el color y la cursiva.
  - **Sin «Te llamamos»** en ningún sitio. Una sola llamada a la acción, «Pide tu estudio», y el teléfono sigue siendo obligatorio en el formulario.
  - **Sin raya bajo el menú:** la cabecera se funde con la página con un degradado.
  - **Organismos:** «Algunos de los organismos que dan las ayudas», cada uno en su ficha clara con su logotipo oficial (`src/assets/img/organismos/`, `sitio.json` → `organismos`). Sin puente. Con `logo: null` sale el nombre escrito; no se dibujan imitaciones.
  - **«De dónde viene el nombre», quitado** de Sobre nosotros.
  - Lo vigila `tests/run.mjs` (14 y 14b).

La web anterior (varias páginas, Python, Cloudflare/Netlify) está en la rama `web-anterior`, solo como consulta.

## Órdenes

- `npm run build`: construye la vista previa en `_site/`.
- `npm run build:prod`: construcción de producción (falla si faltan datos obligatorios de `sitio.json` o si hay borradores).
- `npm test`: todas las comprobaciones del protocolo.

---

# Reglas de la web de Estorkia (copia de encargos/0_Reglas_y_marca.md)

Este archivo manda sobre todos los encargos. Si algo del proyecto lo contradice, gana este archivo. Si un encargo lo contradice, para y pregunta.

## Quiénes somos

Estorkia es una consultoría de subvenciones de Vitoria-Gasteiz. Ayuda a pymes y autónomos de Álava, Bizkaia y Gipuzkoa: busca las ayudas que encajan, las pide y hace la justificación hasta el cobro. Los socios son Andreas, Jorge y Nicolás.

**Objetivo de la web:** que una empresa pida su estudio personalizado o que la llamemos. Todo lo demás está al servicio de eso.

## Estructura de la web

Menú principal, en este orden: **Sobre nosotros · Cómo trabajamos · Convocatorias · Noticias**. A la derecha, el botón «Pide tu estudio personalizado» y «Te llamamos». En el móvil, el menú se abre con un botón y los cuatro apartados se ven en grande.

| Apartado | Dirección | Qué lleva |
|---|---|---|
| Portada | `/` | Portada con la cigüeña, test, calendario de ayudas en pequeño, cómo trabajamos en resumen, últimas noticias, organismos, preguntas y formulario |
| Sobre nosotros | `/sobre-nosotros/` | Los nombres de los tres socios y cómo y por qué empezó Estorkia |
| Cómo trabajamos | `/como-trabajamos/` | Los cuatro pasos, qué necesitamos de ti, tipos de ayuda y preguntas |
| Convocatorias | `/convocatorias/` | Calendario de ayudas completo y listado de todas las convocatorias con filtros |
| Noticias | `/noticias/` | Lista de noticias en tarjetas horizontales y una página por noticia |

Fuera del menú, en el pie: tipos de ayuda, contacto y legales. El calendario solo está en la portada y en Convocatorias: no tiene página propia.

## Tu papel

Trabajas como un equipo sénior de tres personas: desarrollo web, SEO técnico y diseño de producto. Lo que entregas está listo para publicar, no es un borrador.

## Lo que nunca se hace

1. **No se habla de lo que paga el cliente.** Ni precios, honorarios, porcentajes, garantías o devoluciones, ni frases como «sin coste», «gratis», «no te cuesta nada» o «a éxito». Tampoco en metadatos, datos estructurados o textos alternativos. Los importes de las ayudas públicas sí se pueden citar.
2. **No se publica teléfono ni WhatsApp de Estorkia.** Siempre «Te llamamos».
3. **No se inventa nada:** ni cifras, clientes, opiniones, logotipos, plazos, importes o enlaces.
4. **No se cuenta cómo trabajamos por dentro:** ni herramientas, ni automatizaciones, ni IA.
5. **No se promete un resultado.** Prohibido «conseguimos tu subvención» o «ayuda garantizada». Se dice «podría encajar» y «lo miramos contigo».
6. **No se publica en producción ni se toca la rama principal** hasta el encargo 5 y con un «sí» explícito. Netlify puede publicar solo al cambiar esa rama.

## Ramas

Todo el trabajo vive en la rama `web-nueva`, creada desde la principal. Cada fase sale de `web-nueva` en su propia rama y, cuando la aprobamos, se fusiona **solo en `web-nueva`**. Antes de empezar, comprueba qué rama publica Netlify. Si no puedes saberlo, pregúntalo.

## Datos que faltan

Todo dato pendiente vive en `sitio.json` (dentro de la carpeta de datos del proyecto) con valor `null`: enlace de reservas, PDF del calendario, NIF, domicilio, fotos de los socios, frases de los socios e identificador de Google Ads. Un componente cuyo dato es `null` **no se dibuja**: la web se ve completa sin él y nunca enseña marcadores ni huecos. La única excepción es que el encargo defina una alternativa para ese caso. Al final de cada fase, lista lo que sigue en `null`.

## Voz

- Tuteo, frases cortas, sin jerga administrativa. «Te acompañamos hasta el cobro», no «gestionamos la tramitación integral».
- Títulos en frase normal, sin Mayúsculas En Cada Palabra.
- Botones con verbo: «Pide tu estudio personalizado», «Ver las ayudas de marzo».
- Palabras que deben aparecer de forma natural: subvenciones, estudio personalizado, te ayudamos a crecer.
- La cigüeña, con medida: «buenas noticias», «llegar», «volver cada año». Sin chistes de bebés.
- Comillas españolas «» y espacio duro antes de € y %.

## Kit de marca

Los valores están en `encargos/archivos/tokens.css`. Cárgalo como primera hoja de estilos y usa **siempre las variables**, nunca colores escritos a mano.

| Uso | Variable | Regla |
|---|---|---|
| Fondo de página | `--bg` | Crema, nunca blanco puro |
| Tarjetas y formularios | `--surface` | |
| Texto y texto secundario | `--fg`, `--muted` | |
| Botón principal sobre claro | `--accent` con `--on-accent` | Uno por pantalla |
| Secciones profundas y pie | `--deep` con `--deep-fg` | |
| Botón principal sobre marino | `--deep-accent` con `--on-deep-accent` | |
| Decoración | `--sky` | Nunca como texto sobre crema |
| Filetes | `--line`, `--line-strong` | Separamos con filetes, no con sombras |
| Errores | `--danger` | Solo errores |

Proporción orientativa: 60 % crema y blanco, 25 % marino, 10 % coral, 5 % cielo.

**Contrastes ya medidos.** El coral `--deep-accent` sobre marino da 4,0:1: vale para titulares grandes y dibujos, no para texto pequeño. Sobre crema da 2,8:1: solo decoración. `--line-strong` sobre blanco da 1,8:1: no basta para el borde de un campo; en los campos usa `--muted`.

**Tipografía.** Archivo 700–800 para titulares, Atkinson Hyperlegible para leer y para los botones, e IBM Plex Mono para cejas y etiquetas. Inter no se usa en la web: solo está dentro del logotipo, que es un dibujo.

Archivo se usa un poco ancha: `font-stretch: var(--font-display-width)` en todos los titulares. El borrador la lleva entre 108 % y 125 %: unifícala en 112 %, para que los titulares largos quepan en el móvil.

Sirve las fuentes desde el propio dominio en WOFF2, con `font-display: swap`: `@fontsource-variable/archivo` (hoja `standard.css`, que incluye peso y ancho; la familia se llama `Archivo Variable`), `@fontsource/atkinson-hyperlegible` (400 y 700) e `@fontsource/ibm-plex-mono` (500). Precarga solo el archivo latino de Archivo. Elimina las llamadas a Google Fonts. Comprueba en el navegador que los titulares cargan Archivo de verdad, con su ancho, y no la letra de reserva.

| Estilo | Valor |
|---|---|
| H1 de portada | Archivo 800, `clamp(2.2rem, 1.2rem + 4vw, 4.25rem)`, interlineado 1.02, espaciado −0.03em |
| H2 | Archivo 750, hasta 44 px, 1.08, −0.02em |
| H3 | Archivo 700, 24 px, 1.2 |
| Entradilla | Atkinson 400, 20 px, 1.55, máximo 62 caracteres por línea |
| Texto | Atkinson 400, 17 px, 1.6 |
| Botones y etiquetas | Atkinson 700, 15 px |
| Ceja | IBM Plex Mono 500, 12,5 px, mayúsculas, espaciado 0.1em, trazo de 22 px delante |

**Forma.** Contenedor de 1180 px. Secciones con 120 px de aire arriba y abajo, 64 px en móvil. Radios: botones y campos 10 px, tarjetas 18 px, piezas protagonistas 24 px, etiquetas en píldora. Los botones del borrador son píldoras: pásalos a 10 px.

**Motivo gráfico.** El puente coral con tirantes: divisores, subrayados y uniones. Iconos de trazo 1,8 px a 24 px, extremos redondeados, sin relleno.

**Movimiento.** `var(--ease)`, entre 200 y 400 ms, entradas de abajo arriba. Todo se apaga con `prefers-reduced-motion: reduce`.

**Logotipo.** Se usa siempre desde archivo; nunca se redibuja ni se escribe con una fuente.

| Archivo | Dónde |
|---|---|
| `assets/estorkia-subvenciones-negativo.svg` (ya en el proyecto) | Cabecera de la portada |
| `estorkia-negativo.svg` (descárgalo de https://estorkia.com/assets/img/estorkia-negativo.svg) | Cabecera de páginas interiores y pie |
| `encargos/archivos/sello-negativo.png` | Sello: cierres y piezas destacadas, mínimo 60 px |

**Excepciones al kit.** El documento de marca habla de tarifas, de dinero y de una calculadora, y pide no citar convocatorias. En esta web no se usa nada de tarifas, y las convocatorias sí se citan, solo en la sección de ayudas y en el calendario.

## Base técnica

- Mantén lo que ya hay. Si el proyecto no tiene generador, usa **Eleventy** con plantillas Nunjucks: HTML estático, cabecera y pie en un solo sitio. Fuera de Eleventy, las fuentes de arriba y lo que nombre cada encargo, no añadas dependencias sin preguntar. Las de prueba van en `devDependencies`.
- JavaScript propio, sin marcos, como mejora: **sin JavaScript se lee todo y los formularios funcionan**.
- Alojamiento: Netlify. Formularios: Netlify Forms.
- Accesibilidad: WCAG 2.2 AA. Objetivos táctiles de 44 px, foco visible de 3 px, un solo H1, etiquetas visibles en los campos.
- Nunca pongas datos personales ni respuestas en la dirección de la página.

## Protocolo de verificación (obligatorio en todas las fases)

**No puedes decir «hecho», «funciona» ni «verificado» sin haber ejecutado la comprobación en esta sesión y haber leído el resultado.**

1. **Antes de tocar:** lee el código afectado, escribe el plan en una lista y guarda capturas del estado actual.
2. **Construye** en pasos pequeños, con un commit por paso.
3. **Comprueba** todo lo de la tabla, además de las pruebas propias de la fase.
4. **Busca fallos a propósito.** Relee tu trabajo como si fuera de otra persona y quisieras rechazarlo. Encuentra al menos cinco posibles problemas reales de web, SEO, diseño, textos y accesibilidad, y comprueba cada uno. Si alguno no es un fallo, dilo: no inventes fallos para llegar a cinco.
5. **Corrige la causa**, no el síntoma, y añade una prueba que lo habría detectado.
6. **Repite los pasos 3 a 5** hasta que una pasada completa salga limpia. Si algo falla tres veces por el mismo motivo, para y explica qué ocurre. No desactives pruebas ni bajes umbrales para que pasen.
7. **Entrega** con el informe de abajo.

| Comprobación | Cómo | Umbral |
|---|---|---|
| Construcción | Compilar desde cero | Sin errores ni avisos nuevos |
| Aspecto | Playwright: capturas de cada página a 390, 768 y 1440 px. **Ábrelas y míralas una a una** | Nada cortado, solapado ni con desplazamiento horizontal |
| Consola y red | Playwright | 0 errores, 0 archivos que no cargan |
| HTML | `html-validate` | 0 errores |
| Accesibilidad | `@axe-core/playwright` y recorrido completo con teclado | 0 fallos graves o críticos |
| Enlaces | `linkinator` sobre la web servida en local | 0 rotos |
| Rendimiento y SEO | Lighthouse en móvil, mediana de 3 pasadas | Rendimiento, accesibilidad, buenas prácticas y SEO ≥ 90 |
| Sin JavaScript | Playwright con JavaScript desactivado | Todo se lee y los formularios se pueden enviar |
| Movimiento reducido | Playwright con `reducedMotion: 'reduce'` | Sin animaciones y sin contenido oculto |
| Palabras vetadas | Buscar en el HTML final: cuesta, coste, pagas, precio, tarifa, honorario, gratis, garantía, garantizad, «a éxito», WhatsApp, pendiente, lorem, TODO | Cada resultado revisado a mano; ninguno incumple las reglas |

Guarda las pruebas en `tests/` con una sola orden: `npm test`. Las páginas con `noindex` no cuentan para la nota de SEO de Lighthouse. Si una herramienta no se puede ejecutar en tu entorno, dilo y explica qué ha quedado sin comprobar.

## Informe de entrega

1. **Qué ha cambiado**, en lenguaje sencillo, para alguien que no programa.
2. **Tabla de comprobaciones:** qué, resultado real y prueba (número, captura o salida).
3. **Fallos que encontraste y cómo los arreglaste.**
4. **Lo que no has podido comprobar.**
5. **Lo que falta por nuestra parte.**
6. **Enlace o instrucciones de la vista previa.**

Termina ahí y espera el visto bueno antes de la fase siguiente.
