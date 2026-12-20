# Web de Estorkia

Web pública de Estorkia, consultoría de subvenciones de Vitoria-Gasteiz. Una sola página estática (`index.html`) sin dependencias ni proceso de compilación: HTML, CSS y JavaScript en el mismo archivo. Se publica con **GitHub Pages** desde la rama `main` (carpeta raíz): cada cambio que se sube a `main` sale en https://estorkia.com en uno o dos minutos. `CNAME` fija el dominio y `.nojekyll` evita que GitHub procese los archivos.

La web anterior (varias páginas, generador en Python, Cloudflare Workers y Netlify) se borró el 20/12/2026. Está guardada en la etiqueta git `web-anterior-2026-12` por si hay que recuperar algún texto.

## Estructura
- `index.html`: toda la web. Secciones en orden: menú, portada con vídeo (`#inicio`), franja de palabras clave, `#que-hacemos`, organismos, `#ayudas` (ayudas abiertas), `#como` (cómo funciona), `#vitoria`, `#noticias`, `#estudio` (formulario), `#preguntas` y pie.
- `assets/hero-ciguena.mp4`: vídeo de la portada, sin sonido, 2534 × 1080. Los primeros 1920 px de ancho son el vídeo; los 614 px de la derecha son una prolongación del cielo que se descubre al final cuando la imagen se desplaza a la izquierda. No recortarlo.
- `assets/hero-inicio.jpg` y `assets/hero-final.jpg`: primer y último fotograma (portada mientras carga y versión sin movimiento).
- `assets/estorkia-subvenciones-negativo.svg`: logotipo en negativo con descriptor (del kit de logos).
- `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`: el sello circular azul marino. `assets/og-estorkia.jpg`: imagen de 1200 × 630 para compartir en redes.
- `robots.txt`, `sitemap.xml`, `llms.txt`, `site.webmanifest`.
- `404.html`: página de error (GitHub Pages la sirve en cualquier dirección que no exista; usa rutas absolutas).
- Redirecciones de la web anterior: `tipos-de-ayuda/`, `como-funciona/`, `contacto/`, `enlaces/`, `gracias/`, `aviso-legal/`, `privacidad/`, `cookies/` y los `.html` antiguos (`ayudas.html`, `tarifas.html`, etc.) son páginas mínimas que llevan a la sección equivalente. No borrarlas mientras Google tenga indexadas esas direcciones.
- `gracias.html` (tras enviar el formulario, `noindex`) y `aviso-legal.html`, `privacidad.html`, `cookies.html` (con los datos del titular; NIF en trámite).

## Cómo funciona la portada
- Mientras suena el vídeo, `body` tiene la clase `intro` (menú oculto).
- Un segundo antes del final, el script añade `.pan` a `.hero` (la imagen se desplaza para dejar la cigüeña a la izquierda y aparece el velo azul uniforme `.shade`) y después `.text` (entran el titular y los botones).
- Hacer scroll o pulsar una tecla durante el vídeo salta al final. «Volver a ver» lo repite.
- Constantes en el script: `STORK` (posición horizontal de la cigüeña en el vídeo, 0,55) y `TARGET_DESK` (dónde debe quedar en pantalla, 0,2).

## Contenido que hay que mantener
- Las ayudas abiertas y las noticias están escritas en HTML dentro de `#grid` y `#news` para que Google y los asistentes de IA las lean. Las ayudas también están en el array `AYUDAS` del script, que las reordena, filtra y añade los días que quedan: al actualizarlas, cambia las dos cosas. Las noticias solo están en el HTML. Se sacaron del informe semanal de convocatorias del 05/12/2026. Las ayudas con fecha de cierre pasada se ocultan solas. Hay que actualizarlas cada semana.
- Huecos marcados con `.slot` para fotos de Vitoria y del equipo, y huecos con el nombre de cada organismo para sus logotipos oficiales (revisar antes sus normas de uso).
- El formulario se envía a **Formspree** (`action="https://formspree.io/f/FORMSPREE_ID"`, campo trampa `_gotcha`) y después lleva a `gracias.html`. Mientras `FORMSPREE_ID` no se sustituya por el código real del formulario, al enviar se abre el correo del visitante con los datos dirigidos a estorkia@estorkia.com. Si se cambia de proveedor, actualizar también `privacidad.html`.

## SEO
- Dominio previsto: `https://estorkia.com` (canonical, Open Graph, sitemap, robots y datos estructurados). Si cambia, buscar y sustituir en todos los archivos.
- Datos estructurados en el `<head>`: `ProfessionalService`, `WebSite` y `FAQPage`. Si cambian las preguntas frecuentes, actualizar también el JSON del `FAQPage`. Cuando haya teléfono, añadirlo a `ProfessionalService` (la dirección y las redes, en `sameAs`, ya están).
- Al actualizar contenido, cambiar `lastmod` en `sitemap.xml`.

## Reglas de marca
- Colores: marino #1D3557, coral #E76F51 (sobre fondo oscuro), coral accesible #B4462A (sobre fondo claro), crema #F7F4EE, cielo #A8C5DA.
- Tipografías (Google Fonts): Archivo ancho para titulares y Atkinson Hyperlegible para el texto.
- Tuteo, frases cortas, sin jerga administrativa.
- Nunca se habla de precios, honorarios ni porcentajes en la web.
- No contar que se trabaja con IA ni con herramientas internas.
- No inventar cifras, clientes ni testimonios.
