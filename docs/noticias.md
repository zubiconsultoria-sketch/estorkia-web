# Cómo añadir una noticia

Cada noticia es un archivo de texto en la carpeta `src/noticias/`. La web la convierte en página, la pone en el listado, en la portada (si es reciente), en el mapa del sitio y en el RSS.

## Paso a paso

1. Crea el archivo con el titular:

   ```
   npm run noticia -- "Titular de la noticia"
   ```

   Se crea `src/noticias/titular-de-la-noticia.md` con la fecha de hoy y `publicar: false`.

2. Rellena la cabecera (lo que va entre las dos líneas `---`) y escribe el texto debajo.
3. Mira cómo queda en local, con los borradores a la vista:

   ```
   MOSTRAR_BORRADORES=1 npm run serve
   ```

4. Cuando esté revisada, cambia `publicar: false` por `publicar: true` y súbela a la rama de trabajo.

## Campos de la cabecera

| Campo | Obligatorio | Qué poner |
|---|---|---|
| `titulo` | Sí | Titular, 90 caracteres como máximo. Dicta también la dirección de la página. |
| `subtitulo` | Sí | Resumen de 140 a 180 caracteres. Sale en el listado y en Google. |
| `fecha` | Sí | Fecha de publicación, `AAAA-MM-DD` entre comillas. |
| `actualizada` | No | Si se cambia algo importante después, la fecha del cambio. |
| `ambito` | Sí | Uno de: Euskadi, Álava, Bizkaia, Gipuzkoa, Estado, Europa. |
| `imagen` | No | Nombre base de una foto propia (ver abajo). Sin foto se usa la ilustración del ámbito. |
| `imagen_alt` | Con foto | Qué se ve en la foto, en una frase. |
| `credito_imagen` | Con foto | Autoría de la foto. |
| `fuente_nombre` | Sí | Boletín u organismo, p. ej. «Boletín Oficial del País Vasco, n.º 232». |
| `fuente_url` | Sí | Enlace a la fuente oficial. |
| `convocatoria` | No | Código de una ayuda del Excel (columna «Código») para enlazarla. |
| `publicar` | Sí | `false` mientras se prepara; `true` para publicarla. |

Si falta un campo obligatorio o una fecha no es válida, la web no se construye y dice qué falta.

## Reglas del texto

- Cuerpo de 250 a 600 palabras, con estos apartados cuando apliquen: «Qué ha pasado», «A quién afecta», «Plazos e importes» y «Qué conviene hacer ahora».
- Toda cifra y todo plazo deben estar en la fuente oficial enlazada.
- Tuteo y frases cortas. Nada de precios ni de prometer resultados: «podría encajar», «lo miramos contigo».
- Solo fotos propias o ilustraciones de la marca: no se copian fotos de organismos ni de medios.

## Fotos

Una foto propia en proporción 4:3 se guarda en `src/assets/img/noticias/` en estos tamaños y formatos, con el mismo nombre base (por ejemplo `pleno-spri`):

- `pleno-spri-400.avif`, `pleno-spri-800.avif`, `pleno-spri-1200.avif`
- `pleno-spri-400.webp`, `pleno-spri-800.webp`, `pleno-spri-1200.webp`
- `pleno-spri-og.jpg` de 1200 × 630 para compartir en redes

Si falta alguno, la construcción se para y dice cuál.

## Plantilla para copiar

```markdown
---
titulo: "Titular de la noticia"
subtitulo: "Resumen de 140 a 180 caracteres: qué ha pasado y a quién afecta, con el dato más importante y el plazo si lo hay."
fecha: "2027-01-15"
ambito: "Euskadi"
fuente_nombre: "Boletín Oficial del País Vasco, n.º 10"
fuente_url: "https://www.euskadi.eus/bopv2/datos/..."
publicar: false
---
## Qué ha pasado

## A quién afecta

## Plazos e importes

## Qué conviene hacer ahora
```
