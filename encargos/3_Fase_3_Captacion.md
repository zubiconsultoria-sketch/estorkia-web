# Fase 3. Lo que no tiene la competencia

Lee primero `encargos/0_Reglas_y_marca.md`. Requisito: fases 1, 2 y 2B aprobadas. Rama `fase-3-captacion`.

## Objetivo

Convertir visitas en conversaciones. Cada pieza resuelve una duda real de una pyme y termina en «Pide tu estudio» o «Te llamamos». Un solo botón principal por pantalla: que no compitan entre sí.

## Tareas

### 1. «¿Llego a tiempo?»
Página `/llego-a-tiempo/` y bloque compacto en la portada. Tres preguntas: qué vas a hacer (comprar, contratar, hacer una obra o instalación, digitalizarte, otra cosa), cuándo, y si ya has pagado, firmado o empezado algo.

| Situación | Respuesta |
|---|---|
| No ha empezado | «Estás a tiempo de mirarlo. Antes de pagar o firmar, habla con nosotros» |
| Empieza en menos de un mes | «Espera un momento. Muchas ayudas hay que pedirlas antes de empezar» |
| Ya ha pagado, firmado o empezado | «Puede que todavía haya opciones. Depende de cada ayuda y lo miramos contigo» |
| No lo sabe | «Te ayudamos a aclararlo en una llamada corta» |

Si se cumplen varias, gana la más urgente: ya ha empezado, después menos de un mes. Siempre debajo: «Esto es una orientación. Mandan las bases de cada ayuda». Nunca afirma que alguien tiene derecho a una ayuda ni que la ha perdido. Las respuestas pasan al formulario por `sessionStorage`. Reutiliza el componente del test de la fase 1.

### 2. Reserva de llamada
Si `sitio.json` tiene enlace de reservas, botón «Elige hora para tu llamada» en `/contacto/` y `/gracias/`. Se abre en otra pestaña, sin incrustar nada de terceros. Si es `null`, no aparece.

### 3. «Esto es lo que recibes»
Estudio de ejemplo que se hojea en la página, como un documento de 4 hojas: resumen, ayudas que encajan, calendario y próximos pasos. Empresa claramente inventada, «Taller Ejemplo», con la etiqueta «Ejemplo con datos ficticios» **en cada hoja**. Las ayudas se describen por tipo, sin convocatorias ni importes. Contenido en HTML real, no en imagen. Se pasa con botones y teclado; en móvil, hojas apiladas.

### 4. «Avísame cuando abra»
En cada ayuda prevista del tablero y del calendario. Pide solo el correo, con casilla de consentimiento **sin marcar** y obligatoria: «Quiero que me aviséis por correo cuando abra esta ayuda». Formulario de Netlify único, `avisame`, con el código y el nombre de la ayuda en campos ocultos. Confirma sin cambiar de página. No prometas fecha. Deja escrito en el informe que el envío de los avisos será manual hasta que decidamos otra cosa.

### 5. Los tres socios en la portada
Los socios ya tienen su sitio en Sobre nosotros (fase 1). En la portada, una franja breve con los tres nombres, «Te atiende quien lleva tu expediente» y enlace a `/sobre-nosotros/`. Reutiliza las mismas tarjetas.

### 6. Calendario en PDF
Si `sitio.json` tiene el PDF, descarga junto al calendario de `/convocatorias/`, directa y sin pedir datos a cambio. Al lado, de forma opcional, «Avisadme de las novedades», con su propio consentimiento. Si es `null`, el botón usa la vista de impresión de la fase 2B.

### 7. Páginas locales
Cuatro páginas, solo si cada una aporta algo propio: `/subvenciones-para-contratar-en-vitoria/`, `/subvenciones-comercio-hosteleria-alava/`, `/subvenciones-autonomos-alava/` y `/subvenciones-industria-alava/`. Cada una: respuesta directa en el primer párrafo, ayudas publicadas que encajan sacadas de los datos, qué preparar, errores habituales, preguntas propias y enlaces a `/convocatorias/#calendario` y al tipo de ayuda. Mínimo 400 palabras distintas. Si dos se parecen en más de un 30 % del texto, reescríbelas o únelas. No crees páginas en serie cambiando el nombre del municipio.

### 8. Página para anuncios
`/estudio/`: un solo mensaje, titular que repite lo que se buscó, test, «Te llamamos» y tres preguntas. Cabecera solo con el logotipo y pie con los legales. `noindex` y fuera del sitemap.

## Pruebas propias de esta fase

- «¿Llego a tiempo?»: todas las combinaciones de respuestas, generadas con un bucle, dan el mensaje de la tabla.
- `avisame`: sin consentimiento no se envía; la ayuda correcta viaja en cada caso, probado desde tres tarjetas distintas.
- Con todos los valores de `sitio.json` en `null` y con todos rellenos: las dos versiones se ven completas.
- Páginas locales: comparación de texto entre ellas y enlaces internos correctos.
- `/estudio/`: `noindex` presente, fuera del sitemap y sin enlaces que distraigan.
- Un solo botón principal por pantalla en la portada, comprobado en capturas.
- Recuerda que ninguna pieza puede insinuar precio ni garantía.

Aplica el protocolo de verificación completo y entrega con el informe.
