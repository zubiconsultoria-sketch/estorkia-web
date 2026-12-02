#!/usr/bin/env python3
"""Ilustraciones de marca (tarea 04): XML válido, peso máximo de la tabla de activos, solo colores de la paleta,
trazo de 1,8 en los iconos (los papeles) y la estructura que animarán las escenas (clases, data-* e ids).
Uso: python3 src/test-ilustraciones.py"""
import gzip, pathlib, re, subprocess, sys
from xml.dom import minidom

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
sys.path.insert(0, str(SRC))
import ilustraciones as il  # noqa: E402

PALETA = {'#1D3557', '#E76F51', '#B4462A', '#F7F4EE', '#FFFFFF', '#A8C5DA', '#55657A', 'CURRENTCOLOR', 'NONE'}
KB = 1024
fallos = []


def ok(cond, msg):
    print(('ok    ' if cond else 'FALLO ') + msg)
    if not cond:
        fallos.append(msg)


def dom(svg):
    """Parsea `svg` (un <svg> completo o piezas sueltas dentro de un <svg>)."""
    texto = svg if svg.lstrip().startswith('<svg') else f'<svg>{svg}</svg>'
    texto = texto.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"', 1) if 'xlink:' in texto and 'xmlns:xlink' not in texto else texto
    return minidom.parseString(texto.encode('utf-8'))


def elementos(d):
    return [e for e in d.getElementsByTagName('*')]


def clases(e):
    return e.getAttribute('class').split()


def con_clase(d, c):
    return [e for e in elementos(d) if c in clases(e)]


def colores_fuera(d):
    malos = set()
    for e in elementos(d):
        valores = [e.getAttribute(a) for a in ('fill', 'stroke', 'stop-color', 'color') if e.hasAttribute(a)]
        valores += re.findall(r'(?:fill|stroke|stop-color)\s*:\s*([^;]+)', e.getAttribute('style'))
        for v in valores:
            v = v.strip()
            if v.upper() in PALETA or re.fullmatch(r'var\(--[a-z0-9-]+\)', v) or re.fullmatch(r'url\(#[^)]+\)', v):
                continue
            malos.add(v)
    return malos


def peso(svg):
    return len(gzip.compress(svg.encode('utf-8'), 9))


# ── cada pieza: XML válido, peso y paleta ──
PIEZAS = [
    ('stork_fly(sobre)', il.escena('t', il.stork_fly('sobre'), viewbox='-56 -62 132 84'), 3 * KB),
    ('stork_fly(moneda)', il.escena('t', il.stork_fly('moneda'), viewbox='-56 -62 132 84'), 3 * KB),
    ('stork_fly(None)', il.escena('t', il.stork_fly(None), viewbox='-56 -62 132 84'), 3 * KB),
    ('stork_fly(ala abajo)', il.escena('t', il.stork_fly('sobre', ala='abajo'), viewbox='-56 -62 132 84'), 3 * KB),
    ('stork_stand(sobre)', il.escena('t', il.stork_stand('sobre'), viewbox='0 0 60 80'), 2 * KB),
    ('stork_stand(moneda)', il.escena('t', il.stork_stand('moneda'), viewbox='0 0 60 80'), 2 * KB),
    ('orillas (las dos)', il.escena('t', il.orilla('empresa'), il.orilla('dinero')), 6 * KB),
    ('puente_tramos', il.escena('t', il.puente_tramos()), 4 * KB),
    ('rio', il.escena('t', il.rio()), 2 * KB),
    ('papeles(10)', il.escena('t', il.papeles(10)), 3 * KB),
    ('puente_mini', il.puente_mini(), int(1.5 * KB)),
]
for nombre, svg, maximo in PIEZAS:
    try:
        d = dom(svg)
    except Exception as e:  # noqa: BLE001
        ok(False, f'{nombre}: XML válido ({e})')
        continue
    ok(True, f'{nombre}: XML válido')
    ok(peso(svg) <= maximo, f'{nombre}: {peso(svg)} B gzip ≤ {maximo} B')
    fuera = colores_fuera(d)
    ok(not fuera, f'{nombre}: colores de la paleta' + (f' (fuera: {sorted(fuera)})' if fuera else ''))

# ── escena(): envoltorio decorativo ──
d = dom(il.escena('hero-orilla', il.rio()))
s = d.documentElement
ok(s.tagName == 'svg' and s.getAttribute('id') == 'hero-orilla', 'escena: <svg> con su id')
ok(s.getAttribute('aria-hidden') == 'true' and s.getAttribute('focusable') == 'false', 'escena: aria-hidden y focusable="false"')
ok(s.getAttribute('preserveAspectRatio') == 'xMidYMid slice', 'escena: preserveAspectRatio="xMidYMid slice"')
ok(s.getAttribute('viewBox') == '0 0 1440 720', 'escena: viewBox por defecto 0 0 1440 720')
ok(dom(il.escena('x', viewbox='0 0 10 10')).documentElement.getAttribute('viewBox') == '0 0 10 10', 'escena: viewBox a medida')
ok(dom(il.escena('x', par='xMinYMid slice')).documentElement.getAttribute('preserveAspectRatio') == 'xMinYMid slice', 'escena: par= a medida (xMinYMid slice)')

# ── lo que animan las escenas no lleva transform propio (GSAP lo sustituiría y la pieza saltaría) ──
TODO = il.escena('t', il.rio(), il.orilla('empresa'), il.orilla('dinero'), il.puente_tramos(), il.papeles(10),
                 il.stork_fly('sobre'), il.stork_stand('moneda'))
mapa_txt = (ROOT / 'static/assets/img/ilustraciones/euskadi.svg').read_text(encoding='utf-8') if (ROOT / 'static/assets/img/ilustraciones/euskadi.svg').is_file() else '<svg/>'
for nombre, svg in (('escenas', TODO), ('puente_mini', il.puente_mini()), ('mapa', mapa_txt)):
    animados = [e for e in elementos(dom(svg)) if e.hasAttribute('data-depth') or e.hasAttribute('data-tramo')
                or {'papel', 'w', 'wf', 'carga', 'head', 'stork-fly', 'stork-stand', 'nube', 'moneda'} & set(clases(e))
                or e.getAttribute('id') in ('chincheta', 'vitoria', 'alava', 'bizkaia', 'gipuzkoa')]
    con_t = sorted({(e.tagName, e.getAttribute('class') or e.getAttribute('id')) for e in animados if e.hasAttribute('transform')})
    ok(animados and not con_t, f'{nombre}: ningún nodo animable (data-depth, data-tramo, .papel, .nube, .w, .carga, #chincheta…) con transform=' + (f' (con: {con_t})' if con_t else ''))

# ── cigüeñas ──
for carry in ('sobre', 'moneda', None):
    d = dom(il.stork_fly(carry))
    g = d.documentElement.firstChild
    ok(g.tagName == 'g' and 'stork-fly' in clases(g), f'stork_fly({carry!r}): <g class="stork-fly">')
    ok(len(con_clase(d, 'w')) == 1 and len(con_clase(d, 'wf')) == 1, f'stork_fly({carry!r}): alas .w y .wf')
    cargas = con_clase(d, 'carga')
    ok(len(cargas) == (0 if carry is None else 1) and all(c.getAttribute('data-carga') == carry for c in cargas),
       f'stork_fly({carry!r}): carga {carry!r}')
    d = dom(il.stork_stand(carry))
    g = d.documentElement.firstChild
    ok(g.tagName == 'g' and 'stork-stand' in clases(g), f'stork_stand({carry!r}): <g class="stork-stand">')
    ok(len(con_clase(d, 'head')) == 1, f'stork_stand({carry!r}): cabeza .head (gira en la 404)')
    cargas = con_clase(d, 'carga')
    ok(len(cargas) == (0 if carry is None else 1) and all(c.getAttribute('data-carga') == carry for c in cargas),
       f'stork_stand({carry!r}): carga {carry!r}')
d = dom(il.stork_fly('sobre'))
ok(bool(con_clase(d, 'solapa')), 'sobre: solapa (coral)')
ok(any(e.getAttribute('fill').upper() == '#E76F51' for e in con_clase(d, 'solapa')), 'sobre: la solapa es coral #E76F51')
ok(any(e.getAttribute('fill').upper() == '#F7F4EE' for e in con_clase(d, 'sobre-cuerpo')), 'sobre: el cuerpo es crema #F7F4EE')
d = dom(il.stork_fly('moneda'))
m = con_clase(d, 'moneda-canto')
ok(bool(m) and m[0].getAttribute('fill').upper() == '#E76F51' and m[0].getAttribute('stroke').upper() == '#1D3557',
   'moneda: círculo coral con borde marino')
ok(il.stork_fly('sobre', ala='abajo') != il.stork_fly('sobre'), 'stork_fly: pose de ala abajo distinta')

# ── orillas ──
for lado in ('empresa', 'dinero'):
    d = dom(il.orilla(lado))
    raiz = d.documentElement.firstChild
    ok(raiz.tagName == 'g' and 'orilla' in clases(raiz) and raiz.getAttribute('data-lado') == lado, f'orilla({lado}): <g class="orilla" data-lado>')
    capas = [e for e in raiz.childNodes if e.nodeType == e.ELEMENT_NODE]
    ok([c.getAttribute('data-depth') for c in capas] == ['0.2', '0.5', '1'], f'orilla({lado}): capas data-depth 0.2, 0.5 y 1 (de lejos a cerca)')
d = dom(il.orilla('empresa'))
ok(all(con_clase(d, k) for k in ('nave', 'arbol', 'muelle')), 'orilla empresa: nave, árbol y muelle')
d = dom(il.orilla('dinero'))
ok(all(con_clase(d, k) for k in ('casa', 'alcancia', 'moneda')), 'orilla dinero: casa, alcancía y moneda')
try:
    il.orilla('otra')
    ok(False, 'orilla: rechaza un lado desconocido')
except ValueError:
    ok(True, 'orilla: rechaza un lado desconocido')

# ── puente por tramos ──
d = dom(il.puente_tramos())
tramos = [e for e in elementos(d) if e.hasAttribute('data-tramo')]
ok([t.getAttribute('data-tramo') for t in tramos] == ['0', '1', '2', '3'], 'puente_tramos: 4 <g data-tramo> 0-3')
for t in tramos:
    hay = {k: bool([e for e in t.getElementsByTagName('*') if k in clases(e)]) for k in ('deck', 'arch', 'hanger', 'pier')}
    ok(all(hay.values()), f'puente_tramos: tramo {t.getAttribute("data-tramo")} con .deck, .arch, .hanger y .pier')
ruta = [e for e in elementos(d) if e.getAttribute('id') == 'ruta-cigüeña']
ok(len(ruta) == 1 and ruta[0].tagName == 'path' and ruta[0].getAttribute('fill') == 'none', 'puente_tramos: <path id="ruta-cigüeña"> sin relleno')
ok(all(e.getAttribute('pathLength') == '1' for e in elementos(d) if {'deck', 'arch'} & set(clases(e))), 'puente_tramos: tablero y arco con pathLength="1" (DrawSVG)')

# ── río y cielo ──
d = dom(il.rio())
ok(bool(con_clase(d, 'cielo')) and bool(con_clase(d, 'sol')) and len(con_clase(d, 'nube')) == 2, 'rio: cielo con sol y 2 nubes')
olas = con_clase(d, 'olas')
ok(len(olas) == 3 and sorted(o.getAttribute('data-depth') for o in olas) == ['0.2', '0.5', '1'], 'rio: 3 franjas de olas con data-depth')

# ── papeles ──
d = dom(il.papeles(10))
simbolos = d.getElementsByTagName('symbol')
ok(len(simbolos) == 10 and all(s.getAttribute('viewBox') == '0 0 64 80' for s in simbolos), 'papeles: 10 <symbol> (5 modelos × 2) de 64 × 80')
modelos = {s.getAttribute('id').rsplit('-', 1)[0] for s in simbolos}
ok(modelos == {f'papel-{m}' for m in ('impreso', 'calendario', 'sello', 'factura', 'carpeta')}, 'papeles: impreso, calendario, sello, factura y carpeta')
usos = con_clase(d, 'papel')
ok(len(usos) == 10 and all(u.tagName == 'g' and u.getAttribute('data-depth') in ('0.2', '0.5', '1') and len(u.getElementsByTagName('use')) == 1 for u in usos),
   'papeles(10): 10 <g class="papel" data-depth> con su <use>')
ok(len(con_clase(dom(il.papeles(6)), 'papel')) == 6, 'papeles(6): 6 papeles')
sin = dom(il.papeles(4, defs=False))
ok(not sin.getElementsByTagName('symbol') and len(con_clase(sin, 'papel')) == 4, 'papeles(defs=False): sin <symbol> (van una vez con papeles_defs())')
ok(len(dom(il.papeles_defs()).getElementsByTagName('symbol')) == 10 and il.papeles(10) == il.papeles_defs() + il.papeles(10, defs=False),
   'papeles_defs(): los 10 <symbol>; papeles() = papeles_defs() + papeles(defs=False)')
ok({u.getAttribute('data-depth') for u in usos} == {'0.2', '0.5', '1'}, 'papeles: las 3 profundidades')
ok(il.papeles(10) == il.papeles(10) and il.papeles(10, seed=3) != il.papeles(10), 'papeles: posiciones deterministas por semilla')
anchos = {e.getAttribute('stroke-width') for e in elementos(d) if e.hasAttribute('stroke-width')}
ok(anchos == {'1.8'}, f'papeles (iconos): stroke-width = 1.8 ({sorted(anchos)})')

# ── puente mini ──
d = dom(il.puente_mini())
s = d.documentElement
ok(s.getAttribute('viewBox') == '0 0 480 240' and s.getAttribute('aria-hidden') == 'true', 'puente_mini: <svg viewBox="0 0 480 240" aria-hidden>')
ok(bool(con_clase(d, 'arch')) and bool(con_clase(d, 'deck')) and bool(con_clase(d, 'stork-stand')), 'puente_mini: arco, tablero y cigüeña posada')

# ── compatibilidad: las piezas actuales siguen saliendo de ilustraciones ──
import layout  # noqa: E402
ok(layout.STAND is il.STAND and layout.FLY is il.FLY and layout.hero_art is il.hero_art, 'layout reexporta STAND, FLY y hero_art de ilustraciones')

# ── mapa de Euskadi ──
MAPA = ROOT / 'static/assets/img/ilustraciones/euskadi.svg'
ok(MAPA.is_file(), 'mapa: existe static/assets/img/ilustraciones/euskadi.svg')
if MAPA.is_file():
    texto = MAPA.read_text(encoding='utf-8')
    d = dom(texto)
    s = d.documentElement
    ok(s.getAttribute('role') == 'img' and s.getAttribute('viewBox') == '0 0 600 420', 'mapa: role="img" y viewBox 600 × 420')
    t = s.getElementsByTagName('title')
    titulo = t[0].firstChild.data if t and t[0].firstChild else ''
    ok(all(n in titulo for n in ('Álava', 'Bizkaia', 'Gipuzkoa')), f'mapa: <title> nombra Álava, Bizkaia y Gipuzkoa ({titulo!r})')
    ids = {e.getAttribute('id'): e.tagName for e in elementos(d) if e.hasAttribute('id')}
    ok(all(ids.get(k) == 'path' for k in ('alava', 'bizkaia', 'gipuzkoa')), 'mapa: <path id="alava|bizkaia|gipuzkoa">')
    ok(ids.get('vitoria') == 'circle', 'mapa: <circle id="vitoria">')
    ok(peso(texto) <= 12 * KB, f'mapa: {peso(texto)} B gzip ≤ {12 * KB} B')
    fuera = colores_fuera(d)
    ok(not fuera, 'mapa: colores de la paleta' + (f' (fuera: {sorted(fuera)})' if fuera else ''))
    r = subprocess.run([sys.executable, str(ROOT / 'design/scripts/mapa.py'), '--stdout'], capture_output=True, text=True)
    ok(r.returncode == 0 and r.stdout == texto, 'mapa: el archivo es el que genera design/scripts/mapa.py (sin editar a mano)')

print(f'\n{len(fallos)} fallos' if fallos else '\ntodo ok')
sys.exit(1 if fallos else 0)
