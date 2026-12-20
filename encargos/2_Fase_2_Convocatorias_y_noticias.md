# Fase 2. Convocatorias y noticias

Lee primero `encargos/0_Reglas_y_marca.md`. Requisito: fase 1 aprobada. Rama `fase-2-convocatorias`.

## Objetivo

Llenar los apartados Convocatorias y Noticias. Las convocatorias deben estar al día: nunca una cerrada como abierta, ni un listado vacío. Sus datos alimentan también el calendario de la fase 2B, que irá arriba en Convocatorias y en la portada.

## Lo que ya te damos hecho

En `encargos/archivos/`:

- `Estorkia_Ayudas_2027_para_revisar.xlsx`: 59 ayudas sacadas de nuestro catálogo. Los socios ponen «Sí» en Publicar cuando han comprobado cada una.
- `importar-ayudas.mjs`: valida el Excel y crea el JSON. Está probado.
- `ayudas-2027.json`: el resultado actual, con todas en `publicar: false`.
- `calendario-logica.mjs` y `calendario-logica.test.mjs`: estados, textos, filtros y sus pruebas.

Úsalos tal cual. Si crees que tienen un fallo, demuéstralo con una prueba que falle antes de cambiarlos.

## Tareas

### 1. Integrar los datos
- Copia el JSON a la carpeta de datos, la lógica al código de la web y las pruebas a `tests/`, ajustando sus rutas.
- Crea la orden `npm run ayudas`, que importa el Excel y enseña errores y avisos. Instala `exceljs` en `devDependencies`.
- **Nunca cambies `publicar` a `true` por tu cuenta.** Solo lo decide el Excel.
- Elimina del código las ayudas antiguas escritas a mano: la lista `AYUDAS` y sus tarjetas.

### 2. Vista previa con borradores
En local y en las vistas previas, una variable de entorno `MOSTRAR_BORRADORES=1` enseña también las no publicadas, con una cinta «Borrador sin revisar». En producción debe ser imposible activarla: si Netlify indica `CONTEXT=production` y la variable está puesta, la construcción falla.

### 3. Tablero
Va en `/convocatorias/`, debajo del hueco donde la fase 2B pondrá el calendario. En la portada no hay listado: allí irá el calendario en pequeño.
- Cada tarjeta: organismo en ceja, nombre, para qué sirve, quién puede pedirla, estado, «Revisado el…» y enlace a la fuente oficial en otra pestaña, avisado en el texto accesible.
- Estado con texto e icono, nunca solo con color. Usa los textos de la función `estado`.
- Primero las que cierran pronto, luego abiertas, próximas y previstas.
- Filtros por territorio y por necesidad, combinables, con número de resultados anunciado. Los filtros se guardan en la dirección (`?territorio=alava&necesidad=contratar`), se pueden compartir y la dirección canónica sigue siendo `/convocatorias/`. Son filtros, no datos personales.
- Nombres de necesidad en pantalla: contratar → «Contratar»; energia → «Energía y medio ambiente»; invertir → «Invertir y comprar maquinaria»; digitalizar → «Digitalizar»; innovar → «Innovar»; emprender → «Empezar un negocio»; comercio → «Comercio y hostelería»; exportar → «Vender fuera»; gestion → «Mejorar la gestión».
- Si un filtro no da resultados: «Ahora mismo no tenemos ayudas revisadas con ese filtro», botón para quitarlo y «Te llamamos».
- Al pie: «Las condiciones las fija cada organismo y pueden cambiar. Comprueba siempre las bases oficiales».

### 4. Que no caduque
- El HTML se genera ya filtrado con la fecha de construcción, y al cargar se vuelve a calcular con la fecha de hoy en Vitoria (`hoyEnMadrid`), para retirar lo que haya cerrado.
- Prepara una reconstrucción diaria de madrugada (función programada de Netlify que llama a un *build hook* guardado como variable de entorno). Déjala documentada y sin activar hasta que la aprobemos.

### 5. Noticias

**Datos.** Una noticia por archivo en `noticias/` (Markdown con cabecera), con estos campos: `titulo`, `subtitulo` (el resumen), `fecha`, `actualizada` (opcional), `ambito` (Euskadi, Álava, Bizkaia, Gipuzkoa, Estado o Europa), `imagen`, `imagen_alt`, `credito_imagen`, `fuente_nombre`, `fuente_url`, `convocatoria` (código de una ayuda del JSON, opcional) y `publicar`. El cuerpo es el texto de la noticia. La construcción falla si falta un campo obligatorio o la fecha no es válida.

**Listado `/noticias/`:**
- Rectángulos alargados en horizontal, uno debajo de otro, a todo el ancho del contenedor: **imagen a la izquierda** (un tercio del ancho, proporción 4:3, esquinas de 14 px) y a la derecha el ámbito en ceja, la **fecha**, el **titular** (H2, Archivo 700) y el **subtítulo** como resumen, en `--muted`, cortado a 3 líneas.
- Fondo `--surface`, filete `--line`, radio de 18 px. Al pasar o al enfocar, el rectángulo sube 2 px y el titular se subraya. Todo el rectángulo es pulsable, pero el enlace es uno solo, el del titular, estirado sobre la tarjeta.
- En el móvil se mantiene horizontal: imagen cuadrada de 104 px a la izquierda, ámbito, fecha y titular; el subtítulo se corta a 2 líneas.
- De la más reciente a la más antigua, 10 por página (`/noticias/pagina/2/`…). Filtro opcional por ámbito con chips.
- En el listado, la imagen es decorativa (`alt=""`): el titular ya lo dice.

**Página de cada noticia** (`/noticias/<titular-en-minúsculas-con-guiones>/`):
- Migas, ámbito, fecha (y «Actualizada el…» si la hay), titular como H1, subtítulo como entradilla e imagen grande con su texto alternativo y su crédito.
- Cuerpo con más información, en este orden cuando aplique: qué ha pasado, a quién afecta, plazos e importes, qué conviene hacer ahora.
- Recuadro con enlace a la fuente oficial. Si la noticia trae `convocatoria`, enlace a esa ayuda en `/convocatorias/`.
- Cierre: «¿Te puede encajar? Pide tu estudio personalizado» y «Te llamamos». Debajo, «Más noticias» con tres rectángulos del mismo estilo.

**Portada:** las tres últimas noticias en el mismo formato y «Ver todas las noticias». Si la más reciente tiene más de 45 días, el bloque no sale en la portada; `/noticias/` se ve siempre.

**Imágenes.** Solo fotos propias o ilustraciones de la marca: no copies fotos de organismos ni de medios. Para las noticias sin imagen, dibuja seis ilustraciones SVG, una por ámbito, con el estilo del calendario de la fase 2B (formas planas y colores del kit, sin texto ni escudos). Las fotos se sirven en AVIF y WebP, a 400, 800 y 1200 px, con `width` y `height`; todas con carga diferida menos la primera de la página.

**Contenido.** No inventes noticias, datos ni enlaces. Pasa las 6 noticias del borrador a archivos con `publicar: false`. Toda cifra y plazo debe estar en la fuente oficial enlazada. Titular de 90 caracteres como máximo, subtítulo de 140 a 180, cuerpo de 250 a 600 palabras, con la voz de la marca y sin hablar de precios.

**Para añadir noticias.** Crea `docs/noticias.md`: cómo añadir una noticia paso a paso, con una plantilla para copiar. Y la orden `npm run noticia -- "Titular"`, que crea el archivo con la fecha de hoy y `publicar: false`.

**SEO de noticias:** título único (titular y «| Estorkia», 60 caracteres como máximo), descripción a partir del subtítulo, dirección canónica, imagen para compartir de 1200 × 630, datos `NewsArticle` (`headline`, `datePublished`, `dateModified`, `image`, autor y editor Estorkia) y `BreadcrumbList`. Fuente RSS en `/noticias/feed.xml`, enlazada desde el `<head>`. El sitemap incluye cada noticia con su `lastmod`.

### 6. SEO
- `/convocatorias/`: título «Convocatorias de subvenciones 2027 en Euskadi | Estorkia». H1 «Convocatorias de ayudas y subvenciones 2027». Texto propio de 120 a 200 palabras sobre cómo leer un plazo.
- `/noticias/`: título «Noticias de ayudas y subvenciones en Euskadi | Estorkia».
- `BreadcrumbList` e `ItemList` con las ayudas visibles. No uses `Event` ni `GovernmentService`.
- Enlaces internos entre cada tipo de ayuda y el tablero ya filtrado.

## Pruebas propias de esta fase

- `node --test` sobre la lógica: 8 pruebas correctas.
- Importador con un Excel bueno, uno con la fecha 31/02/2027, uno con mes 13 y uno con un código repetido: los tres malos se rechazan sin tocar el JSON.
- Con el reloj de Playwright fijado (`page.clock.setFixedTime`) en 28/12/2026, 02/01/2027, 15/02/2027, 16/02/2027 y 31/12/2027: ninguna ayuda cerrada visible y ninguna prevista descrita como abierta. El 15/02 la contratación laboral de Vitoria dice «Último día»; el 16/02 no aparece. Haz esta prueba con datos de prueba publicados, sin tocar los reales.
- Con cero ayudas publicadas, `/convocatorias/` se ve completa y con sentido.
- Noticias: listado en 360, 390, 768 y 1440 px con titulares largos y cortos, con y sin imagen; la imagen queda a la izquierda y nada se solapa. Paginación, filtro por ámbito, página de detalle, «Más noticias» y RSS válido. Con `publicar: false` no aparece en ningún sitio: ni listado, ni portada, ni sitemap, ni RSS. Una noticia sin campo obligatorio hace fallar la construcción.
- `NewsArticle` validado sin errores y con fechas iguales a las visibles.
- Construcción con `CONTEXT=production` y `MOSTRAR_BORRADORES=1`: falla. Con `CONTEXT=deploy-preview`: funciona.
- Todos los filtros, solos y combinados, con teclado y con el botón «atrás» del navegador.
- Enlaces oficiales: comprueba que responden. Si alguno falla, no lo sustituyas: ponlo en el informe.

Aplica el protocolo de verificación completo y entrega con el informe.
