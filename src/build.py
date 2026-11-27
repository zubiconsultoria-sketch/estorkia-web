#!/usr/bin/env python3
"""Builds the Estorkia v2 static site into /home/user/estorkia-v2 (shared header, footer, SEO head, JSON-LD)."""
import json, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public'
SITE = 'https://www.estorkia.example'   # canonical domain: replace with the real one before going live
EMAIL = 'hola@estorkia.example'         # stand-in contact address
FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400..900&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap'

ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
E = html.escape

NAV = [('como-trabajamos.html', 'Cómo trabajamos'), ('ayudas.html', 'Ayudas'), ('tarifas.html', 'Tarifas'), ('nosotros.html', 'Nosotros'), ('preguntas.html', 'Preguntas')]

ICONS = {
  'inversion': '<path d="M3 20h18"/><path d="M5 20V10l5 3V10l5 3V6h4v14"/><path d="M15 9h4"/>',
  'digital': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="m9 9 2 2 4-4"/>',
  'energia': '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  'idi': '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/>',
  'inter': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
  'empleo': '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16.5 14.3c2.4.2 4 1.9 4.5 4.7"/>',
}
def icon(k): return f'<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">{ICONS[k]}</svg></span>'

AIDS = [
  ('inversion', 'Maquinaria e inversión', 'Ayudas a la inversión productiva', 'Maquinaria, equipos, instalaciones y ampliaciones.',
   'Maquinaria, equipos, instalaciones y ampliaciones de la empresa.', 'Normalmente un porcentaje de la inversión, a fondo perdido o como préstamo en condiciones ventajosas.', 'Casi siempre antes de comprar o encargar: lo que ya está pagado no suele contar.'),
  ('digital', 'Digitalización', 'Ayudas a la digitalización de pymes', 'Software, comercio electrónico y ciberseguridad.',
   'Software de gestión, comercio electrónico, ciberseguridad, equipos informáticos y la consultoría para implantarlos.', 'Suelen cubrir un porcentaje de la inversión y de la consultoría.', 'Antes de contratar al proveedor o de empezar la implantación.'),
  ('energia', 'Energía y sostenibilidad', 'Ayudas a la eficiencia energética y la sostenibilidad', 'Autoconsumo, eficiencia y menos emisiones.',
   'Autoconsumo, renovación de equipos por otros más eficientes y proyectos que reducen emisiones.', 'Un porcentaje de la inversión; algunas se pueden combinar con deducciones fiscales.', 'Antes de instalar. Conviene tener ya los presupuestos.'),
  ('idi', 'Innovación', 'Ayudas a la innovación y el desarrollo', 'Nuevos productos, procesos o servicios.',
   'Nuevos productos, procesos o servicios: personal del proyecto, colaboraciones externas y equipos.', 'Subvención a fondo perdido o préstamo en condiciones ventajosas, según la ayuda.', 'Antes de arrancar el proyecto, con el plan de trabajo definido.'),
  ('inter', 'Vender fuera', 'Ayudas a la internacionalización', 'Ferias, misiones comerciales y promoción.',
   'Ferias, misiones comerciales, promoción y estudios de mercado para empezar a vender fuera o consolidarte.', 'Un porcentaje de los gastos del plan de internacionalización.', 'Antes de la feria o de la acción comercial.'),
  ('empleo', 'Empleo y formación', 'Ayudas a la contratación y la formación', 'Contratar y formar a tu equipo.',
   'Nuevas contrataciones, formación del equipo y prácticas.', 'Una cantidad por contrato o un porcentaje del coste de la formación.', 'Normalmente antes de la contratación; suelen pedir mantener el empleo un tiempo mínimo.'),
]

PHASES = [
  ('Revisión', 'Buscamos sin coste las ayudas que encajan con tu proyecto y te decimos por escrito importe orientativo y plazos.', 'Nos cuentas el proyecto en una llamada.', 'Nada.'),
  ('Solicitud', 'Redactamos la memoria técnica, preparamos los anexos y presentamos la solicitud en tu nombre.', 'Nos pasas los datos y los presupuestos.', '300 € al aceptar, que te devolvemos si no se concede.'),
  ('Resolución', 'Respondemos a los requerimientos de la administración y seguimos el expediente hasta que se resuelve.', 'Sigues con tu negocio.', 'La mitad del porcentaje, solo si se concede.'),
  ('Cobro', 'Hacemos la justificación: demostramos lo que has hecho y pagado para que la ayuda llegue a tu cuenta.', 'Nos envías las facturas y los justificantes de pago.', 'La otra mitad, sobre lo que cobras.'),
]

FAQ = [
  ('¿Cuánto cuesta trabajar con Estorkia?', 'Pagas 300 € al aceptar el encargo, que te devolvemos si la ayuda no se concede. Después, un porcentaje de la ayuda según su importe (entre el 5 % y el 7 %), en dos mitades: una con la concesión y otra al cobrar. Importes sin IVA.'),
  ('¿Y si no me conceden la ayuda?', 'Te devolvemos los 300 € y no pagas nada más. Si no hay subvención, nuestro trabajo no te cuesta nada.'),
  ('¿Puedo pedir la ayuda si ya he empezado el proyecto?', 'Depende de cada ayuda. Muchas exigen presentar la solicitud antes de empezar a gastar. Por eso conviene que nos llames cuanto antes: lo revisamos en la primera llamada.'),
  ('¿Cuánto se tarda en cobrar una subvención?', 'Depende de cada convocatoria. Entre la solicitud, la resolución y la justificación suelen pasar meses. En la propuesta te damos los plazos orientativos de tu caso.'),
  ('¿Qué tengo que aportar yo?', 'Los datos de la empresa, la información del proyecto y los presupuestos. Más adelante, las facturas y los justificantes de pago. La memoria y los formularios los preparamos nosotros.'),
  ('¿Quién presenta la solicitud?', 'Nosotros, como tus representantes, con tu autorización. También respondemos a los requerimientos que lleguen de la administración.'),
  ('¿Qué es la justificación?', 'Es demostrar a la administración que has hecho el proyecto y pagado lo previsto. Sin justificación no se cobra la ayuda, por eso la hacemos nosotros de principio a fin.'),
  ('¿Trabajáis con empresas fuera de Álava?', 'Sí. Estamos en Vitoria-Gasteiz y trabajamos con pymes de Álava, Bizkaia y Gipuzkoa, por videollamada o en tu empresa.'),
  ('¿La primera llamada me compromete a algo?', 'No. Revisamos tu caso, te decimos qué ayudas encajan y, si te convence, te enviamos la propuesta. Decides tú.'),
]

TERRITORIES = {
  'alava': ('Álava', 'Estamos en Vitoria-Gasteiz. Si tu empresa está en Álava, podemos ir a verte o hacerlo todo por videollamada, como prefieras.',
            'Vitoria-Gasteiz, la Llanada, Rioja Alavesa, Ayala…', 'Nuestra casa: aquí vuelven las cigüeñas cada año.'),
  'bizkaia': ('Bizkaia', 'Trabajamos con pymes de Bizkaia de todos los sectores. La primera llamada es por teléfono o videollamada, y si hace falta vamos a tu empresa.',
              'Bilbao, Margen Izquierda, Duranguesado, Uribe, Enkarterri…', 'Industria, comercio y servicios: cada sector tiene sus ayudas.'),
  'gipuzkoa': ('Gipuzkoa', 'Trabajamos con pymes de Gipuzkoa de todos los sectores. La primera llamada es por teléfono o videollamada, y si hace falta vamos a tu empresa.',
               'Donostia, Goierri, Debagoiena, Bidasoa, Tolosaldea…', 'Del taller a la startup: revisamos tu caso sin coste.'),
}

# ── storks ──────────────────────────────────────────────────────────────
STAND = '''<g class="stand-parts">
  <line class="stork-leg" x1="25" y1="46" x2="23" y2="79"/><line class="stork-leg" x1="31" y1="46" x2="33" y2="79"/>
  <path class="stork-leg" d="M17 79 H29 M27 79 H39"/>
  <path class="stork-neck-o" d="M37 36 C 42 28, 42 20, 45 13" style="stroke-width:6.6"/>
  <path class="stork-body" d="M8 46 C 10 34, 24 28, 40 33 C 44 36, 42 44, 34 46 C 26 48, 16 48, 8 46 Z" style="stroke-width:1.3"/>
  <path class="stork-black" d="M8 46 C 14 41, 22 40, 30 42 C 24 46, 16 47.5, 8 46 Z"/>
  <path class="stork-neck-i" d="M37 36 C 42 28, 42 20, 45 13" style="stroke-width:4"/>
  <g class="head"><circle class="stork-body" cx="45.5" cy="12" r="4.6" style="stroke-width:1.3"/><circle cx="47" cy="11" r="1" fill="#14243A"/><path class="stork-red" d="M49 10.2 L63 16.5 L49.3 13.6 Z"/></g>
</g>'''

def fly(cls_w='w', cls_wf='wf', sw=1.2):
    return f'''<path class="stork-black {cls_wf}" style="opacity:.8" d="M-4 -4 C 2 -22, 14 -34, 30 -40 L 22 -30 L 30 -31 L 20 -22 L 26 -22 L 12 -10 Z"/>
  <line class="stork-leg" style="stroke-width:2" x1="-14" y1="3" x2="-50" y2="6"/><line class="stork-leg" style="stroke-width:2" x1="-14" y1="5" x2="-50" y2="9"/>
  <path class="stork-body" style="stroke-width:{sw}" d="M-20 -2 L-34 -5 L-34 3 L-20 3 Z"/>
  <path class="stork-neck-o" style="stroke-width:7.5" d="M14 -2 C 26 -6, 34 -8, 42 -8"/>
  <ellipse class="stork-body" style="stroke-width:{sw}" cx="-1" cy="0" rx="22" ry="8.5"/>
  <path class="stork-neck-i" style="stroke-width:5" d="M14 -2 C 26 -6, 34 -8, 42 -8"/>
  <circle class="stork-body" style="stroke-width:{sw}" cx="44" cy="-8" r="5"/><circle cx="45.5" cy="-9" r="1.2" fill="#14243A"/>
  <path class="stork-red" d="M48 -9.5 L72 -6 L48 -5.5 Z"/>
  <g class="{cls_w}"><path class="stork-body" style="stroke-width:{sw}" d="M-8 -3 C -2 -24, 10 -38, 22 -46 L 30 -44 C 20 -30, 12 -16, 10 -2 Z"/><path class="stork-black" d="M22 -46 L 40 -58 L 34 -50 L 44 -55 L 36 -46 L 45 -47 L 34 -40 L 30 -44 Z M -8 -3 L 10 -2 L 4 2 L -6 1 Z"/></g>'''

def hero_art():
    ay = lambda x: 400 - 180 * (1 - ((x - 280) / 210) ** 2)
    hangers = ''.join(f'<line class="art-hanger" style="--i:{i}" x1="{x}" x2="{x}" y1="400" y2="{ay(x)+4:.1f}"/>' for i, x in enumerate(range(110, 460, 30)))
    water = ''.join(f'<path d="M{20+o} {450+i*16} q 18 -6 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0"/>' for i, o in enumerate([0, 18, 0]))
    return f'''<svg viewBox="0 0 560 520" role="img" aria-label="Una cigüeña se posa en lo alto de un puente coral, el símbolo de Estorkia">
  <circle class="art-sun" cx="420" cy="150" r="96"/>
  <g class="art-water">{water}</g>
  {hangers}
  <path class="art-deck" pathLength="1" d="M20 400 H540"/>
  <path class="art-arch" pathLength="1" d="M70 400 C 150 160, 410 160, 490 400"/>
  <g transform="translate(150 70) scale(2.3)"><g class="art-fly">{fly()}</g></g>
  <g transform="translate(212 34) scale(2.4)"><g class="art-stand">{STAND}</g></g>
</svg>'''

def build_svg():
    ay = lambda x: 150 - 128 * (1 - ((x - 500) / 440) ** 2)
    def arch(a, b):
        pts = ' '.join(f'L{x} {ay(x):.1f}' for x in range(a, b + 1, 10))
        return f'M{a} {ay(a):.1f} ' + pts
    edges = [(60, 250), (250, 500), (500, 750), (750, 940)]
    segs = []
    for i, (a, b) in enumerate(edges):
        parts = []
        if i == 0: parts.append('<path class="bank" d="M0 156 H66 L54 232 H0 Z"/><rect class="pier" x="52" y="150" width="16" height="64" rx="3"/>')
        if i == 3: parts.append('<path class="bank" d="M1000 156 H934 L946 232 H1000 Z"/><rect class="pier" x="932" y="150" width="16" height="64" rx="3"/>')
        if i in (1, 2): parts.append(f'<rect class="pier" x="{(a+b)//2-6}" y="150" width="12" height="58" rx="3"/>')
        xs = [x for x in range(105, 900, 55) if a <= x < b]
        parts += [f'<line class="hanger" style="--j:{j}" x1="{x}" x2="{x}" y1="{ay(x):.1f}" y2="150"/>' for j, x in enumerate(xs)]
        parts.append(f'<path class="deck" pathLength="1" d="M{0 if i == 0 else a} 150 H{1000 if i == 3 else b}"/>')
        parts.append(f'<path class="arch" pathLength="1" d="{arch(a, b)}"/>')
        segs.append(f'<g class="seg">{"".join(parts)}</g>')
    water = 'M0 222 ' + ' '.join(['q 25 -6 50 0'] * 20)
    return f'''<svg viewBox="0 -44 1000 284" aria-hidden="true">
  <path class="water" d="{water}"/><path class="ghost" d="{arch(60, 940)}"/><path class="ghost" d="M0 150 H1000"/>
  {''.join(segs)}
  <g class="goal"><circle cx="968" cy="126" r="17"/><path d="M960 126.5l6 6 11-12"/></g>
  <g class="flier is-off"><g transform="scale(1.15)">{fly()}</g></g>
</svg>'''

# ── shared page parts ────────────────────────────────────────────────────
ORG = {
  '@type': 'ProfessionalService', '@id': SITE + '/#estorkia', 'name': 'Estorkia', 'url': SITE + '/',
  'logo': SITE + '/assets/img/estorkia-subvenciones.svg', 'image': SITE + '/share.jpg',
  'description': 'Consultoría de subvenciones para pymes de Álava, Bizkaia y Gipuzkoa: buscamos las ayudas, las pedimos por ti y hacemos la justificación hasta el cobro.',
  'email': EMAIL, 'address': {'@type': 'PostalAddress', 'addressLocality': 'Vitoria-Gasteiz', 'addressRegion': 'Álava', 'addressCountry': 'ES'},
  'areaServed': [{'@type': 'AdministrativeArea', 'name': n} for n in ('Álava', 'Bizkaia', 'Gipuzkoa')],
  'knowsAbout': [a[2] for a in AIDS], 'slogan': 'Tendemos el puente entre tu empresa y las ayudas.',
}

SPLASH_GATE = '<script>try{if(sessionStorage.getItem("estorkia-splash")==="1"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.className="no-splash"}catch(e){}</script>'

def jsonld(*items):
    return f'<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": list(items)}, ensure_ascii=False)}</script>'

def crumbs_ld(path, name):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Inicio', 'item': SITE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': name, 'item': f'{SITE}/{path}'}]}

def faq_ld(items):
    return {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]}

def head(path, title, desc, ld, extra_html_class=''):
    url = SITE + '/' + ('' if path == 'index.html' else path)
    return f'''<!doctype html>
<html lang="es"{f' class="{extra_html_class}"' if extra_html_class else ''} data-type="service">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="page-type" content="service"><meta name="site-kind" content="other">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#F7F4EE">
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="Estorkia">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/share.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="assets/site.css">
<script src="assets/site.js" defer></script>
{SPLASH_GATE if extra_html_class == 'has-splash' else ''}
{ld}
</head>
<body>
<a class="skip-link" href="#main">Saltar al contenido</a>'''

def header(cur):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{t}</a>' for h, t in NAV)
    mlinks = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{t}<span aria-hidden="true">→</span></a>' for h, t in NAV)
    return f'''<header class="site-header">
  <div class="wrap nav">
    <a class="brand" href="index.html" aria-label="Estorkia, inicio"><img src="assets/img/estorkia.svg" alt="Estorkia" width="140" height="70"></a>
    <nav class="nav-links" aria-label="Principal">{links}</nav>
    <a class="btn btn-primary btn-sm" href="contacto.html">Reservar llamada</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Abrir menú"><span></span></button>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" inert>{mlinks}<a href="contacto.html" class="btn btn-primary">Reservar llamada {ARROW}</a></div>'''

def footer():
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div style="display:grid;gap:16px;align-content:start"><a href="index.html" aria-label="Estorkia, inicio" style="width:fit-content"><img src="assets/img/estorkia-negativo.svg" alt="Estorkia" width="128" height="64"></a><p style="max-width:34ch">Tendemos el puente entre tu empresa y las ayudas. Consultoría de subvenciones en Vitoria-Gasteiz.</p></div>
      <div><h2>Estorkia</h2><ul>{''.join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV)}</ul></div>
      <div><h2>Dónde trabajamos</h2><ul>{''.join(f'<li><a href="subvenciones-{k}.html">Subvenciones en {v[0]}</a></li>' for k, v in TERRITORIES.items())}</ul></div>
      <div><h2>Contacto</h2><ul><li><a href="contacto.html">Reservar una llamada</a></li><li><a href="mailto:{EMAIL}">{EMAIL}</a></li><li style="min-height:44px;display:flex;align-items:center">Vitoria-Gasteiz · Álava</li></ul></div>
    </div>
    <div class="footer-bottom"><span>© <span data-year>2026</span> Estorkia</span><span>Las condiciones de cada ayuda dependen de su convocatoria oficial. Importes sin IVA.</span></div>
  </div>
</footer>
</body>
</html>'''

def page_hero(path, crumb, eyebrow, h1, lead, actions=''):
    return f'''<section class="page-hero">
  <div class="wrap" data-enter>
    <nav class="crumbs" aria-label="Migas de pan" style="--d:0"><a href="index.html">Inicio</a><span aria-hidden="true">/</span><span aria-current="page">{crumb}</span></nav>
    <span class="eyebrow" style="--d:1">{eyebrow}</span>
    <h1 class="h1" style="--d:2;max-width:20ch">{h1}</h1>
    <p class="lead" style="--d:3">{lead}</p>
    {f'<div class="actions" style="--d:4">{actions}</div>' if actions else ''}
  </div>
</section>'''

def close_band(title='¿Hablamos? Te llamamos nosotros.', text='Elige día y franja horaria y te devolvemos la llamada sin compromiso. Revisamos tu caso sin coste.'):
    return f'''<section class="deep" aria-labelledby="close-title">
  <div class="wrap band">
    <div style="display:grid;gap:14px"><h2 class="h2" id="close-title">{title}</h2><p class="lead">{text}</p></div>
    <a class="btn btn-primary" href="contacto.html">Reservar llamada {ARROW}</a>
  </div>
</section>'''

def steps_html():
    return '<ol class="steps">' + ''.join(f'''<li class="step"><span class="n" aria-hidden="true">{i+1}</span><h3 class="h3">{t}</h3><p class="muted">{d}</p><p class="you"><b>Tú</b>{you}</p></li>''' for i, (t, d, you, pay) in enumerate(PHASES)) + '</ol>'

def aid_cards():
    return '<div class="grid-3">' + ''.join(f'''<a class="card" href="ayudas.html#{k}">{icon(k)}<h3 class="h3">{name}</h3><p class="muted">{short}</p><span class="go">Ver qué financia {ARROW}</span></a>''' for k, name, t, short, *_ in AIDS) + '</div>'

def calc_html(head_html=''):
    presets = [5000, 20000, 50000, 120000]
    return f'''<div class="calc" data-calc>
  <div class="calc-in">
    {head_html}
    <label for="grant">Ayuda concedida</label>
    <div class="big"><span class="tick-num" data-out="grant">20.000 €</span></div>
    <input class="range" id="grant" type="range" min="1000" max="200000" step="1000" value="20000" aria-describedby="calc-note">
    <div class="presets" role="group" aria-label="Importes de ejemplo">{''.join(f'<button type="button" class="chip" data-preset="{p}" aria-pressed="false">{p:,} €</button>'.replace(',', '.') for p in presets)}</div>
    <p class="small muted" id="calc-note">Pagas 300 € al aceptar, que te devolvemos si no se concede. El resto, solo si la ayuda llega.</p>
  </div>
  <div class="calc-box" aria-live="polite">
    <div class="calc-row"><span>Porcentaje de tu tramo</span><span class="tick-num" data-out="pct">7 %</span></div>
    <div class="calc-row"><span>Al aceptar (reembolsable)</span><span>300 €</span></div>
    <div class="calc-row"><span>Mitad con la concesión</span><span class="tick-num" data-out="h1">700 €</span></div>
    <div class="calc-row"><span>Mitad al cobrar</span><span class="tick-num" data-out="h2">700 €</span></div>
    <div class="calc-total"><span>Pagas en total</span><span class="pill-signal tick-num" data-out="total">1.700 €</span></div>
    <p class="small muted">La segunda mitad se calcula sobre lo que justifiques. Importes sin IVA.</p>
  </div>
</div>'''

def quotes_html():
    q = [('Lo que más valoro es que se encargaron también de la justificación. Nosotros solo tuvimos que enviar las facturas.', 'David', 'Administración'),
         ('Nos dijeron con claridad qué ayudas tenían sentido y cuáles no. Sin letra pequeña.', 'Elena', 'Socia')]
    return '<div class="grid-2">' + ''.join(f'''<figure class="quote"><span class="q" aria-hidden="true">“</span><blockquote>{t}</blockquote><figcaption><span class="avatar" aria-hidden="true">{n[0]}</span><span><strong style="color:var(--fg)">{n}</strong> · {r}</span></figcaption></figure>''' for t, n, r in q) + '</div>'

def statement_html():
    words = 'Si no hay subvención, te devolvemos los 300\u00a0€ y no pagas nada más.'.split(' ')
    marks = {'devolvemos', 'los', '300\u00a0€'}
    spans = ' '.join(f'<span class="w{" mark" if w in marks else ""}">{w}</span>' for w in words)
    return f'''<section class="deep" aria-labelledby="promise-title">
  <div class="wrap" style="display:grid;grid-template-columns:auto 1fr;gap:clamp(24px,5vw,64px);align-items:center">
    <img class="seal" src="assets/img/sello.svg" alt="Sello de Estorkia, consultoría de subvenciones" width="170" height="170">
    <div style="display:grid;gap:22px"><span class="eyebrow">Nuestra garantía</span><h2 class="statement" id="promise-title" data-words>{spans}</h2><a class="link" href="tarifas.html">Ver cómo funcionan las tarifas {ARROW}</a></div>
  </div>
</section>'''

def write(name, body):
    (OUT / name).write_text(body, encoding='utf-8')

# ── pages ────────────────────────────────────────────────────────────────
def home():
    ld = jsonld(ORG, {'@type': 'WebSite', '@id': SITE + '/#web', 'url': SITE + '/', 'name': 'Estorkia', 'inLanguage': 'es', 'publisher': {'@id': SITE + '/#estorkia'}})
    splash = f'''<div class="splash" aria-hidden="true"><div class="splash-curtain"><img class="splash-logo" src="assets/img/estorkia-subvenciones-negativo.svg" alt=""></div>
<div class="splash-stork"><svg viewBox="-56 -62 132 84">{fly()}</svg></div></div>'''
    terr = ''.join(f'''<a class="card territory" href="subvenciones-{k}.html"><span class="eyebrow">{v[2].split(',')[0]}</span><h3 class="h3">{v[0]}</h3><p class="muted">{v[3]}</p><span class="go">Subvenciones en {v[0]} {ARROW}</span></a>''' for k, v in TERRITORIES.items())
    body = head('index.html', 'Estorkia · Subvenciones para pymes de Álava, Bizkaia y Gipuzkoa', 'Buscamos las ayudas que encajan con tu proyecto, las pedimos por ti y hacemos la justificación hasta el cobro. 300 € al empezar, reembolsables si no se concede.', ld, 'has-splash')
    body += header('index.html') + splash + f'''
<main id="main">
<section class="hero screen" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-copy" data-enter>
      <span class="eyebrow" style="--d:0">Consultoría de subvenciones · Euskadi</span>
      <h1 class="h1" id="hero-title" style="--d:1">Subvenciones para pymes vascas, de la solicitud <span class="bridge-underline">al cobro.</span></h1>
      <p class="lead" style="--d:2">Buscamos las ayudas que encajan con tu proyecto, las pedimos por ti y hacemos la justificación hasta que el dinero llega a tu cuenta. Tú sigues con tu negocio.</p>
      <div class="actions" style="--d:3"><a class="btn btn-primary" href="contacto.html">Reservar llamada {ARROW}</a><a class="btn btn-ghost" href="ayudas.html#buscador">Ver qué ayudas encajan</a></div>
      <p class="hero-fact" style="--d:4"><b>300 €</b>al empezar, y te los devolvemos si no se concede</p>
    </div>
    <div class="hero-art">{hero_art()}</div>
  </div>
</section>

<section class="surface" aria-labelledby="how-title">
  <div class="wrap">
    <div class="head-row"><div class="head"><span class="eyebrow">Cómo trabajamos</span><h2 class="h2" id="how-title">Cuatro fases, un solo equipo de principio a fin</h2><p class="lead">En cada fase sabes qué hacemos nosotros, qué necesitamos de ti y cuándo toca pagar.</p></div><a class="link" href="como-trabajamos.html">Ver las fases en detalle {ARROW}</a></div>
    {steps_html()}
  </div>
</section>

<section aria-labelledby="aids-title">
  <div class="wrap">
    <div class="head-row"><div class="head"><span class="eyebrow">Tipos de ayuda</span><h2 class="h2" id="aids-title">¿Qué quieres financiar?</h2><p class="lead">Trabajamos con ayudas para todo tipo de proyectos. Elige el tuyo y te contamos qué suele cubrir.</p></div><a class="link" href="ayudas.html#buscador">Usar el buscador {ARROW}</a></div>
    {aid_cards()}
  </div>
</section>

<section class="deep" aria-labelledby="fees-title">
  <div class="wrap">
    {calc_html('<span class="eyebrow">Tarifas</span><h2 class="h2" id="fees-title" style="margin-bottom:8px">Calcula lo que pagarías</h2>')}
  </div>
</section>

<section class="surface" aria-labelledby="quotes-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Lo que dicen</span><h2 class="h2" id="quotes-title">Lo que más valoran nuestros clientes</h2></div>
    {quotes_html()}
  </div>
</section>

<section aria-labelledby="where-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Dónde trabajamos</span><h2 class="h2" id="where-title">Desde Vitoria-Gasteiz, para pymes de todo Euskadi</h2><p class="lead">Por videollamada o en tu empresa. Elige tu territorio y te contamos cómo trabajamos allí.</p></div>
    <div class="territories">{terr}</div>
  </div>
</section>

{statement_html()}
</main>
''' + footer()
    write('index.html', body)

def como():
    ld = jsonld(ORG, crumbs_ld('como-trabajamos.html', 'Cómo trabajamos'), {'@type': 'HowTo', 'name': 'Cómo pedir una subvención con Estorkia', 'step': [{'@type': 'HowToStep', 'position': i + 1, 'name': t, 'text': d} for i, (t, d, *_ ) in enumerate(PHASES)]})
    phases = ''.join(f'''<button type="button" class="phase-btn" data-phase="{i}" aria-pressed="false"><span class="k">Fase {i+1} de 4</span><span class="t">{t}</span><span class="d">{d}</span></button>''' for i, (t, d, *_ ) in enumerate(PHASES))
    rows = ''.join(f'''<div class="card"><span class="eyebrow">Fase {i+1}</span><h3 class="h3">{t}</h3><p class="muted">{d}</p><ul class="checks small" style="margin-top:6px"><li><span><b>Tú:</b> {you}</span></li><li><span><b>Pagas:</b> {pay}</span></li></ul></div>''' for i, (t, d, you, pay) in enumerate(PHASES))
    body = head('como-trabajamos.html', 'Cómo trabajamos · Estorkia, subvenciones para pymes', 'Revisión, solicitud, resolución y cobro: así tramitamos tu subvención de principio a fin, con un solo equipo y pagando solo si se concede.', ld)
    body += header('como-trabajamos.html') + '<main id="main">' + page_hero('como-trabajamos.html', 'Cómo trabajamos', 'Cómo trabajamos', 'Del proyecto al cobro, en cuatro fases', 'Tendemos el puente entre tu empresa y las ayudas: nosotros hacemos el trabajo y tú sigues con tu negocio.', f'<a class="btn btn-primary" href="contacto.html">Reservar llamada {ARROW}</a>') + f'''
<section aria-labelledby="bridge-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">El puente</span><h2 class="h2" id="bridge-title">Cada fase es un tramo del puente</h2><p class="lead">Pulsa una fase para verla. La cigüeña va siempre un paso por delante.</p></div>
    <div class="build" data-build>{build_svg()}
      <div class="build-labels"><span>Tu empresa</span><span>Ayuda cobrada</span></div>
      <div class="phase-list">{phases}</div>
    </div>
  </div>
</section>
<section class="surface" aria-labelledby="detail-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Fase a fase</span><h2 class="h2" id="detail-title">Qué hacemos, qué haces tú y cuándo pagas</h2></div>
    <div class="grid-4">{rows}</div>
  </div>
</section>
<section aria-labelledby="need-title">
  <div class="wrap grid-2" style="align-items:start;gap:clamp(28px,5vw,64px)">
    <div class="head" style="margin:0"><span class="eyebrow">Lo que necesitamos</span><h2 class="h2" id="need-title">Lo que te pediremos, sin sorpresas</h2><p class="lead">Poco y en el momento justo. La memoria, los formularios y la justificación los preparamos nosotros.</p></div>
    <div class="card"><ul class="checks">
      <li><span>Los datos básicos de tu empresa.</span></li>
      <li><span>Qué quieres hacer, cuánto cuesta y cuándo quieres empezar.</span></li>
      <li><span>Los presupuestos de proveedores.</span></li>
      <li><span>Tu autorización para presentar la solicitud en tu nombre.</span></li>
      <li><span>Al final, las facturas y los justificantes de pago.</span></li>
    </ul></div>
  </div>
</section>
{statement_html()}
</main>''' + footer()
    write('como-trabajamos.html', body)

def ayudas():
    data = {k: {'t': t, 'l': [what.rstrip('.'), how.rstrip('.'), 'Revisamos sin coste qué convocatorias encajan con tu caso']} for k, n, t, s, what, how, when in AIDS}
    chips_o = ''.join(f'<button type="button" class="chip" data-pick="obj:{k}" aria-pressed="{str(k == "inversion").lower()}">{n}</button>' for k, n, *_ in AIDS)
    chips_t = ''.join(f'<button type="button" class="chip" data-pick="terr:{k}" aria-pressed="{str(k == "alava").lower()}">{v[0]}</button>' for k, v in TERRITORIES.items())
    detail = ''.join(f'''<article class="aid" id="{k}">{icon(k)}<div class="aid-body"><h3 class="h3">{t}</h3><dl><dt>Qué financia</dt><dd>{what}</dd><dt>Cómo</dt><dd>{how}</dd><dt>Cuándo pedirla</dt><dd>{when}</dd></dl></div></article>''' for k, n, t, s, what, how, when in AIDS)
    services = [{'@type': 'Service', 'name': t, 'serviceType': 'Gestión de subvenciones', 'description': what, 'provider': {'@id': SITE + '/#estorkia'}, 'areaServed': ['Álava', 'Bizkaia', 'Gipuzkoa']} for k, n, t, s, what, how, when in AIDS]
    ld = jsonld(ORG, crumbs_ld('ayudas.html', 'Ayudas'), *services)
    body = head('ayudas.html', 'Tipos de ayuda y subvenciones para pymes · Estorkia', 'Inversión, digitalización, energía, innovación, internacionalización y empleo: qué financia cada tipo de ayuda y cuándo pedirla. Buscador en un minuto.', ld)
    body += header('ayudas.html') + '<main id="main">' + page_hero('ayudas.html', 'Ayudas', 'Tipos de ayuda', 'Ayudas para lo que tu empresa quiere hacer', 'Seis tipos de ayuda que gestionamos para pymes de Álava, Bizkaia y Gipuzkoa. Responde dos preguntas y te decimos cuál encaja.', f'<a class="btn btn-primary" href="#buscador">Usar el buscador {ARROW}</a>') + f'''
<section class="surface" id="buscador" aria-labelledby="finder-title">
  <div class="wrap finder" data-finder>
    <script type="application/json">{json.dumps(data, ensure_ascii=False)}</script>
    <div class="head" style="margin:0"><span class="eyebrow">Buscador</span><h2 class="h2" id="finder-title">¿Qué ayudas encajan con tu proyecto?</h2><p class="lead">Una orientación por tipo de ayuda. En la llamada confirmamos qué convocatorias concretas encajan con tu caso.</p></div>
    <div class="finder-panel">
      <fieldset><legend><span>01</span>¿Qué quieres financiar?</legend><div class="presets">{chips_o}</div></fieldset>
      <fieldset><legend><span>02</span>¿Dónde está tu empresa?</legend><div class="presets">{chips_t}</div></fieldset>
      <div class="result" aria-live="polite"><span class="k" data-r="k">Para tu empresa en Álava</span><h3 class="h3" data-r="t">Ayudas a la inversión productiva</h3><ul class="checks" data-r="list"></ul>
        <div class="actions" style="margin-top:6px"><a class="btn btn-primary btn-sm" href="contacto.html">Reservar llamada {ARROW}</a><a class="link" data-r="more" href="ayudas.html#inversion">Ver el detalle {ARROW}</a><a class="link" data-r="terr" href="subvenciones-alava.html">Ayudas en Álava {ARROW}</a></div>
      </div>
    </div>
  </div>
</section>
<section aria-labelledby="types-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">En detalle</span><h2 class="h2" id="types-title">Qué cubre cada tipo de ayuda</h2><p class="lead">Lo habitual en cada caso. Las condiciones exactas dependen de cada convocatoria.</p></div>
    <div class="grid-2">{detail}</div>
  </div>
</section>
''' + close_band() + '</main>' + footer()
    write('ayudas.html', body)

def tarifas():
    tiers = [(0, 10000, 6, 'Hasta 10.000 €'), (10000, 30000, 7, 'De 10.000 a 30.000 €'), (30000, 60000, 6.5, 'De 30.000 a 60.000 €'), (60000, 100000, 6, 'De 60.000 a 100.000 €'), (100000, 150000, 5.5, 'De 100.000 a 150.000 €'), (150000, 10**9, 5, 'Más de 150.000 €')]
    rows = ''.join(f'<tr data-tier="{p}" data-min="{a}" data-max="{b}"><td>{lbl}</td><td>{str(p).replace(".", ",")} %</td></tr>' for a, b, p, lbl in tiers)
    fq = FAQ[:2] + [FAQ[4]]
    ld = jsonld(ORG, crumbs_ld('tarifas.html', 'Tarifas'), faq_ld(fq))
    faqs = ''.join(f'<details><summary>{q}</summary><p class="a">{a}</p></details>' for q, a in fq)
    body = head('tarifas.html', 'Tarifas · Estorkia: 300 € al empezar y un porcentaje solo si cobras', 'Honorarios claros: 300 € al aceptar, reembolsables si no se concede, y entre el 5 % y el 7 % de la ayuda según tramo. Calcula lo que pagarías.', ld)
    body += header('tarifas.html') + '<main id="main">' + page_hero('tarifas.html', 'Tarifas', 'Tarifas', 'Tarifas claras: pagas cuando la ayuda llega', '300 € al aceptar el encargo, que te devolvemos si no se concede. Después, un porcentaje de la ayuda según su importe, en dos mitades.') + f'''
<section class="deep" aria-labelledby="calc-title">
  <div class="wrap">{calc_html('<span class="eyebrow">Calculadora</span><h2 class="h2" id="calc-title" style="margin-bottom:8px">Mueve el importe y mira lo que pagas</h2>')}</div>
</section>
<section aria-labelledby="tiers-title">
  <div class="wrap grid-2" style="gap:clamp(28px,5vw,64px);align-items:start">
    <div class="head" style="margin:0"><span class="eyebrow">Tramos</span><h2 class="h2" id="tiers-title">Un solo porcentaje, según el importe de la ayuda</h2><p class="lead">El porcentaje de tu tramo se aplica a toda la ayuda, no por escalones. La mitad se paga con la concesión y la otra mitad al cobrar, sobre lo que justifiques.</p></div>
    <div class="table-card"><table class="tiers"><caption class="sr-only">Porcentaje según la ayuda concedida</caption><thead><tr><th scope="col">Ayuda concedida</th><th scope="col">Porcentaje</th></tr></thead><tbody>{rows}</tbody></table></div>
  </div>
</section>
<section class="surface" aria-labelledby="fq-title">
  <div class="wrap" style="max-width:860px">
    <div class="head"><span class="eyebrow">Dudas sobre las tarifas</span><h2 class="h2" id="fq-title">Lo que suelen preguntarnos del precio</h2></div>
    <div class="faq">{faqs}</div>
  </div>
</section>
''' + close_band() + '</main>' + footer()
    write('tarifas.html', body)

def territory(k):
    name, intro, zones, tagline = TERRITORIES[k]
    others = ''.join(f'<a class="card territory" href="subvenciones-{o}.html"><h3 class="h3">{v[0]}</h3><span class="go">Subvenciones en {v[0]} {ARROW}</span></a>' for o, v in TERRITORIES.items() if o != k)
    fq = [(f'¿Qué subvenciones puede pedir una pyme de {name}?', f'Depende del proyecto. Las más habituales para pymes de {name} son las de inversión, digitalización, energía, innovación, internacionalización y empleo. En la primera llamada revisamos sin coste cuáles encajan con tu caso.'),
          (f'¿Tenéis que venir a mi empresa en {name}?', 'No hace falta. Casi todo se puede hacer por teléfono, correo y videollamada. Si prefieres vernos, vamos a tu empresa.'),
          FAQ[0]]
    ld = jsonld({**ORG}, crumbs_ld(f'subvenciones-{k}.html', f'Subvenciones en {name}'), faq_ld(fq),
                {'@type': 'Service', 'name': f'Gestión de subvenciones para pymes de {name}', 'provider': {'@id': SITE + '/#estorkia'}, 'areaServed': {'@type': 'AdministrativeArea', 'name': name}, 'serviceType': 'Consultoría de subvenciones'})
    faqs = ''.join(f'<details><summary>{q}</summary><p class="a">{a}</p></details>' for q, a in fq)
    body = head(f'subvenciones-{k}.html', f'Subvenciones para pymes en {name} · Estorkia', f'Gestionamos subvenciones para empresas de {name}: inversión, digitalización, energía, innovación, exportación y empleo. Revisión sin coste y 300 € reembolsables.', ld)
    body += header('') + '<main id="main">' + page_hero(f'subvenciones-{k}.html', f'Subvenciones en {name}', f'Subvenciones · {name}', f'Subvenciones para pymes de {name}', intro, f'<a class="btn btn-primary" href="contacto.html">Reservar llamada {ARROW}</a><a class="btn btn-ghost" href="ayudas.html#buscador">Ver qué ayudas encajan</a>') + f'''
<section class="surface" aria-labelledby="t-aids">
  <div class="wrap">
    <div class="head"><span class="eyebrow">{zones}</span><h2 class="h2" id="t-aids">Qué puede financiar tu empresa en {name}</h2><p class="lead">Los tipos de ayuda que más tramitamos. Las condiciones exactas dependen de cada convocatoria.</p></div>
    {aid_cards()}
  </div>
</section>
<section aria-labelledby="t-how">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Cómo trabajamos</span><h2 class="h2" id="t-how">Así trabajamos con empresas de {name}</h2><p class="lead">{tagline}</p></div>
    {steps_html()}
  </div>
</section>
<section class="surface" aria-labelledby="t-faq">
  <div class="wrap" style="max-width:860px">
    <div class="head"><span class="eyebrow">Preguntas</span><h2 class="h2" id="t-faq">Preguntas de empresas de {name}</h2></div>
    <div class="faq">{faqs}</div>
    <div style="margin-top:44px"><p class="eyebrow" style="margin-bottom:16px">También trabajamos en</p><div class="grid-2">{others}</div></div>
  </div>
</section>
''' + close_band() + '</main>' + footer()
    write(f'subvenciones-{k}.html', body)

def nosotros():
    ld = jsonld(ORG, crumbs_ld('nosotros.html', 'Nosotros'), {'@type': 'AboutPage', 'name': 'Nosotros · Estorkia', 'about': {'@id': SITE + '/#estorkia'}})
    team = ''.join(f'''<article class="person"><div class="ph" aria-hidden="true"><!-- slot: retrato de {n} (foto 4:4.2) --><span class="big-ini">{n[0]}</span></div><span class="role">Consultor de subvenciones</span><h3 class="h3">{n}</h3></article>''' for n in ('Nicolás', 'Jorge', 'Andreas'))
    body = head('nosotros.html', 'Nosotros · Estorkia, consultoría de subvenciones en Vitoria-Gasteiz', 'Somos tres consultores de subvenciones en Vitoria-Gasteiz. Juntos realizamos todo el trabajo, de principio a fin: la persona que te atiende conoce tu caso entero.', ld)
    body += header('nosotros.html') + '<main id="main">' + page_hero('nosotros.html', 'Nosotros', 'Nosotros', 'Somos Estorkia, consultoría de subvenciones en Vitoria-Gasteiz', 'Un equipo pequeño que tiende puentes entre las pymes y las ayudas públicas.') + f'''
<section aria-labelledby="name-title">
  <div class="wrap" style="display:grid;gap:36px">
    <div class="head" style="margin:0"><span class="eyebrow">El nombre</span><h2 class="h2" id="name-title">Un puente y una cigüeña</h2><p class="lead">Zubi es «puente» en euskera. Stork es «cigüeña» en inglés. La cigüeña vuelve cada año a Salburua y a los campanarios de Álava, y en todas partes trae buenas noticias.</p></div>
    <p class="equation" aria-label="Zubi más stork es igual a Estorkia"><span class="part" style="--d:0"><small>Puente, en euskera</small>zubi</span><span class="op" style="--d:1">+</span><span class="part" style="--d:2"><small>Cigüeña, en inglés</small>stork</span><span class="op" style="--d:3">=</span><span class="part" style="--d:4"><small>Como se pronuncia</small><img src="assets/img/estorkia.svg" alt="estorkia" width="260" height="130" style="height:1.9em;width:auto;margin-top:-.2em"></span></p>
  </div>
</section>
<section class="surface" aria-labelledby="team-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Equipo</span><h2 class="h2" id="team-title">Tres personas detrás de tu expediente</h2><p class="lead">Juntos realizamos todo el trabajo, de principio a fin. Quien te atiende conoce tu caso entero.</p></div>
    <div class="grid-3">{team}</div>
  </div>
</section>
<section aria-labelledby="how-we-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Cómo somos</span><h2 class="h2" id="how-we-title">Tres cosas que no cambian</h2></div>
    <div class="grid-3">
      <div class="card">{icon('digital')}<h3 class="h3">Lenguaje claro</h3><p class="muted">Te explicamos cada paso sin jerga administrativa. Si una ayuda no tiene sentido para ti, te lo decimos.</p></div>
      <div class="card">{icon('inversion')}<h3 class="h3">Hasta el cobro</h3><p class="muted">No te dejamos con la solicitud presentada: hacemos la justificación hasta que el dinero llega.</p></div>
      <div class="card">{icon('empleo')}<h3 class="h3">Pagas si cobras</h3><p class="muted">300 € al empezar, reembolsables si no se concede, y un porcentaje solo de lo que llega.</p></div>
    </div>
  </div>
</section>
''' + close_band() + '</main>' + footer()
    write('nosotros.html', body)

def preguntas():
    ld = jsonld(ORG, crumbs_ld('preguntas.html', 'Preguntas frecuentes'), faq_ld(FAQ))
    faqs = ''.join(f'<details{" open" if i == 0 else ""}><summary>{q}</summary><p class="a">{a}</p></details>' for i, (q, a) in enumerate(FAQ))
    body = head('preguntas.html', 'Preguntas frecuentes sobre subvenciones · Estorkia', 'Cuánto cuesta, qué pasa si no se concede, cuándo pedir la ayuda, qué es la justificación: respuestas claras sobre subvenciones para pymes.', ld)
    body += header('preguntas.html') + '<main id="main">' + page_hero('preguntas.html', 'Preguntas frecuentes', 'Preguntas frecuentes', 'Lo que suelen preguntarnos', '¿Tienes otra duda? Reserva una llamada y te respondemos sin compromiso.') + f'''
<section aria-labelledby="faq-title">
  <div class="wrap" style="max-width:860px">
    <h2 class="sr-only" id="faq-title">Preguntas y respuestas</h2>
    <div class="faq">{faqs}</div>
  </div>
</section>
''' + close_band('¿No está tu pregunta?', 'Reserva una llamada y te la respondemos. Revisamos tu caso sin coste.') + '</main>' + footer()
    write('preguntas.html', body)

def contacto():
    ld = jsonld(ORG, crumbs_ld('contacto.html', 'Contacto'), {'@type': 'ContactPage', 'name': 'Reservar una llamada · Estorkia', 'about': {'@id': SITE + '/#estorkia'}})
    days = [('lun', 'Lunes'), ('mar', 'Martes'), ('mie', 'Miércoles'), ('jue', 'Jueves'), ('vie', 'Viernes')]
    hours = [('manana', 'Mañana, 9–14 h'), ('tarde', 'Tarde, 15–18 h')]
    chip = lambda name, k, v, on: f'<button type="button" class="chip" data-choose="{name}:{k}" aria-pressed="{str(on).lower()}">{v}</button>'
    opts_obj = ''.join(f'<option value="{n}">{n}</option>' for k, n, *_ in AIDS) + '<option value="Aún no lo sé">Aún no lo sé</option>'
    body = head('contacto.html', 'Reservar una llamada · Estorkia, subvenciones para pymes', 'Déjanos tus datos y la franja que te viene bien: te llamamos nosotros, revisamos tu caso sin coste y te decimos qué ayudas encajan.', ld)
    body += header('contacto.html') + '<main id="main">' + page_hero('contacto.html', 'Contacto', 'Contacto', 'Reserva una llamada y te llamamos nosotros', 'Revisamos tu caso sin coste y te decimos qué ayudas encajan. Si te convence, te enviamos la propuesta.') + f'''
<section aria-labelledby="form-title">
  <div class="wrap contact-grid">
    <div style="display:grid;gap:24px;align-content:start">
      <h2 class="h3" id="next-title">Qué pasa después</h2>
      <ol class="next-steps" aria-labelledby="next-title">
        <li><span>Te llamamos en la franja que elijas.</span></li>
        <li><span>Te enviamos la propuesta con las ayudas que encajan, importes orientativos y plazos.</span></li>
        <li><span>Si te convence, la aceptas y empezamos.</span></li>
      </ol>
      <div class="card"><span class="eyebrow">O escríbenos</span><a class="link" href="mailto:{EMAIL}" style="font-size:1.15rem">{EMAIL}</a><p class="small muted">Vitoria-Gasteiz · Pymes de Álava, Bizkaia y Gipuzkoa</p></div>
    </div>
    <form class="form" name="llamada" method="POST" action="/" data-netlify="true" netlify-honeypot="bot-field" data-validate novalidate aria-labelledby="form-title">
      <input type="hidden" name="form-name" value="llamada">
      <p hidden><label>No rellenes este campo <input name="bot-field"></label></p>
      <h2 class="h3" id="form-title">Tus datos</h2>
      <div class="row-2">
        <label class="field"><span>Nombre y apellidos</span><input name="nombre" required autocomplete="name"><span class="err">Escribe tu nombre.</span></label>
        <label class="field"><span>Empresa</span><input name="empresa" required autocomplete="organization"><span class="err">Escribe el nombre de tu empresa.</span></label>
      </div>
      <div class="row-2">
        <label class="field"><span>Email</span><input type="email" name="email" required autocomplete="email" inputmode="email"><span class="err">Escribe un email válido.</span></label>
        <label class="field"><span>Teléfono</span><input type="tel" name="telefono" required autocomplete="tel" inputmode="tel" pattern="[0-9 +()-]{{9,}}"><span class="err">Escribe un teléfono para llamarte.</span></label>
      </div>
      <div class="row-2">
        <label class="field"><span>Territorio</span><select name="territorio" required><option value="">Elige uno</option><option>Álava</option><option>Bizkaia</option><option>Gipuzkoa</option></select><span class="err">Elige un territorio.</span></label>
        <label class="field"><span>Quiero financiar</span><select name="objetivo"><option value="">Elige uno</option>{opts_obj}</select></label>
      </div>
      <div class="field"><span id="dia-l">Día que prefieres</span><input type="hidden" name="dia" value="Martes"><div class="presets" role="group" aria-labelledby="dia-l">{''.join(chip('dia', v, v, v == 'Martes') for k, v in days)}</div></div>
      <div class="field"><span id="franja-l">Franja</span><input type="hidden" name="franja" value="Mañana, 9–14 h"><div class="presets" role="group" aria-labelledby="franja-l">{''.join(chip('franja', v, v, k == 'manana') for k, v in hours)}</div></div>
      <label class="field"><span>Cuéntanos tu proyecto (opcional)</span><textarea name="mensaje" rows="4"></textarea></label>
      <label class="consent"><input type="checkbox" name="privacidad" required><span>Acepto que Estorkia use estos datos para llamarme sobre mi consulta. <span class="err" style="color:var(--danger);font-weight:700">Marca la casilla para continuar.</span></span></label>
      <button class="btn btn-primary" type="submit" style="justify-self:start">Reservar llamada {ARROW}</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </div>
</section>
</main>''' + footer()
    write('contacto.html', body)

def gracias():
    body = head('gracias.html', 'Solicitud recibida · Estorkia', 'Hemos recibido tu solicitud de llamada. Te llamamos en la franja que elegiste.', '').replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"')
    body += header('') + f'''<main id="main"><section class="screen"><div class="wrap" data-enter style="display:grid;gap:22px;justify-items:start;max-width:760px">
<img src="assets/img/sello.svg" alt="" width="120" height="120" class="seal" style="--d:0;width:120px">
<span class="eyebrow" style="--d:1">Solicitud recibida</span><h1 class="h1" style="--d:2">Gracias. Te llamamos en la franja que elegiste.</h1>
<p class="lead" style="--d:3">Mientras tanto, puedes ver qué ayudas suelen encajar con proyectos como el tuyo.</p>
<div class="actions" style="--d:4"><a class="btn btn-primary" href="ayudas.html">Ver tipos de ayuda {ARROW}</a><a class="btn btn-ghost" href="index.html">Volver al inicio</a></div></div></section></main>''' + footer()
    write('gracias.html', body)

def notfound():
    body = head('404.html', 'Página no encontrada · Estorkia', 'Esta página no existe. Vuelve al inicio o reserva una llamada.', '').replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"')
    body += header('') + f'''<main id="main"><section class="screen"><div class="wrap" data-enter style="display:grid;gap:22px;justify-items:start;max-width:760px">
<span class="eyebrow" style="--d:0">Error 404</span><h1 class="h1" style="--d:1">Esta página se ha ido volando.</h1>
<p class="lead" style="--d:2">Puede que el enlace esté mal o que la hayamos movido.</p>
<div class="actions" style="--d:3"><a class="btn btn-primary" href="index.html">Volver al inicio {ARROW}</a><a class="btn btn-ghost" href="contacto.html">Reservar llamada</a></div></div></section></main>''' + footer()
    write('404.html', body)

def extras():
    pages = ['', 'como-trabajamos.html', 'ayudas.html', 'tarifas.html', 'nosotros.html', 'preguntas.html', 'contacto.html'] + [f'subvenciones-{k}.html' for k in TERRITORIES]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE}/{p}</loc></url>\n' for p in pages) + '</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /gracias.html\n\nSitemap: {SITE}/sitemap.xml\n')
    write('_headers', '/assets/*\n  Cache-Control: public, max-age=3600\n/*.html\n  Cache-Control: public, max-age=0, must-revalidate\n')

import shutil
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT / 'static', OUT)
home(); como(); ayudas(); tarifas(); nosotros(); preguntas(); contacto(); gracias(); notfound(); extras()
for k in TERRITORIES: territory(k)
print('built', sorted(p.name for p in OUT.iterdir()))
