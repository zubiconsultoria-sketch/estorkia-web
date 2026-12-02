"""Estorkia · piezas comunes: <head> con SEO, cabecera, pie, iconos, ilustraciones y JSON-LD."""
import hashlib, html, json, pathlib, re
from content import SITE, CITY, TYPES, EMAIL, SOCIAL

E = html.escape
PUBLIC = pathlib.Path(__file__).resolve().parent.parent / 'public'
FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@700;800&family=Atkinson+Hyperlegible:wght@400;700&family=IBM+Plex+Mono:wght@500&display=swap'
# Inline en <head>, antes del primer pintado: marca que hay JS y silencia transiciones de página canceladas.
# Intro de la portada: se muestra al llegar desde fuera de la web o al recargar (no al volver desde otra página
# de estorkia.com) y nunca con «reducir movimiento». Decide antes del primer pintado; no guarda nada.
SPLASH_GATE = "<script>try{var r=document.referrer,o=location.origin;var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if((!(r&&r.indexOf(o)===0)||(n&&n.type==='reload'))&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('with-splash')}catch(e){}</script>"
HEAD_JS = "<style>@view-transition{navigation:auto}</style><script>document.documentElement.classList.add('js');addEventListener('pagereveal',function(e){var t=e.viewTransition;if(t)['ready','finished','updateCallbackDone'].forEach(function(k){t[k]&&t[k].catch(function(){})})})</script>"
ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

# Navegación principal (rutas con barra final: cada página vive en su carpeta)
NAV = [('', 'Inicio'), ('como-funciona/', 'Cómo funciona'), ('tipos-de-ayuda/', 'Tipos de ayuda'), ('contacto/', 'Contacto')]
HOUSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="nav-home"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/></svg>'
LEGAL = [('aviso-legal/', 'Aviso legal'), ('privacidad/', 'Privacidad'), ('cookies/', 'Cookies')]
EXTRA_PAGES = [('enlaces/', 'Enlaces')]


STATIC_IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s+)(['"])(\.{1,2}/[^'"?]+)(?:\?v=[0-9a-f]+)?\1""")
_graph = {}


def static_module_graph(entry):
    """Rutas (relativas a public/) de los módulos que `entry` importa de forma estática, sin repetir y sin `entry`."""
    if entry not in _graph:
        seen, todo = [], [entry]
        while todo:
            f = todo.pop(0)
            for m in STATIC_IMPORT.finditer((PUBLIC / f).read_text(encoding='utf-8')):
                dep = (PUBLIC / f).parent.joinpath(m.group(2)).resolve().relative_to(PUBLIC).as_posix()
                if dep != entry and dep not in seen:
                    seen.append(dep); todo.append(dep)
        _graph[entry] = seen
    return _graph[entry]


class Ctx:
    """Una página: su ruta ('' es la portada) y cómo enlazar a otras desde ella."""
    def __init__(self, route, absolute=False):
        self.route = route
        self.absolute = absolute  # la 404 se sirve en cualquier ruta: enlaces desde la raíz
        self.depth = 0 if absolute else route.count('/')

    def href(self, target):
        if self.absolute:
            return '/' + target
        rel = '../' * self.depth + target
        return rel or './'

    def asset(self, target):
        """Como href(), más ?v= con los 8 primeros caracteres del SHA-1 del archivo ya generado en public/
        (así el navegador no reutiliza un CSS o JS viejo tras un cambio)."""
        digest = hashlib.sha1((PUBLIC / target).read_bytes()).hexdigest()[:8]
        return f'{self.href(target)}?v={digest}'

    def modulepreloads(self):
        """<link rel="modulepreload"> para todos los módulos que main.js importa de forma estática (directa o
        indirectamente), con su ?v=. Así el navegador los pide a la vez que main.js en lugar de ir descubriéndolos
        en cadena. Los import() dinámicos (motor, escenas) no se precargan: solo se piden si hacen falta."""
        return ''.join(f'<link rel="modulepreload" href="{self.asset(t)}">' for t in static_module_graph('assets/js/main.js'))

    @property
    def url(self):
        return f'{SITE}/{self.route}'


ICONS = {
    'inversion': '<path d="M3 20h18"/><path d="M5 20V10l5 3V10l5 3V6h4v14"/><path d="M15 9h4"/>',
    'digital': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="m9 9 2 2 4-4"/>',
    'energia': '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    'idi': '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/>',
    'empleo': '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16.5 14.3c2.4.2 4 1.9 4.5 4.7"/>',
    'phone': '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    'chat': '<path d="M4 20l1.4-4A8 8 0 1 1 8 18.6Z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
    'pin': '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
}


def icon(k, size=''):
    return f'<span class="icon{size}" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26">{ICONS[k]}</svg></span>'


def marker(text):
    """Dato pendiente: marcador visible, nunca un valor inventado."""
    return f'<span class="ph-marker">[{E(text)}]</span>'


# ── cigüeñas (ilustración de marca) ───────────────────────────────────────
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


def stand_stork(cls='mini-stork', w=48, h=64):
    return f'<svg class="{cls}" viewBox="0 0 60 80" width="{w}" height="{h}" aria-hidden="true">{STAND}</svg>'


# ── JSON-LD ───────────────────────────────────────────────────────────────
def org():
    o = {'@type': 'ProfessionalService', '@id': SITE + '/#estorkia', 'name': 'Estorkia', 'url': SITE + '/',
         'logo': SITE + '/assets/img/estorkia-subvenciones.svg', 'image': SITE + '/share.jpg',
         'description': 'Consultoría de subvenciones para pymes: buscamos las ayudas que encajan con tu proyecto, las pedimos por ti y hacemos la justificación hasta el cobro.',
         'address': {'@type': 'PostalAddress', 'addressLocality': CITY, 'addressRegion': 'Álava', 'addressCountry': 'ES'},
         'areaServed': [{'@type': 'AdministrativeArea', 'name': n} for n in ('Álava', 'Bizkaia', 'Gipuzkoa')],
         'knowsAbout': ['Subvenciones a la ' + t['name'].lower() if t['slug'] in ('inversion', 'contratacion', 'digitalizacion', 'innovacion') else 'Subvenciones de energía' for t in TYPES],
         'slogan': 'Tendemos el puente entre tu empresa y las ayudas.'}
    same = [u for u in SOCIAL.values() if u]
    if same: o['sameAs'] = same
    if EMAIL: o['email'] = EMAIL
    return o


def jsonld(*items):
    data = json.dumps({'@context': 'https://schema.org', '@graph': [i for i in items if i]}, ensure_ascii=False)
    return f'<script type="application/ld+json">{data}</script>'


def crumbs_ld(trail):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': f'{SITE}/{r}'} for i, (r, n) in enumerate([('', 'Inicio')] + trail)]}


def faq_ld(items):
    return {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]}


# ── documento ─────────────────────────────────────────────────────────────
def head(c, title, desc, ld='', noindex=False, preload_hero=False, splash=False):
    a = c.href
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
{'<meta name="robots" content="noindex">' if noindex else ''}
<link rel="canonical" href="{c.url}">
<meta name="theme-color" content="#F7F4EE">
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="Estorkia">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{c.url}">
<meta property="og:image" content="{SITE}/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{a('favicon.svg')}" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}"></noscript>
{HEAD_JS}
{SPLASH_GATE if splash else ''}
<link rel="stylesheet" href="{c.asset('assets/site.css')}">
<script type="module" src="{c.asset('assets/js/main.js')}"></script>{c.modulepreloads()}
{ld}
</head>
<body>
<a class="skip-link" href="#main">Saltar al contenido</a>'''


def header(c, cur=None):
    a = c.href
    cur_attr = lambda r: ' aria-current="page"' if cur is not None and cur == r else ''
    links = ''.join(f'<a href="{a(r)}"{cur_attr(r)}>{HOUSE if r == "" else ""}{t}</a>' for r, t in NAV)
    mlinks = ''.join(f'<a href="{a(r)}"{cur_attr(r)}>{t}<span aria-hidden="true">→</span></a>' for r, t in NAV)
    return f'''<header class="site-header">
  <div class="wrap nav">
    <a class="brand" href="{a('')}" aria-label="Estorkia, inicio"><img src="{a('assets/img/estorkia.svg')}" alt="Estorkia" width="92" height="46"></a>
    <nav class="nav-links" aria-label="Principal">{links}</nav>
    <a class="btn btn-primary btn-sm nav-cta" href="{a('contacto/')}">Pide tu estudio de ayudas</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Abrir menú"><span></span></button>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" inert>{mlinks}<a href="{a('contacto/')}" class="btn btn-primary">Pide tu estudio de ayudas {ARROW}</a></div>'''


def footer(c):
    a = c.href
    pages = NAV + EXTRA_PAGES
    li = lambda items: ''.join(f'<li><a href="{a(r)}">{t}</a></li>' for r, t in items)
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand"><a href="{a('')}" aria-label="Estorkia, inicio"><img src="{a('assets/img/estorkia-negativo.svg')}" alt="Estorkia" width="128" height="64" loading="lazy"></a><p>Tendemos el puente entre tu empresa y las ayudas. Consultoría de subvenciones en {CITY}.</p>{social_links()}</div>
      <nav aria-labelledby="f-pages"><h2 id="f-pages">Estorkia</h2><ul>{li(pages)}</ul></nav>
      <nav aria-labelledby="f-types"><h2 id="f-types">Tipos de ayuda</h2><ul>{li([(f"tipos-de-ayuda/{t['slug']}/", t['name']) for t in TYPES])}</ul></nav>
      {f'<nav aria-labelledby="f-legal"><h2 id="f-legal">Legal</h2><ul>{li(LEGAL)}</ul></nav>' if LEGAL else ''}
    </div>
    <div class="footer-bottom"><span>© <span data-year>2026</span> Estorkia · {CITY}</span><span>Las condiciones de cada ayuda dependen de su convocatoria oficial.</span></div>
  </div>
</footer>
</body>
</html>'''


def page_hero(c, trail, eyebrow, h1, lead, actions=''):
    a = c.href
    crumbs = f'<a href="{a("")}">Inicio</a>'
    for i, (r, n) in enumerate(trail):
        last = i == len(trail) - 1
        crumbs += '<span aria-hidden="true">/</span>' + (f'<span aria-current="page">{n}</span>' if last else f'<a href="{a(r)}">{n}</a>')
    return f'''<section class="page-hero">
  <div class="wrap" data-enter>
    <nav class="crumbs" aria-label="Migas de pan" style="--d:0">{crumbs}</nav>
    <span class="eyebrow" style="--d:1">{eyebrow}</span>
    <h1 class="h1" style="--d:2">{h1}</h1>
    <p class="lead" style="--d:3">{lead}</p>
    {f'<div class="actions" style="--d:4">{actions}</div>' if actions else ''}
  </div>
</section>'''


def cta_band(c, title='Pide tu estudio de ayudas', text='Revisamos tu caso sin compromiso y te decimos qué ayudas encajan con tu proyecto.'):
    return f'''<section class="deep" aria-labelledby="cta-title">
  <div class="wrap band">
    <div class="band-copy"><h2 class="h2" id="cta-title">{title}</h2><p class="lead">{text}</p></div>
    <a class="btn btn-primary" href="{c.href('contacto/')}">Pide tu estudio de ayudas {ARROW}</a>
  </div>
</section>'''


def bridge_rule():
    """Divisor de marca: el puente coral se dibuja al aparecer y una cigüeña pequeña se posa arriba."""
    hangers = ''.join(f'<line class="hanger" style="--i:{i}" x1="{x}" x2="{x}" y1="62" y2="{62 - (1 - ((x - 600) / 480) ** 2) * 56 + 4:.1f}"/>' for i, x in enumerate([220, 320, 420, 520, 600, 680, 780, 880, 980]))
    return f'''<div class="bridge-wrap" data-bridge aria-hidden="true">
  <svg class="bridge-rule" viewBox="0 0 1200 80" preserveAspectRatio="none" width="1180" height="80">
    <path class="deck" pathLength="1" d="M0 62 H1200"/><path class="arch" pathLength="1" d="M120 62 C 380 -14, 820 -14, 1080 62"/>{hangers}
  </svg>
  <svg class="bridge-stork" viewBox="0 0 60 80" width="48" height="64">{STAND}</svg>
</div>'''


# Redes: icono monocromo de cada marca (se pinta con el color del texto)
SOCIAL_NAMES = {'linkedin': 'LinkedIn', 'instagram': 'Instagram', 'facebook': 'Facebook', 'x': 'X'}
SOCIAL_ICONS = {
    'linkedin': '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4V9.5Z"/>',
    'instagram': '<path d="M12 2.2c3.2 0 3.58 0 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s0 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58 0-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s0-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16Zm0 4.86a4.94 4.94 0 1 0 0 9.88 4.94 4.94 0 0 0 0-9.88Zm0 8.15a3.21 3.21 0 1 1 0-6.42 3.21 3.21 0 0 1 0 6.42Zm5.14-9.5a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"/>',
    'facebook': '<path d="M13.5 21v-7.7h2.6l.4-3h-3V8.4c0-.87.24-1.46 1.49-1.46h1.6V4.25A21.4 21.4 0 0 0 14.27 4.1c-2.3 0-3.87 1.4-3.87 3.98v2.22H7.8v3h2.6V21h3.1Z"/>',
    'x': '<path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z"/>',
}


def social_links(cls='social'):
    items = [(k, u) for k, u in SOCIAL.items() if u]
    if not items:
        return ''
    return f'<ul class="{cls}">' + ''.join(
        f'<li><a href="{u}" rel="noopener me" target="_blank" aria-label="Estorkia en {SOCIAL_NAMES[k]} (se abre en otra pestaña)">'
        f'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">{SOCIAL_ICONS[k]}</svg></a></li>'
        for k, u in items) + '</ul>'
