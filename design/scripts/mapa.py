#!/usr/bin/env python3
"""Mapa de Euskadi (Álava, Bizkaia y Gipuzkoa) para la escena «De aquí» (E7).

Lee design/fuentes/euskadi-ign.topojson (límites provinciales del IGN, vía es-atlas 0.6.0), decodifica el TopoJSON
(arcos con deltas + transform), simplifica cada arco con Douglas-Peucker (tolerancia 0,002°; al simplificar arcos
y no anillos, las fronteras compartidas siguen encajando), proyecta con una UTM 30N aproximada lineal (equirectangular
con el coseno de la latitud media, en km) y escribe static/assets/img/ilustraciones/euskadi.svg con
<path id="alava|bizkaia|gipuzkoa">, <circle id="vitoria">, role="img" y <title>.

Uso (desde la raíz del repositorio, solo biblioteca estándar):
  python3 design/scripts/mapa.py                     escribe el SVG
  python3 design/scripts/mapa.py --stdout            lo imprime (lo usa src/test-ilustraciones.py)
  python3 design/scripts/mapa.py --recortar ARCHIVO  regenera la fuente desde es-atlas/es/provinces.json"""
import json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
FUENTE = ROOT / 'design/fuentes/euskadi-ign.topojson'
DESTINO = ROOT / 'static/assets/img/ilustraciones/euskadi.svg'
PROVINCIAS = {'01': 'alava', '48': 'bizkaia', '20': 'gipuzkoa'}
NOMBRES = {'alava': 'Álava', 'bizkaia': 'Bizkaia', 'gipuzkoa': 'Gipuzkoa'}
VITORIA = (-2.6727, 42.8467)
TOLERANCIA = 0.002
W, H, MARGEN = 600, 420, 30
NAVY, CORAL, CORAL_A, BLANCO, CIELO, GRIS = '#1D3557', '#E76F51', '#B4462A', '#FFFFFF', '#A8C5DA', '#55657A'


def recortar(origen):
    """Copia de provinces.json de es-atlas solo con las tres provincias y los arcos que usan (renumerados)."""
    topo = json.loads(pathlib.Path(origen).read_text(encoding='utf-8'))
    geoms = [g for g in topo['objects']['provinces']['geometries'] if g['id'] in PROVINCIAS]
    usados = sorted({i if i >= 0 else ~i for g in geoms for i in _indices(g)})
    nuevo = {v: k for k, v in enumerate(usados)}
    re_ = lambda i: nuevo[i] if i >= 0 else ~nuevo[~i]

    def renumerar(arcs):
        return [renumerar(a) for a in arcs] if isinstance(arcs, list) else re_(arcs)
    for g in geoms:
        g['arcs'] = renumerar(g['arcs'])
    salida = {'type': 'Topology', 'transform': topo['transform'],
              'objects': {'provincias': {'type': 'GeometryCollection', 'geometries': geoms}},
              'arcs': [topo['arcs'][i] for i in usados]}
    FUENTE.write_text(json.dumps(salida, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{FUENTE.relative_to(ROOT)}: {len(geoms)} provincias, {len(usados)} arcos')


def _indices(g):
    def plano(a):
        return [y for x in a for y in plano(x)] if isinstance(a, list) else [a]
    return plano(g['arcs'])


def decodificar(topo):
    """Arcos en grados: deshace los deltas y aplica scale + translate."""
    (sx, sy), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']
    arcos = []
    for arco in topo['arcs']:
        x = y = 0
        pts = []
        for dx, dy in arco:
            x += dx; y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcos.append(pts)
    return arcos


def douglas_peucker(pts, tol):
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    dx, dy = x1 - x0, y1 - y0
    largo = math.hypot(dx, dy)
    def dist(p):
        if largo == 0:
            return math.hypot(p[0] - x0, p[1] - y0)
        return abs(dy * (p[0] - x0) - dx * (p[1] - y0)) / largo
    i, dmax = max(((i, dist(p)) for i, p in enumerate(pts[1:-1], 1)), key=lambda t: t[1])
    if dmax <= tol:
        return [pts[0], pts[-1]]
    return douglas_peucker(pts[:i + 1], tol)[:-1] + douglas_peucker(pts[i:], tol)


def anillos(geom, arcos):
    """Anillos (listas de puntos en grados) de un Polygon o MultiPolygon."""
    polys = [geom['arcs']] if geom['type'] == 'Polygon' else geom['arcs']
    out = []
    for poly in polys:
        for anillo in poly:
            pts = []
            for i in anillo:
                a = arcos[i] if i >= 0 else arcos[~i][::-1]
                pts += a if not pts else a[1:]
            out.append(pts)
    return out


def generar():
    topo = json.loads(FUENTE.read_text(encoding='utf-8'))
    arcos = [douglas_peucker(a, TOLERANCIA) for a in decodificar(topo)]
    geoms = {PROVINCIAS[g['id']]: anillos(g, arcos) for g in topo['objects']['provincias']['geometries']}
    todos = [p for rs in geoms.values() for r in rs for p in r]
    lat0 = (min(p[1] for p in todos) + max(p[1] for p in todos)) / 2
    lon0 = (min(p[0] for p in todos) + max(p[0] for p in todos)) / 2
    km = lambda p: ((p[0] - lon0) * math.cos(math.radians(lat0)) * 111.32, (p[1] - lat0) * 110.57)
    xs, ys = zip(*(km(p) for p in todos))
    esc = min((W - 2 * MARGEN) / (max(xs) - min(xs)), (H - 2 * MARGEN) / (max(ys) - min(ys)))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    proy = lambda p: (W / 2 + (km(p)[0] - cx) * esc, H / 2 - (km(p)[1] - cy) * esc + 8)
    num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')

    def d(rs):
        partes = []
        for r in rs:
            q = [proy(p) for p in r]
            if q[0] == q[-1]:
                q = q[:-1]
            partes.append(f'M{num(q[0][0])} {num(q[0][1])}' + ''.join(
                f'l{num(b[0] - a[0])} {num(b[1] - a[1])}' for a, b in zip(q, q[1:])) + 'z')
        return ''.join(partes)

    def centro(nombre):
        r = max(geoms[nombre], key=len)
        q = [proy(p) for p in r]
        return sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q)

    relleno = {'alava': (CORAL, '.28'), 'bizkaia': (CIELO, '.6'), 'gipuzkoa': (CIELO, '.38')}
    ajuste = {'alava': (-43, -24), 'bizkaia': (-10, 8), 'gipuzkoa': (0, 10)}
    paths = ''.join(f'<path id="{k}" class="territorio" data-orden="{i}" fill="{relleno[k][0]}" fill-opacity="{relleno[k][1]}" d="{d(geoms[k])}"/>'
                    for i, k in enumerate(('alava', 'bizkaia', 'gipuzkoa')))
    etiquetas = ''.join(
        f'<text x="{num(centro(k)[0] + ajuste[k][0])}" y="{num(centro(k)[1] + ajuste[k][1])}">{NOMBRES[k].upper()}</text>'
        for k in ('alava', 'bizkaia', 'gipuzkoa'))
    vx, vy = proy(VITORIA)
    mar = ''.join(f'<path d="M{x} {y}q9 -5 18 0t18 0t18 0"/>' for x, y in ((92, 40), (120, 56), (330, 30), (360, 46)))
    titulo = 'Mapa de Euskadi con sus tres territorios, Álava, Bizkaia y Gipuzkoa, y Vitoria-Gasteiz marcada en Álava'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="mapa-titulo">'
            f'<title id="mapa-titulo">{titulo}</title>'
            f'<g class="mar" fill="none" stroke="{CIELO}" stroke-width="2.4" stroke-linecap="round">{mar}</g>'
            f'<g class="territorios" stroke="{NAVY}" stroke-width="2.2" stroke-linejoin="round">{paths}</g>'
            f'<g class="etiquetas" fill="{GRIS}" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="13" font-weight="500" letter-spacing="1.6" text-anchor="middle">{etiquetas}</g>'
            f'<g class="vitoria"><circle cx="{num(vx)}" cy="{num(vy)}" r="14" fill="{CORAL}" fill-opacity=".22"/>'
            f'<circle id="vitoria" cx="{num(vx)}" cy="{num(vy)}" r="5.5" fill="{CORAL_A}" stroke="{BLANCO}" stroke-width="2"/>'
            f'<g transform="translate({num(vx)} {num(vy - 8)})"><g id="chincheta"><path d="M0 0c-6-8-11-13-11-20a11 11 0 0 1 22 0c0 7-5 12-11 20z" fill="{CORAL_A}" stroke="{NAVY}" stroke-width="1.8" stroke-linejoin="round"/>'
            f'<circle cy="-20" r="4.2" fill="{BLANCO}"/></g></g>'
            f'<text x="{num(vx + 16)}" y="{num(vy + 20)}" fill="{NAVY}" stroke="#F7F4EE" stroke-width="3" paint-order="stroke" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="12" font-weight="500" letter-spacing=".6">Vitoria-Gasteiz</text></g>'
            '</svg>\n')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--recortar']:
        recortar(args[1])
    elif args == ['--stdout']:
        sys.stdout.write(generar())
    else:
        DESTINO.parent.mkdir(parents=True, exist_ok=True)
        DESTINO.write_text(generar(), encoding='utf-8')
        print(f'{DESTINO.relative_to(ROOT)} escrito')
