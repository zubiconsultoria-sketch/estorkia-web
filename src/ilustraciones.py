"""Estorkia · ilustraciones de marca en SVG: cigüeñas (con sobre o moneda), las dos orillas, el puente por tramos,
el río con el cielo, los papeles que derivan y el puente mini de las páginas interiores.

Todas las funciones devuelven `str` con marcado SVG. Las piezas de escena (orillas, puente, río y papeles) comparten
el mismo lienzo de 1440 × 720, así que se pueden superponer en un solo `escena()` sin recolocarlas:
  · agua desde y = 548 hasta abajo; las orillas tienen el suelo en y = 452 (empresa a la izquierda, dinero a la derecha)
  · el puente va de orilla a orilla con el tablero a la altura del suelo y el arco por encima.
Los colores van como atributos (solo la paleta de marca), para que cada pieza se vea igual en cualquier página y en
design/svg/. Lo que las escenas animan lleva clase, data-* o id fijos; ver la cabecera de cada función.

`python3 src/ilustraciones.py` escribe design/svg/*.svg (archivos de trabajo, no se publican)."""
import pathlib, random
from typing import Literal

Carga = Literal['sobre', 'moneda', None]

NAVY, CORAL, CORAL_A, CREMA, BLANCO, CIELO, GRIS = '#1D3557', '#E76F51', '#B4462A', '#F7F4EE', '#FFFFFF', '#A8C5DA', '#55657A'


def _f(x):
    """Número compacto: 1 decimal como mucho y sin ceros de sobra."""
    s = f'{x:.1f}'.rstrip('0').rstrip('.')
    return '0' if s == '-0' else s


# ── cigüeñas de la web actual (las usan hero_art, bridge_rule y la página de cómo funciona; se pintan con CSS) ──
STAND = '''<line class="stork-leg" x1="25" y1="46" x2="23" y2="79"/><line class="stork-leg" x1="31" y1="46" x2="33" y2="79"/>
  <path class="stork-leg" d="M17 79 H29 M27 79 H39"/>
  <path class="stork-neck-o" d="M37 36 C 42 28, 42 20, 45 13"/>
  <path class="stork-body" d="M8 46 C 10 34, 24 28, 40 33 C 44 36, 42 44, 34 46 C 26 48, 16 48, 8 46 Z"/>
  <path class="stork-black" d="M8 46 C 14 41, 22 40, 30 42 C 24 46, 16 47.5, 8 46 Z"/>
  <path class="stork-neck-i" d="M37 36 C 42 28, 42 20, 45 13"/>
  <g class="head"><circle class="stork-body" cx="45.5" cy="12" r="4.6"/><circle cx="47" cy="11" r="1" class="stork-eye"/><path class="stork-beak" d="M49 10.2 L63 16.5 L49.3 13.6 Z"/></g>'''

FLY = '''<path class="stork-black wf" d="M-4 -4 C 2 -22, 14 -34, 30 -40 L 22 -30 L 30 -31 L 20 -22 L 26 -22 L 12 -10 Z"/>
  <line class="stork-leg thin" x1="-14" y1="3" x2="-50" y2="6"/><line class="stork-leg thin" x1="-14" y1="5" x2="-50" y2="9"/>
  <path class="stork-body" d="M-20 -2 L-34 -5 L-34 3 L-20 3 Z"/>
  <path class="stork-neck-o fly" d="M14 -2 C 26 -6, 34 -8, 42 -8"/>
  <ellipse class="stork-body" cx="-1" cy="0" rx="22" ry="8.5"/>
  <path class="stork-neck-i fly" d="M14 -2 C 26 -6, 34 -8, 42 -8"/>
  <circle class="stork-body" cx="44" cy="-8" r="5"/><circle cx="45.5" cy="-9" r="1.2" class="stork-eye"/>
  <path class="stork-beak" d="M48 -9.5 L72 -6 L48 -5.5 Z"/>
  <g class="w"><path class="stork-body" d="M-8 -3 C -2 -24, 10 -38, 22 -46 L 30 -44 C 20 -30, 12 -16, 10 -2 Z"/><path class="stork-black" d="M22 -46 L 40 -58 L 34 -50 L 44 -55 L 36 -46 L 45 -47 L 34 -40 L 30 -44 Z M -8 -3 L 10 -2 L 4 2 L -6 1 Z"/></g>'''


def hero_art():
    """Puente coral con tirantes y una cigüeña que llega y se posa en lo alto."""
    ay = lambda x: 400 - 180 * (1 - ((x - 280) / 210) ** 2)
    hangers = ''.join(f'<line class="art-hanger" style="--i:{i}" x1="{x}" x2="{x}" y1="400" y2="{ay(x)+4:.1f}"/>' for i, x in enumerate(range(110, 460, 30)))
    water = ''.join(f'<path d="M{20+o} {450+i*16} ' + ' '.join(['q 18 -6 36 0'] * 14) + '"/>' for i, o in enumerate([0, 18, 0]))
    return f'''<svg viewBox="0 0 560 520" width="560" height="520" role="img" aria-label="Una cigüeña llega y se posa en lo alto de un puente coral">
  <circle class="art-sun" cx="420" cy="150" r="96"/>
  <g class="art-water">{water}</g>
  {hangers}
  <path class="art-deck" pathLength="1" d="M20 400 H540"/>
  <path class="art-arch" pathLength="1" d="M70 400 C 150 160, 410 160, 490 400"/>
  <g transform="translate(150 70) scale(2.3)"><g class="art-fly">{FLY}</g></g>
  <g transform="translate(212 34) scale(2.4)"><g class="art-stand">{STAND}</g></g>
</svg>'''


# ── la carga: sobre (crema con solapa coral) o moneda (coral con canto marino) ──
def _sobre(x, y, giro, w=17, h=11.5):
    """Sobre colgado del pico por su borde de arriba; (x, y) es el punto de agarre."""
    m = w / 2
    return (f'<g transform="translate({_f(x)} {_f(y)}) rotate({_f(giro)})"><g class="carga" data-carga="sobre">'
            f'<rect class="sobre-cuerpo" x="{_f(-m)}" y="0" width="{_f(w)}" height="{_f(h)}" rx="1.4" fill="{CREMA}" stroke="{NAVY}" stroke-width="1.1"/>'
            f'<path d="M{_f(-m + .8)} {_f(h - .8)} L-1.5 {_f(h * .5)} M{_f(m - .8)} {_f(h - .8)} L1.5 {_f(h * .5)}" fill="none" stroke="{NAVY}" stroke-width=".7" stroke-linecap="round" stroke-opacity=".45"/>'
            f'<path class="solapa" d="M{_f(-m)} .4 L0 {_f(h * .58)} L{_f(m)} .4 Z" fill="{CORAL}" stroke="{NAVY}" stroke-width="1.1" stroke-linejoin="round"/></g></g>')


def _moneda(x, y, r=6.4):
    """Moneda colgada del pico por el canto; (x, y) es el punto de agarre (arriba del todo)."""
    return (f'<g transform="translate({_f(x)} {_f(y + r)})"><g class="carga" data-carga="moneda">'
            f'<circle class="moneda-canto" r="{_f(r)}" fill="{CORAL}" stroke="{NAVY}" stroke-width="1.2"/>'
            f'<circle r="{_f(r * .62)}" fill="none" stroke="{CREMA}" stroke-width=".9" stroke-opacity=".9"/>'
            f'<path d="M{_f(-r * .62)} {_f(-r * .1)}a{_f(r * .62)} {_f(r * .62)} 0 0 1 {_f(r * .5)} {_f(-r * .52)}" fill="none" stroke="{BLANCO}" stroke-width="1.1" stroke-linecap="round"/></g></g>')


def _carga(carry, sobre, moneda):
    if carry is None:
        return ''
    if carry == 'sobre':
        return _sobre(*sobre)
    if carry == 'moneda':
        return _moneda(*moneda)
    raise ValueError(f'carga desconocida: {carry!r} (sobre, moneda o None)')


def stork_stand(carry: Carga = 'sobre') -> str:
    """Cigüeña posada (lienzo 60 × 80, las patas tocan y = 79). <g class="stork-stand"> con .head (cabeza, gira
    sobre el cuello) y, si lleva algo, <g class="carga" data-carga="sobre|moneda"> colgado del pico."""
    s, b = f'stroke="{NAVY}"', f'fill="{BLANCO}"'
    carga = _carga(carry, (57.4, 15.2, 12), (57.8, 14.4))
    return (f'<g class="stork-stand">'
            f'<path class="pata" d="M25 46 L23 79 M31 46 L33 79 M17.5 79 H28.5 M27.5 79 H38.5" fill="none" stroke="{CORAL_A}" stroke-width="2.2" stroke-linecap="round"/>'
            f'<path d="M37 36 C42 28 42 20 45 13" fill="none" {s} stroke-width="6.6" stroke-linecap="round"/>'
            f'<path class="cuerpo" d="M8 46 C10 34 24 28 40 33 C44 36 42 44 34 46 C26 48 16 48 8 46 Z" {b} {s} stroke-width="1.3" stroke-linejoin="round"/>'
            f'<path class="ala" d="M8 46 C14 41 22 40 30 42 C24 46 16 47.5 8 46 Z" fill="{NAVY}"/>'
            f'<path d="M14 39.6 C20 37 26 36.4 32 37.4" fill="none" stroke="{CIELO}" stroke-width="1" stroke-linecap="round"/>'
            f'<path d="M37 36 C42 28 42 20 45 13" fill="none" stroke="{BLANCO}" stroke-width="4" stroke-linecap="round"/>'
            f'<g class="head">{carga}<circle cx="45.5" cy="12" r="4.6" {b} {s} stroke-width="1.3"/><circle cx="47" cy="11" r="1" fill="{NAVY}"/>'
            f'<path class="pico" d="M49 10.2 L63 16.5 L49.3 13.6 Z" fill="{CORAL_A}" {s} stroke-width=".6" stroke-linejoin="round"/></g></g>')


_ALA = (f'<path d="M-8 -3 C-2 -24 10 -38 22 -46 L30 -44 C20 -30 12 -16 10 -2 Z" fill="{BLANCO}" stroke="{NAVY}" stroke-width="1.2" stroke-linejoin="round"/>'
        f'<path d="M-2 -8 C4 -22 12 -32 20 -38" fill="none" stroke="{CIELO}" stroke-width="1" stroke-linecap="round"/>'
        f'<path d="M22 -46 L40 -58 L34 -50 L44 -55 L36 -46 L45 -47 L34 -40 L30 -44 Z M-8 -3 L10 -2 L4 2 L-6 1 Z" fill="{NAVY}"/>')
_ALA_LEJOS = f'<path d="M-4 -4 C2 -22 14 -34 30 -40 L22 -30 L30 -31 L20 -22 L26 -22 L12 -10 Z" fill="{NAVY}" fill-opacity=".82"/>'
# Ala abajo: la misma ala reflejada bajo el hombro y acortada (el ala baja se ve en escorzo).
_ABAJO = 'matrix(1 0 0 -.72 0 -4.3)'


def stork_fly(carry: Carga = 'sobre', ala: Literal['arriba', 'abajo'] = 'arriba') -> str:
    """Cigüeña en vuelo hacia la derecha (lienzo -56 -62 132 84, el cuerpo centrado en 0 0). <g class="stork-fly">
    con el ala de delante .w y la del fondo .wf (para el aleteo: transform-origin en el hombro, 0 % 100 % del ala
    arriba) y la carga <g class="carga" data-carga> colgada del pico. `ala='abajo'` es la otra pose del aleteo, para dibujos quietos (p. ej. un fotograma o una
    composición fija): el aleteo animado se hace solo sobre la pose 'arriba' (girando .w y .wf desde el hombro),
    porque la pose 'abajo' ya lleva un transform interno de reflejo y girarla de nuevo deforma el ala."""
    if ala not in ('arriba', 'abajo'):
        raise ValueError(f'ala desconocida: {ala!r}')
    pose = f' transform="{_ABAJO}"' if ala == 'abajo' else ''
    s, b = f'stroke="{NAVY}"', f'fill="{BLANCO}"'
    carga = _carga(carry, (63.5, -7.4, 6), (64.5, -7.6))
    return (f'<g class="stork-fly"><g class="wf"><g{pose}>{_ALA_LEJOS}</g></g>'
            f'<path class="pata" d="M-14 3 L-50 6 M-14 5 L-50 9" fill="none" stroke="{CORAL_A}" stroke-width="2" stroke-linecap="round"/>'
            f'<path d="M-20 -2 L-34 -5 L-34 3 L-20 3 Z" {b} {s} stroke-width="1.2" stroke-linejoin="round"/>'
            f'<path d="M14 -2 C26 -6 34 -8 42 -8" fill="none" {s} stroke-width="7.5" stroke-linecap="round"/>'
            f'<ellipse class="cuerpo" cx="-1" cy="0" rx="22" ry="8.5" {b} {s} stroke-width="1.2"/>'
            f'<path d="M14 -2 C26 -6 34 -8 42 -8" fill="none" stroke="{BLANCO}" stroke-width="5" stroke-linecap="round"/>'
            f'{carga}<circle cx="44" cy="-8" r="5" {b} {s} stroke-width="1.2"/><circle cx="45.5" cy="-9" r="1.2" fill="{NAVY}"/>'
            f'<path class="pico" d="M48 -9.5 L72 -6 L48 -5.5 Z" fill="{CORAL_A}" {s} stroke-width=".6" stroke-linejoin="round"/>'
            f'<g class="w"><g{pose}>{_ALA}</g></g></g>')


# ── las dos orillas ──
SUELO, AGUA = 452, 548


def _arbol(x, y, r, cls='arbol'):
    """Árbol redondo de copa gris azulada con brillo cielo; (x, y) es el pie del tronco."""
    return (f'<g class="{cls}"><path d="M{_f(x)} {_f(y + 14)} V{_f(y - r)}" stroke="{NAVY}" stroke-width="{_f(r * .22)}" stroke-linecap="round"/>'
            f'<circle cx="{_f(x)}" cy="{_f(y - r * 1.55)}" r="{_f(r)}" fill="{GRIS}"/>'
            f'<circle cx="{_f(x - r * .62)}" cy="{_f(y - r * 1.05)}" r="{_f(r * .66)}" fill="{GRIS}"/>'
            f'<circle cx="{_f(x + r * .7)}" cy="{_f(y - r * 1.12)}" r="{_f(r * .6)}" fill="{GRIS}"/>'
            f'<path d="M{_f(x - r * .55)} {_f(y - r * 2.05)} a{_f(r * .62)} {_f(r * .62)} 0 0 1 {_f(r * .78)} {_f(-r * .3)}" fill="none" stroke="{CIELO}" stroke-width="{_f(r * .16)}" stroke-linecap="round"/>'
            f'<path d="M{_f(x)} {_f(y - r * .55)} l{_f(r * .32)} {_f(-r * .4)}" stroke="{NAVY}" stroke-width="{_f(r * .12)}" stroke-linecap="round"/></g>')


def _muro(x0, x1, cara):
    """Orilla de piedra: el suelo marino de x0 a x1 con el muro del cauce en x = cara (inclinado hacia el agua)."""
    hacia = 1 if cara > x0 else -1          # hacia dónde mira el muro (+1: el agua está a la derecha)
    fuera = x0 if hacia > 0 else x1         # borde exterior del lienzo
    cara_en = lambda y: cara + hacia * (y - SUELO) * 20 / (720 - SUELO)
    hiladas = ''.join(f'M{_f(fuera)} {y}H{_f(cara_en(y))}' for y in range(486, 720, 34))
    juntas = ''.join(f'M{_f(cara_en(y) - hacia * d)} {y}v34' for i, y in enumerate(range(486, 686, 34)) for d in ((22, 70, 150) if i % 2 else (46, 110)))
    return (f'<path class="suelo" d="M{_f(fuera)} {SUELO}H{_f(cara - hacia * 4)}Q{_f(cara)} {SUELO} {_f(cara + hacia * 1.2)} {SUELO + 5}L{_f(cara_en(720))} 720H{_f(fuera)}Z" fill="{NAVY}"/>'
            f'<path d="{hiladas}{juntas}" fill="none" stroke="{GRIS}" stroke-width="2" stroke-linecap="round" stroke-opacity=".7"/>'
            f'<path d="M{_f(fuera)} {SUELO + 1.5}H{_f(cara - hacia * 4)}" stroke="{CORAL}" stroke-width="3"/>')


def _empresa():
    lejos = (f'<path d="M0 404 C70 372 140 352 214 366 C276 378 318 344 392 340 C452 337 500 368 540 410 Q562 432 582 452 H0 Z" fill="{CIELO}" fill-opacity=".45"/>'
             f'<path d="M150 470 V416 h26 v-22 h10 v22 h30 v-14 l20 -10 v24 h34 V470 Z" fill="{CIELO}" fill-opacity=".8"/>'
             f'<path d="M188 394 v-30" stroke="{CIELO}" stroke-width="6" stroke-linecap="round"/>')
    # Nave industrial con cubierta en diente de sierra: 4 dientes con su lucernario
    dientes = ''.join(f'L{70 + 52 * i} 346 L{70 + 52 * i + 52} 328 V346 ' for i in range(4))
    luces = ''.join(f'M{70 + 52 * i + 52} 330 V344' for i in range(4))
    puerta = ''.join(f'M{196} {y}H{246}' for y in range(408, 466, 9))
    medio = (f'<g class="nave"><path d="M60 470 V346 H70 {dientes}H288 V470 Z" fill="{BLANCO}" stroke="{NAVY}" stroke-width="2.4" stroke-linejoin="round"/>'
             f'<path d="{luces}" stroke="{CIELO}" stroke-width="5"/>'
             f'<path d="M60 372 H288" stroke="{NAVY}" stroke-width="2.4"/>'
             f'<rect x="88" y="388" width="74" height="28" rx="3" fill="{CIELO}" stroke="{NAVY}" stroke-width="2"/><path d="M112.7 388 V416 M137.3 388 V416" stroke="{NAVY}" stroke-width="2"/>'
             f'<rect x="192" y="398" width="58" height="72" fill="{NAVY}"/><path d="{puerta}" stroke="{GRIS}" stroke-width="2"/>'
             f'<rect x="192" y="390" width="58" height="8" fill="{CORAL}"/>'
             f'<path d="M262 346 V300 h14 v46" fill="{BLANCO}" stroke="{NAVY}" stroke-width="2.4" stroke-linejoin="round"/><path d="M262 310 h14" stroke="{CORAL}" stroke-width="5"/></g>'
             + _arbol(336, 452, 26))
    # Muelle: tablero de madera a ras de agua, pilotes y un noray coral. La cigüeña del hero espera al final.
    tablas = ''.join(f'M{x} 536 V546' for x in range(402, 520, 13))
    cerca = (_muro(0, 382, 382)
             + f'<g class="muelle"><path d="M408 546 V612 M462 546 V612 M512 546 V606" stroke="{NAVY}" stroke-width="7" stroke-linecap="round"/>'
             f'<rect x="388" y="534" width="136" height="13" rx="2.5" fill="{CREMA}" stroke="{NAVY}" stroke-width="2.4"/>'
             f'<path d="{tablas}" stroke="{NAVY}" stroke-width="1.4" stroke-opacity=".5"/>'
             f'<path d="M436 534 v-9 h10 v9 Z" fill="{CORAL}" stroke="{NAVY}" stroke-width="2" stroke-linejoin="round"/>'
             '</g>')
    return lejos, medio, cerca


def _dinero():
    lejos = (f'<path d="M866 452 Q882 432 900 412 C950 376 1012 350 1088 360 C1150 368 1192 336 1262 334 C1336 332 1392 356 1440 384 V452 Z" fill="{CIELO}" fill-opacity=".45"/>'
             f'<path d="M1270 470 V402 l22 -18 l22 18 V470 Z M1330 470 V414 h40 V470 Z" fill="{CIELO}" fill-opacity=".8"/>')
    casa = (f'<g transform="translate(44 0)"><g class="casa"><path d="M1180 470 V376 H1352 V470 Z" fill="{BLANCO}" stroke="{NAVY}" stroke-width="2.4" stroke-linejoin="round"/>'
            f'<path d="M1308 352 V316 h18 v52" fill="{BLANCO}" stroke="{NAVY}" stroke-width="2.4" stroke-linejoin="round"/>'
            f'<path d="M1166 382 L1266 306 L1366 382 Z" fill="{CORAL}" stroke="{NAVY}" stroke-width="2.4" stroke-linejoin="round"/>'
            f'<path d="M1196 370 L1266 317 L1336 370" fill="none" stroke="{CREMA}" stroke-width="2" stroke-linecap="round" stroke-opacity=".7"/>'
            f'<circle cx="1266" cy="348" r="11" fill="{CIELO}" stroke="{NAVY}" stroke-width="2"/>'
            f'<path d="M1244 470 V420 a22 22 0 0 1 44 0 V470 Z" fill="{NAVY}"/><circle cx="1278" cy="446" r="2.4" fill="{CORAL}"/>'
            f'<g fill="{CIELO}" stroke="{NAVY}" stroke-width="2"><rect x="1196" y="402" width="32" height="34" rx="2"/><rect x="1304" y="402" width="32" height="34" rx="2"/></g>'
            f'<path d="M1212 402 V436 M1196 419 H1228 M1320 402 V436 M1304 419 H1336" stroke="{NAVY}" stroke-width="2"/></g></g>')
    # Alcancía (cerdito) de pie en la orilla, con la moneda entrando por la ranura
    alcancia = (f'<g class="alcancia"><path d="M1086 450 v8 M1132 450 v8" stroke="{NAVY}" stroke-width="9" stroke-linecap="round"/>'
                f'<ellipse cx="1108" cy="424" rx="36" ry="29" fill="{BLANCO}" stroke="{NAVY}" stroke-width="2.4"/>'
                f'<path d="M1070 408 l-6 -16 l18 8" fill="{CORAL}" stroke="{NAVY}" stroke-width="2.2" stroke-linejoin="round"/>'
                f'<rect x="1062" y="418" width="14" height="18" rx="6" fill="{CORAL}" stroke="{NAVY}" stroke-width="2.2"/>'
                f'<path d="M1067 425 v4 M1071 425 v4" stroke="{NAVY}" stroke-width="1.8" stroke-linecap="round"/>'
                f'<circle cx="1084" cy="414" r="2.6" fill="{NAVY}"/>'
                f'<path d="M1144 420 c10 -4 10 8 2 6 c-6 -2 0 -10 6 -8" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round"/>'
                f'<path d="M1100 398 h20" stroke="{NAVY}" stroke-width="3.4" stroke-linecap="round"/></g>'
                f'<g class="moneda"><circle cx="1110" cy="380" r="12" fill="{CORAL}" stroke="{NAVY}" stroke-width="2.4"/>'
                f'<circle cx="1110" cy="380" r="7.4" fill="none" stroke="{CREMA}" stroke-width="1.8"/></g>')
    medio = casa + _arbol(1428, 452, 20) + alcancia
    peldanos = ''.join(f'M1096 {y}h18' for y in range(474, 600, 14))
    cerca = (_muro(1058, 1440, 1058)
             + f'<path class="escala" d="M1096 460V610M1114 460V610{peldanos}" stroke="{CREMA}" stroke-width="2.4" stroke-linecap="round"/>')
    return lejos, medio, cerca


def orilla(lado: Literal['empresa', 'dinero']) -> str:
    """Una orilla en el lienzo de 1440 × 720: <g class="orilla" data-lado="empresa|dinero"> con 3 capas
    <g data-depth="0.2|0.5|1"> (de lejos a cerca: montes, edificios y suelo con el muro del cauce).
    Empresa (izquierda): .nave, .arbol y .muelle. Dinero (derecha): .casa, .arbol, .alcancia y .moneda."""
    if lado not in ('empresa', 'dinero'):
        raise ValueError(f'orilla desconocida: {lado!r} (empresa o dinero)')
    capas = _empresa() if lado == 'empresa' else _dinero()
    return (f'<g class="orilla" data-lado="{lado}">'
            + ''.join(f'<g data-depth="{d}">{c}</g>' for d, c in zip(('0.2', '0.5', '1'), capas)) + '</g>')


# ── el puente por tramos ──
P_X0, P_X1, A_X0, A_X1, A_TOP = 382, 1058, 440, 1000, 236
LIMITES = [P_X0, 556, 720, 884, P_X1]
PILARES = [440, 610, 830, 1000]


def _ay(x):
    """Altura del arco (parábola) en x."""
    c, r = (A_X0 + A_X1) / 2, (A_X1 - A_X0) / 2
    return SUELO - (SUELO - A_TOP) * (1 - ((x - c) / r) ** 2)


def _arco(a, b, paso=10):
    a, b = max(a, A_X0), min(b, A_X1)
    xs = list(range(int(a), int(b), paso)) + [b]
    return f'M{_f(a)} {_f(_ay(a))}' + ''.join(f'L{_f(x)} {_f(_ay(x))}' for x in xs[1:])


def puente_tramos() -> str:
    """El puente de la portada en el lienzo de 1440 × 720, de orilla a orilla. 4 <g data-tramo="0..3"> (Estudio,
    Solicitud, Justificación y Cobro), cada uno con su .pier (pilar), .deck y .arch (pathLength="1" para DrawSVG)
    y sus .hanger (tirantes, con --j para escalonarlos). Más <path id="ruta-cigüeña">: la curva que sigue la cigüeña
    con MotionPath, de la orilla de la empresa a la del dinero por encima del arco."""
    tramos = []
    for i, (a, b) in enumerate(zip(LIMITES, LIMITES[1:])):
        x = PILARES[i]
        ancho, alto = (16, 600) if i in (0, 3) else (12, 596)
        pilar = (f'<g class="pier"><rect x="{_f(x - ancho / 2)}" y="{SUELO + 4}" width="{ancho}" height="{alto - SUELO}" rx="3" fill="{NAVY}"/>'
                 f'<path d="M{_f(x - ancho / 2 - 9)} {AGUA + 8}h{ancho + 18}M{_f(x - ancho / 2 - 3)} {AGUA + 18}h{ancho + 6}" stroke="{BLANCO}" stroke-width="2.4" stroke-linecap="round"/></g>')
        tirantes = ''.join(
            f'<line class="hanger" style="--j:{j}" x1="{x}" x2="{x}" y1="{_f(_ay(x) + 3)}" y2="{SUELO}"/>'
            for j, x in enumerate(x for x in range(A_X0 + 40, A_X1, 40) if a <= x < b))
        arco = f'<path class="arch" pathLength="1" d="{_arco(a, b)}" stroke="{CORAL}" stroke-width="9"/>' if b > A_X0 and a < A_X1 else ''
        tramos.append(f'<g data-tramo="{i}">{pilar}<g stroke="{NAVY}" stroke-width="2.2" stroke-linecap="round">{tirantes}</g>'
                      f'<path class="deck" pathLength="1" d="M{a} {SUELO}H{b}" stroke="{NAVY}" stroke-width="9"/>{arco}</g>')
    return (f'<g class="puente" fill="none" stroke-linecap="round">' + ''.join(tramos)
            + f'<path id="ruta-cigüeña" d="M300 404 C410 230 560 150 720 150 C880 150 1030 230 1150 404" fill="none"/></g>')


# ── río y cielo ──
def _olas(y, x0, x1, paso, alto, fase=0):
    k = paso / 2
    return f'M{x0 + fase} {y}' + f'q{_f(k)} {-alto} {paso} 0' * int((x1 - x0) / paso)


def rio() -> str:
    """Cielo y río en el lienzo de 1440 × 720. <g class="cielo"> con .sol y 2 .nube (cada nube con data-depth para
    desplazarlas) y <g class="rio"> con el agua y 3 <g class="olas" data-depth="0.2|0.5|1"> (de lejos a cerca)."""
    nube = lambda x, y, s, d: (f'<g transform="translate({x} {y}) scale({s})"><g class="nube" data-depth="{d}">'
                               f'<path d="M-60 20 a22 22 0 0 1 18 -30 a30 30 0 0 1 54 -8 a20 20 0 0 1 34 14 a18 18 0 0 1 14 24 Z" fill="{BLANCO}"/>'
                               f'<path d="M-50 20 H54" stroke="{CIELO}" stroke-width="3" stroke-linecap="round"/></g></g>')
    cielo = (f'<g class="cielo"><circle class="sol" cx="1032" cy="196" r="118" fill="{CORAL}" fill-opacity=".16"/>'
             f'<circle cx="1032" cy="196" r="84" fill="{CORAL}" fill-opacity=".12"/>'
             + nube(292, 168, 1.2, '0.2') + nube(1236, 108, .9, '0.5') + '</g>')
    olas = [('0.2', 574, 64, 5, 0, BLANCO, '.75'), ('0.5', 620, 84, 7, 30, BLANCO, '.9'), ('1', 680, 110, 9, 10, CREMA, '1')]
    franjas = ''.join(
        f'<g class="olas" data-depth="{d}"><path d="{_olas(y, -120, 1560, p, h, f)}{_olas(y + 16, -80, 1560, p, h * .7, f + p / 2)}" '
        f'fill="none" stroke="{c}" stroke-width="{_f(2 + float(d) * 1.6)}" stroke-linecap="round" stroke-opacity="{o}" stroke-dasharray="{p * 2} {p}"/></g>'
        for d, y, p, h, f, c, o in olas)
    return (cielo + f'<g class="rio"><rect y="{AGUA}" width="1440" height="{720 - AGUA}" fill="{CIELO}"/>'
            f'<path d="M0 {AGUA + 2}H1440" stroke="{BLANCO}" stroke-width="3"/>{franjas}</g>')


# ── papeles: 5 modelos × 2 variantes como <symbol> de 64 × 80 (iconos: trazo de 1,8) ──
def _hoja(fondo, esquina=True):
    if not esquina:
        return f'<rect x="8" y="6" width="48" height="66" rx="3" fill="{fondo}"/>'
    return (f'<path d="M11 6 H44 L56 18 V69 a3 3 0 0 1 -3 3 H11 a3 3 0 0 1 -3 -3 V9 a3 3 0 0 1 3 -3 Z" fill="{fondo}"/>'
            f'<path d="M44 6 V15 a3 3 0 0 0 3 3 H56" fill="{CREMA}"/>')


def _modelos():
    T = f'stroke="{NAVY}"'
    lineas = lambda ys, x0=16, x1=48: ''.join(f'M{x0} {y}H{x1}' for y in ys)
    m = {}
    # impreso: casillas y renglones
    m['impreso-a'] = (_hoja(BLANCO), f'<path d="{lineas((28, 36))}M16 20H34" {T}/><rect x="16" y="46" width="7" height="7" rx="1.5" {T}/><rect x="16" y="58" width="7" height="7" rx="1.5" {T}/>'
                      f'<path d="M17.5 49.5l2 2 3.5-4" stroke="{CORAL_A}"/><path d="M28 49.5H48M28 61.5H44" {T}/>')
    m['impreso-b'] = (_hoja(CREMA), f'<path d="M16 20H40" stroke="{CORAL_A}"/><path d="{lineas((30, 38, 46))}" {T}/><rect x="16" y="54" width="32" height="10" rx="2" {T}/>')
    # calendario: anillas, cuadrícula y un día marcado
    dias = lambda marca: ''.join(f'M{x} {y}h.01' for y in (40, 49, 58) for x in (18, 26, 34, 42, 50) if (x, y) != marca)
    m['calendario-a'] = (_hoja(BLANCO, False), f'<path d="M8 26H56" {T}/><path d="M20 3V11M44 3V11" {T}/><path d="{dias((34, 49))}" {T}/>'
                         f'<circle cx="34" cy="49" r="5" stroke="{CORAL_A}"/><rect x="8" y="6" width="48" height="66" rx="3" {T}/>')
    m['calendario-b'] = (_hoja(CREMA, False), f'<path d="M8 6H56V26H8Z" fill="{CORAL}" fill-opacity=".9" stroke="none"/><path d="M8 26H56" {T}/><path d="M20 3V11M44 3V11" {T}/>'
                         f'<path d="{dias((42, 58))}" {T}/><path d="M38.5 58l2.5 2.5 4.5-5" stroke="{CORAL_A}"/><rect x="8" y="6" width="48" height="66" rx="3" {T}/>')
    # sello: hoja con un sello redondo
    m['sello-a'] = (_hoja(BLANCO), f'<path d="{lineas((22, 30))}M16 38H36" {T}/><circle cx="38" cy="56" r="10" stroke="{CORAL_A}"/><path d="M33.5 56l3 3 5.5-6" stroke="{CORAL_A}"/>')
    m['sello-b'] = (_hoja(CREMA), f'<circle cx="32" cy="34" r="12" stroke="{CORAL_A}"/><circle cx="32" cy="34" r="7.5" stroke="{CORAL_A}"/><path d="M28 34h8" stroke="{CORAL_A}"/><path d="M16 58H48M22 64H42" {T}/>')
    # factura: borde dentado abajo, renglones y una banda
    diente = 'M8 9a3 3 0 0 1 3-3H53a3 3 0 0 1 3 3V70' + 'l-4 -4 l-4 4' * 6 + 'l-4 -4 l-4 4 V9Z'
    m['factura-a'] = (f'<path d="{diente}" fill="{BLANCO}"/>', f'<path d="M16 18H30" stroke="{CORAL_A}"/><path d="{lineas((30, 38, 46), 16, 40)}M44 30H48M44 38H48M44 46H48" {T}/><path d="M16 56H48" {T}/><path d="M34 62H48" stroke="{CORAL_A}"/>')
    m['factura-b'] = (f'<path d="{diente}" fill="{CREMA}"/>', f'<rect x="16" y="14" width="32" height="12" rx="2" fill="{CIELO}" stroke="none"/><path d="{lineas((36, 44, 52))}" {T}/><path d="M30 60H48" stroke="{CORAL_A}"/>')
    # carpeta: pestaña, cuerpo y una hoja asomando
    carpeta = lambda fondo, pinza: (f'<path d="M14 10H50V60H14Z" fill="{BLANCO}"/>',
                                    f'<path d="M14 24V10H50V24" {T}/><path d="M20 17H40" {T}/>'
                                    f'<path d="M6 25a3 3 0 0 1 3-3H24l4 5H55a3 3 0 0 1 3 3V69a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="{fondo}" {T}/>{pinza}')
    m['carpeta-a'] = carpeta(CREMA, f'<path d="M24 46H40" stroke="{CORAL_A}"/>')
    m['carpeta-b'] = carpeta(CIELO, f'<rect x="26" y="40" width="12" height="10" rx="2" fill="{CORAL}" {T}/>')
    hoja = f'<path d="M11 6H44L56 18V69a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3ZM44 6V15a3 3 0 0 0 3 3H56" {T}/>'
    contorno = {'impreso': hoja, 'sello': hoja, 'factura': f'<path d="{diente}" {T}/>', 'calendario': '', 'carpeta': ''}
    return {k: f'{fondo}<g fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{trazo}{contorno[k.rsplit("-", 1)[0]]}</g>'
            for k, (fondo, trazo) in m.items()}


def papeles_defs() -> str:
    """<defs> con los 10 <symbol id="papel-<modelo>-<a|b>"> (64 × 80). Una vez por página: si varias escenas usan
    papeles, cada una llama a papeles(n, defs=False)."""
    return '<defs>' + ''.join(f'<symbol id="papel-{k}" viewBox="0 0 64 80">{v}</symbol>' for k, v in _modelos().items()) + '</defs>'


def papeles(n: int, seed: int = 7, defs: bool = True) -> str:
    """Papeles a la deriva sobre el río (lienzo de 1440 × 720): papeles_defs() (si `defs`) y `n` papeles
    <g transform="translate(x y)"><g class="papel" data-depth="0.2|0.5|1"><use href="#papel-…" transform="rotate scale"/></g></g>.
    El nodo que se anima es g.papel, que no lleva transform propio (GSAP puede moverlo en x/y sin que salte).
    Posición, giro y escala deterministas para cada `seed`. Más lejos = más pequeño y más arriba en el agua; en
    reposo quedan entre las dos orillas (x 430-1010). Las escenas desplazan cada papel en x según su data-depth."""
    rnd = random.Random(seed)
    nombres = list(_modelos())
    rnd.shuffle(nombres)
    hondo = {'0.2': (.56, 568, 592), '0.5': (.8, 600, 636), '1': (1.12, 644, 692)}
    profs = (['0.2', '0.5', '1'] * n)[:n]
    rnd.shuffle(profs)
    usos = []
    for i, d in enumerate(profs):
        esc, y0, y1 = hondo[d]
        x = 430 + (i + .5) * 580 / n + rnd.uniform(-20, 20)
        y = rnd.uniform(y0, y1)
        usos.append((float(d), f'<g transform="translate({_f(x)} {_f(y)})"><g class="papel" data-depth="{d}">'
                                f'<use href="#papel-{nombres[i % len(nombres)]}" x="-32" y="-40" width="64" height="80" '
                                f'transform="rotate({rnd.randint(-28, 28)}) scale({_f(esc * rnd.uniform(.9, 1.08))})"/></g></g>'))
    usos.sort(key=lambda u: u[0])  # los de cerca, encima
    return (papeles_defs() if defs else '') + '<g class="papeles">' + ''.join(u for _, u in usos) + '</g>'


# ── puente mini (page-hero de las páginas interiores) ──
def puente_mini() -> str:
    """Medio arco de puente con la cigüeña posada (viewBox 480 × 240). .deck y .arch con pathLength="1" (se dibujan
    al cargar), .hanger escalonados con --j, .pier y la cigüeña <g class="stork-stand"> con el sobre."""
    ay = lambda x: 196 - 112 * (1 - ((x - 480) / 440) ** 2)
    arco = 'M40 196' + ''.join(f'L{x} {_f(ay(x))}' for x in range(60, 481, 20))
    tirantes = ''.join(f'<line class="hanger" style="--j:{j}" x1="{x}" x2="{x}" y1="{_f(ay(x) + 3)}" y2="196"/>' for j, x in enumerate(range(90, 470, 38)))
    return (f'<svg class="puente-mini" viewBox="0 0 480 240" aria-hidden="true" focusable="false">'
            f'<path d="M14 226{"q12 -5 24 0" * 19}" fill="none" stroke="{CIELO}" stroke-width="3" stroke-linecap="round"/>'
            f'<rect class="pier" x="32" y="198" width="16" height="34" rx="3" fill="{NAVY}"/>'
            f'<g stroke="{NAVY}" stroke-width="2" stroke-linecap="round">{tirantes}</g>'
            f'<g fill="none" stroke-linecap="round"><path class="deck" pathLength="1" d="M8 196H480" stroke="{NAVY}" stroke-width="7"/>'
            f'<path class="arch" pathLength="1" d="{arco}" stroke="{CORAL}" stroke-width="7"/></g>'
            f'<g transform="translate(386 -4) scale(1.15)">{stork_stand("sobre")}</g></svg>')


# ── envoltorio ──
def escena(svg_id: str, *partes: str, viewbox: str = '0 0 1440 720', par: str = 'xMidYMid slice') -> str:
    """Envuelve las piezas en un <svg> decorativo (aria-hidden) que llena su caja. `par` es su preserveAspectRatio:
    con «slice» recorta sin deformar, así que hay que elegir qué lado se conserva cuando la caja es más estrecha
    que 2:1 (móvil). Encuadres recomendados (lienzo 1440 × 720; río de x 382 a 1058, suelo en y 452):

    · E1 hero (orilla de la empresa + cigüeña con el sobre): par='xMinYMid slice' en todos los anchos. A 390 px con
      la ilustración a 38 vh (caja ≈ 390 × 320) se ven x 0-880: la nave, el árbol, el muelle y la cigüeña.
    · E2 río de papeles: escritorio, el valor por defecto. Móvil, viewbox='380 330 680 390' y par='xMidYMid meet'
      (caja ≈ 390 × 240): solo el río entre las dos orillas, con los papeles; con el encuadre completo y «slice»
      en una caja casi cuadrada medio dibujo sería cielo vacío.
    · E3 puente (fijado): escritorio, el valor por defecto; móvil (≤ 900 px, «el puente a todo el ancho arriba»),
      viewbox='340 110 760 520' y par='xMidYMid meet', que enseña el puente entero y la ruta de la cigüeña.
    · E10 pie (orilla del dinero + cigüeña con la moneda): par='xMaxYMid slice' (se ven x ≈ 560-1440 a 390 px).
    · Piezas sueltas (cigüeñas): su propio viewbox (vuelo '-56 -62 132 84', posada '0 0 60 80') con 'xMidYMid meet'."""
    return (f'<svg id="{svg_id}" viewBox="{viewbox}" aria-hidden="true" focusable="false" preserveAspectRatio="{par}">'
            + ''.join(partes) + '</svg>')


def archivos_de_trabajo():
    """Las mismas ilustraciones como SVG sueltos (con xmlns) para abrirlas en un editor: nombre → SVG."""
    x = lambda s: s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    return {
        'cigüeña-vuelo-sobre.svg': x(escena('a', stork_fly('sobre'), viewbox='-56 -62 132 84')),
        'cigüeña-vuelo-sobre-ala-abajo.svg': x(escena('a', stork_fly('sobre', ala='abajo'), viewbox='-56 -62 132 84')),
        'cigüeña-vuelo-moneda.svg': x(escena('a', stork_fly('moneda'), viewbox='-56 -62 132 84')),
        'cigüeña-posada-sobre.svg': x(escena('a', stork_stand('sobre'), viewbox='0 0 66 80')),
        'cigüeña-posada-moneda.svg': x(escena('a', stork_stand('moneda'), viewbox='0 0 66 80')),
        'orilla-empresa.svg': x(escena('a', orilla('empresa'))),
        'orilla-dinero.svg': x(escena('a', orilla('dinero'))),
        'puente-tramos.svg': x(escena('a', puente_tramos())),
        'rio-y-cielo.svg': x(escena('a', rio())),
        'papeles.svg': x(escena('a', rio(), papeles(10))),
        'puente-mini.svg': x(puente_mini()),
        'composicion.svg': x(escena("a", rio(), orilla("empresa"), orilla("dinero"), puente_tramos(), papeles(10),
                                    f'<g transform="translate(720 150) scale(1.25)">{stork_fly("sobre")}</g>')),
    }


if __name__ == '__main__':
    dest = pathlib.Path(__file__).resolve().parent.parent / 'design' / 'svg'
    dest.mkdir(parents=True, exist_ok=True)
    for nombre, svg in archivos_de_trabajo().items():
        (dest / nombre).write_text(svg + '\n', encoding='utf-8')
    print(f'{len(archivos_de_trabajo())} SVG en {dest}')
