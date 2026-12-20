# Fase 1. Base sólida y arreglos antes de publicar

Lee primero `encargos/0_Reglas_y_marca.md` entero. Copia su contenido en el `CLAUDE.md` del proyecto, conservando lo que ya hubiera que no lo contradiga. Trabaja en la rama `fase-1-base`.

## Objetivo

Que la web nueva tenga todo lo bueno de la publicada (https://estorkia.com), con el diseño nuevo, rápida y sin nada a medias.

## Punto de partida conocido

Comprueba cada punto en el código antes de actuar:

- La portada arranca con `body.intro`, que oculta el menú. El texto de `.hero .copy` solo aparece al añadir la clase `text`, cuando termina el vídeo o la persona se desplaza.
- `assets/hero-ciguena.mp4` pesa unos 9,9 MB y se precarga entero.
- El encuadre del vídeo se calcula en la función `layout` (constantes `STORK` y `TARGET_DESK`) y el vídeo usa un ancho del 131,98 % con `object-fit: fill`. Si cambias sus proporciones, la cigüeña saldrá deformada.
- Hay 7 huecos de foto (`.slot`) y una nota interna visible sobre logotipos.
- Las redes del pie son texto sin enlace.
- `aviso-legal.html` y `privacidad.html` tienen datos marcados como `[pendiente]`.

## Tareas

### 1. Estructura
Cabecera, pie, metadatos y datos estructurados en plantillas únicas. Crea `sitio.json` con los datos generales y los pendientes en `null`.

### 2. Marca
Aplica el kit: tokens, tipografías, radios, filetes y botones. Conserva la composición y las secciones del borrador, y la portada con la cigüeña. Sustituye los colores escritos a mano por variables.

### 3. Portada
- Titular, entradilla, menú y botones visibles desde el primer momento, sin depender del vídeo ni de JavaScript.
- El vídeo es un fondo decorativo: `muted`, `playsinline`, `aria-hidden="true"`, con imagen fija de partida. El texto mantiene contraste AA sobre cualquier fotograma, gracias al velo marino.
- Versiones: escritorio, menos de 4 MB; móvil, vertical o recortada, menos de 2 MB y 720 px de ancho como máximo. Hazlas con `ffmpeg` (H.264, sin audio, `+faststart`). Compara fotogramas con el original: la cigüeña debe verse igual de nítida y con sus proporciones.
- No descargues el vídeo con `prefers-reduced-motion`, ahorro de datos o conexión lenta: deja la imagen fija.
- Añade un botón para pausar y reanudar, accesible con teclado, si dura más de 5 segundos.
- Un solo H1. Botón principal: «Pide tu estudio personalizado». Secundario: «Ver las ayudas».

### 4. Test «¿Qué ayudas encajan contigo?»
Justo debajo de la portada. Mira cómo funciona en https://estorkia.com y rehazlo con el diseño nuevo:
1. ¿Eres autónomo o empresa?
2. ¿Cuántas personas sois? (1, 2–9, 10–49, 50 o más)
3. ¿Dónde está tu actividad? (Vitoria-Gasteiz, resto de Álava, Bizkaia, Gipuzkoa)
4. ¿Qué tienes en mente? (varias: comprar maquinaria o equipos, contratar, digitalizarte, ahorrar energía o instalar renovables, desarrollar un producto nuevo, empezar o ampliar el negocio)
5. ¿Cuándo quieres empezar? (en 3 meses, de 3 a 6, de 6 a 12, ya he empezado)

Detalles: una pregunta a la vez, botones grandes, barra de progreso, volver atrás sin perder respuestas, sin registro. Cada pregunta es un `fieldset` con `legend` y opciones nativas. El cambio de paso lleva el foco a la pregunta nueva y se anuncia a los lectores de pantalla. El resultado enseña entre 1 y 3 **tipos** de ayuda con enlace a su página, el texto «Esto es una orientación. En el estudio te decimos qué ayudas concretas puedes pedir» y el botón al formulario. Si eligió «ya he empezado», añade: «Muchas ayudas hay que pedirlas antes de empezar. Cuéntanoslo cuanto antes». Las respuestas pasan al formulario por `sessionStorage`, nunca por la dirección. Sin JavaScript, en lugar del test se ve un enlace al formulario.

### 5. Páginas y direcciones
Conserva exactamente estas direcciones, con el diseño nuevo:

`/` · `/tipos-de-ayuda/` · `/tipos-de-ayuda/inversion/` · `/tipos-de-ayuda/contratacion/` · `/tipos-de-ayuda/digitalizacion/` · `/tipos-de-ayuda/energia/` · `/tipos-de-ayuda/innovacion/` · `/contacto/` · `/enlaces/` · `/aviso-legal/` · `/privacidad/` · `/cookies/` · `/gracias/`

Recupera los textos de la web publicada, mejóralos con la voz de marca y **quita todo lo que hable de pagos**: el bloque «Nuestra garantía», «Si no hay subvención, no te cuesta nada» y las preguntas «¿Cuánto cuesta trabajar con Estorkia?» y «¿Y si no me conceden la ayuda?». Las direcciones antiguas acabadas en `.html` redirigen con 301, y `/como-funciona/` redirige con 301 a `/como-trabajamos/`. Crea una página 404 con la marca y salida al inicio y al formulario.

### 5b. Menú y apartados nuevos
Monta el menú y las páginas de la tabla «Estructura de la web» del archivo de reglas. Convocatorias y Noticias se rellenan en la fase 2: de momento, déjalas con su título, una entradilla y el botón «Te llamamos», sin huecos.

**Sobre nosotros** (`/sobre-nosotros/`):
- Usa **exactamente** el texto de `encargos/archivos/sobre-nosotros.md`. No añadas, no adornes y no inventes nada.
- Si ese archivo aún tiene el párrafo entre corchetes «[POR QUÉ EMPEZAMOS…]», en la vista previa se ve con una cinta «Pendiente de los socios», y la construcción de producción falla con un mensaje claro hasta que lo cambien.
- Orden: ceja «Sobre nosotros», H1 «Tres socios de Vitoria-Gasteiz que te ayudan a crecer», el texto «Cómo empezamos y por qué», «De dónde viene el nombre» con el sello, y los tres socios.
- Socios: tres tarjetas iguales con nombre, «Socio» y su frase si existe. Foto si existe en `sitio.json`; si no, su inicial en un círculo del kit, con el mismo acabado para los tres. Debajo, «Te atiende quien lleva tu expediente».
- Al final, «Pide tu estudio personalizado» y «Te llamamos».
- SEO: título «Sobre Estorkia: consultoría de subvenciones en Vitoria», datos `AboutPage` y `Organization` con `founder` para los tres nombres.

**Cómo trabajamos** (`/como-trabajamos/`):
- Los cuatro pasos (estudio, solicitud, justificación y cobro) con qué hacemos nosotros y qué haces tú en cada uno.
- «Qué necesitamos de ti»: datos de la empresa, información del proyecto y presupuestos; después, facturas y justificantes.
- Los cinco tipos de ayuda con enlace a su página.
- Preguntas frecuentes, sin ninguna sobre precio.
- SEO: título «Cómo trabajamos: de la solicitud al cobro | Estorkia».

En la portada, «Cómo trabajamos» se ve en resumen con enlace a su página.

### 6. Formulario de estudio
- **Primer envío, tres datos:** qué quieres hacer, nombre y teléfono, los tres obligatorios. Formulario de Netlify `estudio`.
- Al enviarlo se llega a `/gracias/`, que confirma y ofrece un **segundo formulario opcional**, `estudio-detalles`: empresa, correo, municipio y cuéntanos más. Un código aleatorio oculto, guardado en `sessionStorage`, une los dos envíos. Si alguien abre `/gracias/` directamente, el segundo formulario no se muestra.
- Junto al botón, «Qué pasa después»: te llamamos en 24 horas laborables, nos vemos un cuarto de hora, recibes tu estudio por correo.
- Teléfono: acepta espacios, guiones y prefijo +34; valida 9 cifras que empiecen por 6, 7, 8 o 9. `type="tel"` y `autocomplete="tel"`.
- Errores junto al campo, con texto que explica cómo arreglarlo y `aria-describedby`. Si el envío falla, no se pierde lo escrito y se ofrece el correo estorkia@estorkia.com.
- Campo trampa contra correo basura. Evita el doble envío.
- Bajo el botón: para qué se usan los datos y enlace a la política de privacidad.

### 7. «Te llamamos»
Botón en la cabecera, el pie y una barra fija inferior en móvil, junto a «Pide tu estudio». Abre un `<dialog>` con nombre, teléfono y cuándo te viene bien (mañana, mediodía, tarde). Formulario de Netlify `te-llamamos`. Confirmación: «Te llamamos en 24 horas laborables». El foco entra y vuelve al botón al cerrar, y se cierra con Escape. Sin JavaScript, el botón lleva a `/contacto/`, donde está el mismo formulario. La barra fija no tapa contenido, ni el pie, ni el teclado del móvil.

### 8. Limpieza
- Huecos de foto: usa las fotos reales que haya en `assets`. Si no hay, rediseña el bloque con el motivo del puente e iconos para que quede completo.
- Organismos: nombres en texto bien compuesto, sin logotipos ni notas internas. Cambia «Tramitamos ayudas de estos organismos» por «Trabajamos con ayudas de estos organismos».
- Redes, con enlace y nombre accesible: linkedin.com/company/estorkia, instagram.com/estorkia, facebook.com/estorkia, x.com/estorkia.
- Legales: reúne los pendientes en `sitio.json`. Mientras falten NIF o domicilio, la construcción de producción debe **fallar con un mensaje claro** y la vista previa debe funcionar. No redactes cláusulas legales nuevas: apunta lo que debe revisar el asesor, por ejemplo Netlify como proveedor que recibe los formularios.

### 9. SEO
- Título único de 50 a 60 caracteres y descripción única de 120 a 155 en cada página. Propuestas:

| Página | Título |
|---|---|
| Inicio | Subvenciones para empresas en Vitoria-Gasteiz \| Estorkia |
| Tipos de ayuda | Tipos de subvenciones para pymes y autónomos \| Estorkia |
| Contratación | Subvenciones para contratar personal en Euskadi \| Estorkia |
| Inversión | Ayudas para comprar maquinaria en Euskadi \| Estorkia |

- Dirección canónica absoluta, Open Graph y tarjeta de X en todas. Imagen para compartir de 1200 × 630.
- Datos estructurados JSON-LD: `ProfessionalService` en el inicio, sin teléfono ni precios; `BreadcrumbList` en interiores; `FAQPage` solo si las preguntas son visibles y con texto idéntico. No marques nada que no se vea.
- `sitemap.xml` generado, solo con páginas indexables. `robots.txt` que lo enlaza. `noindex` en `/gracias/` y `/enlaces/`, sin bloquearlas en `robots.txt`.
- Cada página de tipo de ayuda: para quién, qué suele cubrir, qué hay que tener preparado, errores frecuentes y tres preguntas. Mínimo 350 palabras útiles y distintas entre sí, sin importes ni plazos que no estén en los datos.

## Pruebas propias de esta fase

- Con el vídeo bloqueado y con la red en «Slow 4G», el H1 y el botón principal se ven en la primera pantalla a 390 × 844.
- El vídeo móvil es el que se descarga a 390 px, y solo ese.
- Test completo con teclado, con ratón y volviendo atrás. Sus respuestas llegan al formulario.
- Formularios: envío correcto, campos vacíos, teléfono mal escrito, doble clic y fallo de red. Comprueba en el HTML final que Netlify detectará los tres formularios. El envío real solo se puede probar en la vista previa de Netlify: si no tienes acceso, déjalo como pendiente.
- Todas las direcciones de la lista responden 200; las antiguas `.html`, 301; una inventada, 404.
- Ningún título, descripción o H1 repetido.
- El menú lleva los cuatro apartados en el orden pedido, en escritorio y en móvil, y marca con `aria-current="page"` el apartado en el que estás.
- `/sobre-nosotros/` tiene el texto del archivo palabra por palabra: compáralo con un script.

Aplica el protocolo de verificación completo y entrega con el informe.
