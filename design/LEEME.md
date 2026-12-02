# design/

Material de diseño que **no se publica** (está fuera de `static/`, así que `build.py` no lo copia a `public/`).

Aquí van, según avance el rediseño:

- `blender/`: escenas y exportaciones del puente 3D.
- `canva/enlaces.md`: enlaces a los diseños de Canva.
- `svg/`: las ilustraciones de `src/ilustraciones.py` como SVG sueltos para abrirlas en un editor. Se regeneran con `python3 src/ilustraciones.py` (la fuente de verdad es el código, no estos archivos).
- `scripts/mapa.py`: genera `static/assets/img/ilustraciones/euskadi.svg` a partir de `fuentes/euskadi-ign.topojson` (`python3 design/scripts/mapa.py`). `src/test-ilustraciones.py` comprueba que el SVG publicado es el que sale del script.
- `fuentes/`: datos de origen.

## Fuentes y licencias

- `fuentes/euskadi-ign.topojson`: límites provinciales de Araba/Álava (01), Bizkaia (48) y Gipuzkoa (20), recortados de `es/provinces.json` del paquete npm [`es-atlas@0.6.0`](https://github.com/martgnz/es-atlas) (licencia MIT, © Martín González), generado a partir de los datos del **Instituto Geográfico Nacional** (© Instituto Geográfico Nacional, CC BY 4.0). Para regenerarlo: `python3 design/scripts/mapa.py --recortar ruta/a/es-atlas/es/provinces.json`. (El IGN no era accesible directamente desde el entorno de trabajo.)

Lo que sí se publica de aquí se copia, ya optimizado, a `static/assets/` (por ejemplo `img/ilustraciones/`).
