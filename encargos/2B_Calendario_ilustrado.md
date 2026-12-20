# Fase 2B. Calendario ilustrado de ayudas

Lee primero `encargos/0_Reglas_y_marca.md`. Requisito: fase 2 aprobada, porque usa sus datos y su lógica. Rama `fase-2b-calendario`.

## Objetivo

Un calendario dibujado del año 2027. Doce escenas ilustradas de Álava, una por mes. La persona pincha un mes y ve las ayudas abiertas o previstas. Tiene que ser la pieza más memorable de la web y, a la vez, una herramienta útil que se pueda compartir y que Google entienda.

**La idea:** la cigüeña de Estorkia cruza el año de mes en mes sobre el puente coral y en cada parada trae buenas noticias.

## Dónde va

Solo en dos sitios, sin página propia:

1. **Completo en Convocatorias** (`/convocatorias/`), arriba del todo, encima del listado de la fase 2, con el ancla `#calendario`.
2. **En pequeño en la portada**, entre el test y «Cómo trabajamos»: los doce meses en pequeño; cada uno lleva a `/convocatorias/` con su mes abierto (`/convocatorias/#marzo`).

Es el mismo componente con dos tamaños, no dos copias.

## Diseño

### Composición
- **Escritorio (desde 1024 px):** rejilla de 4 × 3. Debajo, a todo el ancho, el panel del mes elegido.
- **Tableta:** 3 × 4. **Móvil:** 2 × 6, sin desplazamiento horizontal. Al pulsar, la página baja con suavidad hasta el panel, sin que la cabecera fija tape el título.
- El **puente coral con tirantes** une los meses de cada fila por debajo. Es un dibujo decorativo, continuo, que encaja en los tres tamaños.
- Fondo `--bg`, casillas en `--surface` con filete `--line` y radio de 18 px. Panel en `--deep`, con tarjetas en `--deep-2`.

### Casilla de mes
- Escena ilustrada arriba, en proporción 16:11; debajo, nombre del mes en Archivo 700 y número de ayudas en IBM Plex Mono: «13 ayudas», «1 ayuda» o «En revisión» si no hay publicadas.
- **Estados, siempre con algo más que color:** normal; al pasar, sube 4 px y la escena se anima; foco, anillo de 3 px; elegido, filete coral grueso, pestaña inferior que conecta con el panel y la cigüeña posada encima; mes actual, etiqueta «Este mes»; mes pasado, escena atenuada, texto legible y etiqueta «Pasado», y se puede seguir pulsando.

### Las doce ilustraciones
SVG propios, dibujados por ti, con un mismo lenguaje: formas planas y geométricas, pocos detalles, contorno solo donde ayude, esquinas suaves y composición en tres planos (fondo, medio y primero). Lienzo `viewBox="0 0 320 220"`. Colores **solo del kit** y mezclas de esos colores con crema o marino. Luz coherente con la estación.

| Mes | Escena |
|---|---|
| Enero | Plaza con soportales y miradores blancos nevada, huellas en la nieve |
| Febrero | La cigüeña llega a un campanario. Es el mes de la marca: en el refranero, por San Blas la cigüeña verás |
| Marzo | Nido en construcción en lo alto de la torre, ramas y viento |
| Abril | Tambores y faroles de noche, por San Prudencio |
| Mayo | Anillo Verde en flor, una bicicleta |
| Junio | Campos verdes de la Llanada Alavesa, con monte al fondo |
| Julio | Campo de cereal segado con balas de paja y sol alto |
| Agosto | Paraguas abierto que baja sobre la plaza, pañuelos y confeti, por las fiestas de La Blanca |
| Septiembre | Viñedo de Rioja Alavesa y cesto de uvas |
| Octubre | Humedal de Salburua, carrizos y aves en vuelo |
| Noviembre | Hayedo con hojas coral y niebla |
| Diciembre | Calle del casco viejo con luces y ventanas encendidas |

Reglas del dibujo:
- La cigüeña es la misma en las doce: cuerpo crema, alas marino, pico y patas coral. Diséñala una vez como `<symbol>` y reutilízala. No aparece en todas las escenas: en las demás queda fuera, porque vuela de mes en mes.
- Sin personas reconocibles, sin logotipos ajenos, sin escudos y sin texto dentro de los dibujos. En agosto, solo el paraguas, sin muñeco.
- No copies ilustraciones existentes ni uses imágenes de banco.
- Cada escena, menos de 12 KB optimizada con SVGO; las doce juntas, menos de 100 KB. Si usas degradados o recortes, identificadores únicos por mes para que no choquen.
- `aria-hidden="true"`: el nombre del mes ya lo dice todo.

**Cómo asegurar la calidad.** Haz primero la cigüeña, enero y agosto. Exporta las tres a PNG a 640 px y a 160 px, míralas y corrige proporciones, peso visual y legibilidad en pequeño. Solo cuando las tres parezcan de la misma mano, dibuja las demás. Al final monta una lámina con las doce y míralas juntas. Rehaz las que desentonen. Pregúntate en cada una: ¿se reconoce la escena en dos segundos, a 160 px y sin leer el mes?

### Movimiento
- Al entrar en pantalla, las casillas aparecen en orden, con 40 ms entre ellas.
- Al elegir mes, la cigüeña vuela en arco hasta él en 600 ms como máximo, con `transform`. Si se elige otro a mitad de vuelo, cambia de rumbo sin saltos.
- Cada escena tiene un solo gesto al pasar por encima: cae nieve, gira la rueda, se mecen los carrizos.
- Con movimiento reducido: sin vuelo ni gestos; la cigüeña aparece ya posada.
- Solo `transform` y `opacity`. Nada se mueve en bucle sin que la persona lo pida.

### Panel del mes
- Ceja «Enero 2027», título «Ayudas para enero» y recuento: «5 abiertas y 8 previstas».
- Dos grupos con título: **«Con plazo conocido»** (claves `ultimo-mes`, `abierta` y `proxima`) y **«Se esperan»** (claves `prevista` y `por-confirmar`), con la nota: «Fechas estimadas por la edición anterior. Pueden cambiar».
- Tarjeta: organismo, nombre, estado, para qué sirve, y un `<details>` «Más información» con quién puede pedirla, «Revisado el…» y enlace oficial. Reutiliza la tarjeta del tablero.
- Más de 6 en un grupo: se ven 6 y un botón «Ver las 8 restantes».
- Botones «Mes anterior» y «Mes siguiente», sin dar la vuelta al año.
- Cierre del panel: «¿Alguna encaja contigo? Pide tu estudio personalizado», y «Te llamamos».
- Mes sin ayudas publicadas: «Estamos revisando las ayudas de este mes», con «Te llamamos». Nunca un panel en blanco.

### Filtros
Territorio (Todos, Álava, Bizkaia, Gipuzkoa) y necesidad, con los nombres de la fase 2. Al cambiarlos se actualizan los números de las doce casillas y el panel, y se anuncia el resultado. La elección de territorio se recuerda en `localStorage`, con `try/catch`.

## Comportamiento

- Datos y reglas: `ayudas-2027.json` y `calendario-logica.mjs`. No repitas la lógica en otro sitio. El año sale de los datos, no del código.
- Mes inicial: el de la dirección si lo hay; si no, `mesInicial(hoy)`.
- Cada mes tiene su dirección: `#enero`, `#febrero`… Se puede compartir y funciona con «atrás» y «adelante».
- **Sin JavaScript:** las casillas son enlaces a doce secciones que ya están en el HTML, todas visibles una debajo de otra. JavaScript las convierte en panel único. Es obligatorio: es lo que leen los buscadores.
- Al elegir un mes con JavaScript: se ocultan las otras secciones con `hidden`, la casilla elegida lleva `aria-current="true"` y el foco va al título del panel (`tabindex="-1"`). En la carga inicial, el foco no se mueve.
- Con teclado, las casillas se recorren con Tab y se abren con Intro. Nombre accesible completo: «Enero, 13 ayudas, este mes».
- Imprimir: hoja de estilos que saca los doce meses en lista, sin dibujos grandes, con logotipo y fecha de revisión.

## SEO

- El calendario es una sección de `/convocatorias/`, que ya tiene título y H1 de la fase 2. Respeta la jerarquía: H2 «Calendario de ayudas 2027» y un H3 por mes: «Ayudas de enero de 2027 en Euskadi». En la portada, H2 «Calendario de ayudas 2027» y los meses sin encabezado.
- Texto útil de 200 a 300 palabras: cómo usarlo, qué diferencia hay entre una ayuda abierta y una prevista, y por qué conviene prepararse antes de que abra.
- Tres preguntas frecuentes visibles: ¿Qué significa «se espera para»? ¿Cada cuánto se revisa? ¿Qué preparo antes de que abra?
- `BreadcrumbList`, y `FAQPage` con texto idéntico al visible. No uses `Event`: las fechas previstas no son eventos confirmados.
- La imagen para compartir de `/convocatorias/` pasa a ser la lámina de los doce meses con el sello, a 1200 × 630.
- Enlaces internos a `/convocatorias/#calendario` desde la portada, las noticias que tengan convocatoria y las cinco páginas de tipos de ayuda.
- Los SVG no retrasan el contenido principal. Reserva su espacio: CLS menor de 0,05.

## Pruebas propias de esta fase

1. Los números de las doce casillas coinciden con `ayudasDelMes` para cada combinación de territorio y necesidad. Compruébalo con un bucle, no con un ejemplo.
2. Con los borradores visibles, fecha 02/01/2027 y sin filtro de necesidad, Álava da 13 en enero y 6 en diciembre; Bizkaia, 8 y 6; Gipuzkoa, 8 y 6. Si el Excel ha cambiado, calcula los valores nuevos con la lógica y explícalo.
3. Reloj fijado en 28/12/2026, 02/01/2027, 16/02/2027, 01/07/2027 y 01/01/2028: mes inicial, «Este mes», meses pasados y estados correctos.
4. Entrar por `/convocatorias/#marzo`, cambiar a mayo y pulsar «atrás»: vuelve a marzo, con su panel y su casilla.
5. Una dirección inventada, como `#mesfalso`, abre el mes inicial sin errores.
6. Pulsar diez meses muy rápido: la cigüeña y el panel acaban en el último.
7. Recorrido entero solo con teclado, y árbol de accesibilidad revisado.
8. Sin JavaScript se leen los doce meses. Desde la portada, pulsar marzo abre `/convocatorias/` con marzo elegido y su panel a la vista.
13. Las anclas de los meses no chocan con las del listado ni con `#calendario`.
9. Con cero ayudas publicadas, calendario completo y mensajes correctos.
10. Capturas a 360, 390, 768, 1024 y 1440 px, con meses de mucho y de poco contenido y nombres largos. Míralas una a una.
11. Lámina de las doce ilustraciones a 160 y 640 px, incluida en el informe.
12. Vista de impresión en PDF.

Aplica el protocolo de verificación completo y entrega con el informe.
