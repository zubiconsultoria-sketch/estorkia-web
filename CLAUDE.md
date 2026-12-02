REGLAS DE ESTORKIA (todas las sesiones)

Marca
- Colores: marino #1D3557 (deep), coral #E76F51 (logo y detalles sobre marino), coral accesible #B4462A (texto, enlaces y botones sobre claro), crema #F7F4EE (fondo; nunca blanco puro de fondo), blanco solo en tarjetas, cielo #A8C5DA (solo decorativo, nunca texto), gris azulado #55657A. Proporción orientativa: 60 % crema y blanco, 25 % marino, 10 % coral, 5 % cielo.
- Tipografía: Inter 700-800 en titulares con tracking negativo; Atkinson Hyperlegible en el texto; IBM Plex Mono en cejas y etiquetas. Google Fonts con display=swap.
- Forma: contenedor de 1180 px; secciones con 120 px de padding vertical (64 px en móvil); radios de 10 px (botones), 18 px (tarjetas) y 24 px (piezas protagonistas); separar con filetes, no con sombras. Iconos de trazo 1,8 px a 24 px, extremos redondeados, sin relleno.
- Logotipo: usar siempre los SVG de assets/img. Nunca escribir «estorkia» con una fuente, no separar la cabeza de la «i», no girarlo ni deformarlo. El descriptor «consultoría de subvenciones» solo en el hero de la portada.
- Motivos: el puente coral (tablero, arco y tirantes) y la cigüeña. La cigüeña grande como ilustración, nunca como estampado repetido. Sin chistes de bebés ni hatillos: la cigüeña lleva un sobre o una moneda.

Movimiento
- Curva cubic-bezier(.16,1,.3,1). Microinteracciones de 200-400 ms. Entradas de abajo arriba, como un despegue suave. Las escenas de scroll van ligadas al scroll (scrub), nunca con autoplay largo.
- Con prefers-reduced-motion todo queda estático: la web debe entenderse y verse completa sin ningún movimiento.

Textos
- Tuteo, frases cortas, sin jerga administrativa. Títulos en frase normal.
- Las ayudas solo por tipos: inversión, contratación, digitalización, energía e innovación. Nunca convocatorias, programas ni importes concretos.
- Frase clave: «Si no hay subvención, no te cuesta nada.»

Prohibido en la web pública
- Precios, honorarios, porcentajes o la calculadora de honorarios, aunque existan en el sistema de diseño.
- Mencionar IA, automatizaciones o herramientas internas.
- Inventar cifras, clientes o testimonios. Si falta un dato, marcador visible: [TESTIMONIO DE CLIENTE], [FRASE DE JORGE].

Accesibilidad
- Contraste de 4,5:1 en el texto (3:1 a partir de 24 px), foco visible de 3 px en #B4462A, objetivos táctiles de 44 px, nunca solo color para dar información, todo usable con teclado, textos alternativos, orden lógico de encabezados.
Rendimiento (por página, móvil 4G)
- LCP < 2,5 s, CLS < 0,05, INP < 200 ms.
- JavaScript añadido en la carga inicial de la portada ≤ 120 KB gzip. Lo 3D va aparte: solo en escritorio con WebGL, cargado después del LCP y con imagen de respaldo idéntica.
- Imágenes en AVIF o WebP, con width y height, y lazy loading fuera del primer pantallazo.

Técnica
- Web estática sin framework ni paso de compilación obligatorio. HTML + CSS + JS modular en assets/.
- Librerías auto-alojadas en assets/vendor/ con versión exacta (publicada hace más de dos semanas). Nada de CDNs de terceros salvo Google Fonts.
- Sin cookies, analítica ni formularios nuevos de terceros sin preguntar.

Flujo de trabajo
- Una rama por tarea (rediseno/NN-nombre) y un PR contra main para la vista previa de Netlify.
- Nunca merge ni push a main sin el visto bueno de los socios.
- Al terminar cada tarea: capturas en escritorio y móvil, prueba con reducir movimiento y teclado, Lighthouse móvil.

---

## Cómo está montado este repositorio (contexto para aplicar las reglas)

- **El HTML no se escribe a mano.** `python3 src/build.py` genera `public/` a partir de `src/content.py` (textos), `src/layout.py` (piezas comunes), `src/pages.py` y `src/legal.py`, y copia `static/` (CSS, JS e imágenes; lo que las reglas llaman `assets/` vive en `static/assets/`). Solo usa la biblioteca estándar de Python: no hay npm ni empaquetador.
- **Producción = `main`.** estorkia.com la sirve Cloudflare (`wrangler.jsonc` y `worker/`), que publica cada push a `main`. El formulario va por `worker/contacto.js` con Brevo.
- **Vistas previas:** solo `python3 src/deploy.py --preview` (despliegue borrador en Netlify, no toca estorkia.com). Nunca `deploy.py` sin `--preview`.
- **Pruebas:** `node src/check.js`, `node src/test-intro.js` y `node src/test-buscador.js` (más las que añada el rediseño).
- **Rediseño en curso:** diseño en `docs/rediseno/DISENO.md` y plan por ramas en `docs/rediseno/PLAN.md`.
