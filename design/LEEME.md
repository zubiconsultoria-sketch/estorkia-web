# design/

Material de diseño que **no se publica** (está fuera de `static/`, así que `build.py` no lo copia a `public/`).

Aquí van, según avance el rediseño:

- `blender/`: escenas y exportaciones del puente 3D.
- `canva/enlaces.md`: enlaces a los diseños de Canva.
- `svg/`: fuentes de las ilustraciones antes de optimizarlas.
- `scripts/mapa.py`: genera el mapa de Euskadi a partir de `fuentes/euskadi-ign.geojson`.
- `fuentes/`: datos de origen (geojson del IGN, etc.).

Lo que sí se publica de aquí se copia, ya optimizado, a `static/assets/` (por ejemplo `img/ilustraciones/`).
