"""Estorkia · páginas. Cada página tiene su carpeta y su HTML con el texto ya escrito."""
import json
import ilustraciones as il
from content import (SITE, CITY, EMAIL, CALL_DAYS, CALL_SLOTS, GUARANTEE, STEPS, TYPES, TERRITORIES, TEAM, FAQ,
                     QUIZ, PLAN_TO_TYPE, QUIZ_ORIENTATION, QUIZ_STARTED)
from layout import (social_links, bridge_rule, Ctx, E, ARROW, icon, marker, stand_stork, FLY, org, jsonld, crumbs_ld, faq_ld,
                    head, header, footer, page_hero, cta_band)


def type_cards(c, exclude=None):
    return '<div class="grid-types">' + ''.join(
        f'''<a class="card" href="{c.href(f"tipos-de-ayuda/{t['slug']}/")}">{icon(t['icon'])}<h3 class="h3">{t['name']}</h3><p class="muted">{t['short']}</p><span class="go">Qué financia {ARROW}</span></a>'''
        for t in TYPES if t['slug'] != exclude) + '</div>'


def faq_html(items, open_first=True):
    return '<div class="faq">' + ''.join(
        f'<details{" open" if open_first and i == 0 else ""}><summary>{q}</summary><p class="a">{a}</p></details>' for i, (q, a) in enumerate(items)) + '</div>'


def guarantee_words():
    words = GUARANTEE.split(' ')
    marks = {'no', 'te', 'cuesta', 'nada.'}
    return ' '.join(f'<span class="mark">{w}</span>' if i >= 4 and w in marks else w for i, w in enumerate(words))


# ── test «¿Qué ayudas encajan con tu empresa?» ───────────────────────────
def quiz(c):
    """Cinco preguntas de una en una. El HTML lleva todo el texto; el JS las muestra de una en una."""
    a = c.href
    steps = []
    for n, q in enumerate(QUIZ):
        kind = 'checkbox' if q['multi'] else 'radio'
        opts = ''.join(f'<label class="opt opt-{kind}"><input type="{kind}" name="{q["id"]}" value="{v}"><span>{label}</span></label>' for v, label in q['options'])
        hint = f'<p class="quiz-hint" id="hint-{q["id"]}">{q["hint"]}</p>' if q.get('hint') else ''
        described = f'hint-{q["id"]} err-{q["id"]}' if q.get('hint') else f'err-{q["id"]}'
        steps.append(f'''<fieldset class="quiz-step" data-step="{n}" aria-describedby="{described}"{' hidden' if n else ''}>
        <legend class="quiz-q" tabindex="-1"><span class="quiz-n">{n + 1:02d}</span>{q['q']}</legend>{hint}
        <div class="quiz-options{' quiz-options-multi' if q['multi'] else ''}">{opts}</div>
        <p class="quiz-err" id="err-{q['id']}" role="alert" hidden>{'Elige al menos una opción para seguir.' if q['multi'] else 'Elige una opción para seguir.'}</p>
      </fieldset>''')
    total = len(QUIZ)
    html = f'''<div class="finder-panel quiz">
      <noscript><p class="quiz-noscript">Para hacer el test necesitas tener JavaScript activado. También puedes <a class="link" href="{a('contacto/')}">pedir tu estudio de ayudas</a> directamente.</p></noscript>
      <form class="quiz-form" novalidate aria-labelledby="finder-title">
        <div class="quiz-top"><p class="quiz-count" id="quiz-count" aria-live="polite">Pregunta 1 de {total}</p>
          <div class="quiz-bar" role="progressbar" aria-labelledby="quiz-count" aria-valuemin="0" aria-valuemax="{total}" aria-valuenow="1"><span style="--p:{100 / total:.0f}%"></span></div></div>
        {''.join(steps)}
        <div class="quiz-nav"><button type="button" class="btn btn-ghost" data-back hidden><span aria-hidden="true">←</span> Atrás</button><button type="submit" class="btn btn-primary" data-next>Siguiente</button></div>
      </form>
      <div class="result quiz-result" hidden tabindex="-1" aria-labelledby="quiz-res-title">
        <p class="k">Tu orientación</p>
        <h3 class="h3" id="quiz-res-title">Estas ayudas podrían encajar con tu empresa</h3>
        <ul class="quiz-types" data-r="list"></ul>
        <p class="quiz-extra" data-r="extra" hidden></p>
        <p class="quiz-orient">{QUIZ_ORIENTATION}</p>
        <div class="actions"><a class="btn btn-primary" data-r="cta" href="{a('contacto/')}">Pide tu estudio de ayudas {ARROW}</a><button type="button" class="btn btn-ghost" data-restart>Repetir el test</button></div>
      </div>
    </div>'''
    data = {
        'types': {t['slug']: {'name': t['name'], 'result': t['result'], 'url': a(f"tipos-de-ayuda/{t['slug']}/")} for t in TYPES},
        'order': [t['slug'] for t in TYPES],
        'planToType': PLAN_TO_TYPE,
        'questions': {q['id']: {'q': q['q'], 'labels': dict(q['options'])} for q in QUIZ},
        'contact': a('contacto/'),
        'started': QUIZ_STARTED,
    }
    return html, data


# ── portada ───────────────────────────────────────────────────────────────
def hero_escena():
    """E0 + E1: la orilla de la empresa con el río y la cigüeña con el sobre en la punta del muelle (lienzo 1440 × 720,
    encuadre xMinYMid). Lleva las dos cigüeñas en el mismo sitio: la posada (.stork-stand, la que se ve sin motor) y la
    que vuela (.stork-fly, solo se pinta con html.with-splash, para la llegada de la intro, o con html.motion-on, para
    el despegue de scenes/hero.js). .hero-suelo se mueve con la capa cercana de la orilla (data-depth="1") y lleva un
    zócalo marino que tapa el hueco que deja el muro al subir."""
    suelo = (f'<g class="hero-suelo"><rect x="0" y="716" width="400" height="110" fill="{il.NAVY}"/>'
             f'<g transform="translate(420 376) scale(2)">{il.stork_stand("sobre")}</g>'
             f'<g transform="translate(470 456) scale(2)">{il.stork_fly("sobre")}</g></g>')
    # Encuadre más cerrado que el lienzo entero (sin la franja alta de cielo) para que la cigüeña mande
    return il.escena('hero-art', il.rio(), il.orilla('empresa'), suelo, viewbox='0 120 880 600', par='xMinYMid slice')


def home():
    c = Ctx('')
    a = c.href
    quiz_html, quiz_data = quiz(c)
    steps = ''.join(f'<li><span class="n" aria-hidden="true">{i+1}</span><span class="t">{n}</span></li>' for i, (n, *_ ) in enumerate(STEPS))
    team = ''.join(f'<li class="person"><span class="person-ini" aria-hidden="true">{n[0]}</span><div><h3 class="h3">{n}</h3><p class="role">Consultor de subvenciones</p></div></li>' for n in TEAM)
    ld = jsonld(org(), {'@type': 'WebSite', '@id': SITE + '/#web', 'url': SITE + '/', 'name': 'Estorkia', 'inLanguage': 'es', 'publisher': {'@id': SITE + '/#estorkia'}}, faq_ld(FAQ))
    body = head(c, 'Estorkia · Subvenciones para pymes en Álava, Bizkaia y Gipuzkoa',
                'Buscamos las subvenciones que encajan con tu proyecto, las pedimos por ti y hacemos la justificación hasta el cobro. Si no hay subvención, no te cuesta nada.', ld, splash=True)
    body += header(c, '') + f'''
<main id="main">
<section class="hero" data-scene="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-copy" data-enter>
      <img class="hero-logo" src="{a('assets/img/estorkia-subvenciones.svg')}" alt="Estorkia, consultoría de subvenciones" width="300" height="96" style="--d:0">
      <span class="eyebrow" style="--d:1">Consultoría de subvenciones · {CITY}</span>
      <h1 class="h1" id="hero-title" style="--d:2">Subvenciones para tu pyme, de la solicitud <span class="bridge-underline">al cobro.</span></h1>
      <p class="lead" style="--d:3">Buscamos las ayudas que encajan con tu proyecto, las pedimos por ti y hacemos la justificación hasta que el dinero llega a tu cuenta. Tú sigues con tu negocio.</p>
      <div class="actions" style="--d:4"><a class="btn btn-primary" href="{a('contacto/')}">Pide tu estudio de ayudas {ARROW}</a><a class="btn btn-ghost" href="{a('tipos-de-ayuda/')}">Ver tipos de ayuda</a></div>
      <p class="hero-fact" style="--d:5"><span class="tick" aria-hidden="true"></span>{GUARANTEE}</p>
    </div>
    <div class="hero-art">{hero_escena()}</div>
  </div>
</section>

<section class="surface" id="buscador" aria-labelledby="finder-title">
  <div class="wrap finder" data-finder>
    <script type="application/json">{json.dumps(quiz_data, ensure_ascii=False)}</script>
    <div class="head"><span class="eyebrow">Test · 60 segundos</span><h2 class="h2" id="finder-title">¿Qué ayudas encajan con tu empresa?</h2><p class="lead">Cinco preguntas y en un minuto ves qué tipos de ayuda podrían encajar contigo. Sin registrarte y sin cookies.</p><a class="link" href="{a('tipos-de-ayuda/')}">Ver todos los tipos de ayuda {ARROW}</a></div>
    {quiz_html}
  </div>
</section>

<section class="deep promise" aria-labelledby="promise-title">
  <div class="wrap trust-head">
    <img class="seal" src="{a('assets/img/sello.svg')}" alt="Sello de Estorkia, consultoría de subvenciones" width="150" height="150" loading="lazy">
    <div class="head"><span class="eyebrow">Nuestra garantía</span><h2 class="statement" id="promise-title">{guarantee_words()}</h2>
      <p class="lead">Buscamos la ayuda, la pedimos por ti y hacemos la justificación. Si al final no se concede, no pagas nada.</p>
      <div class="actions"><a class="btn btn-primary" href="{a('contacto/')}">Pide tu estudio de ayudas {ARROW}</a><a class="link" href="{a('como-funciona/')}">Ver cómo funciona {ARROW}</a></div></div>
  </div>
</section>

<section aria-labelledby="how-title">
  <div class="wrap">
    <div class="head-row"><div class="head"><span class="eyebrow">Cómo trabajamos</span><h2 class="h2" id="how-title">Cuatro pasos, un solo equipo</h2><p class="lead">Nosotros hacemos el trabajo y tú sigues con tu negocio.</p></div><a class="link" href="{a('como-funciona/')}">Ver cómo funciona {ARROW}</a></div>
    <ol class="step-line">{steps}</ol>
  </div>
</section>
{bridge_rule()}

<section class="surface" aria-labelledby="team-title">
  <div class="wrap">
    <div class="head-row"><div class="head"><span class="eyebrow">Equipo</span><h2 class="h2" id="team-title">Tres personas detrás de tu expediente</h2><p class="lead">Juntos realizamos todo el trabajo, de principio a fin. Quien te atiende conoce tu caso entero.</p></div><a class="link" href="{a('contacto/')}">Reserva una llamada {ARROW}</a></div>
    <ul class="team">{team}</ul>
  </div>
</section>

<section aria-labelledby="faq-title">
  <div class="wrap narrow">
    <div class="head"><span class="eyebrow">Preguntas frecuentes</span><h2 class="h2" id="faq-title">Lo que suelen preguntarnos</h2><p class="lead">¿Tienes otra duda? <a class="link" href="{a('contacto/')}">Escríbenos {ARROW}</a></p></div>
    {faq_html(FAQ)}
  </div>
</section>
</main>
''' + footer(c)
    return {'index.html': body}


# ── tipos de ayuda ────────────────────────────────────────────────────────
def types_hub():
    c = Ctx('tipos-de-ayuda/')
    services = [{'@type': 'Service', 'name': t['h1'], 'serviceType': 'Gestión de subvenciones', 'url': f"{SITE}/tipos-de-ayuda/{t['slug']}/",
                 'description': t['lead'], 'provider': {'@id': SITE + '/#estorkia'}} for t in TYPES]
    ld = jsonld(org(), crumbs_ld([('tipos-de-ayuda/', 'Tipos de ayuda')]), *services)
    body = head(c, 'Tipos de ayuda y subvenciones para pymes · Estorkia',
                'Inversión, contratación, digitalización, energía e innovación: qué financia cada tipo de subvención y cuándo conviene pedirla.', ld)
    body += header(c, 'tipos-de-ayuda/') + '<main id="main">' + page_hero(
        c, [('tipos-de-ayuda/', 'Tipos de ayuda')], 'Tipos de ayuda', 'Subvenciones para lo que tu empresa quiere hacer',
        'Trabajamos con cinco tipos de ayuda. Elige el tuyo y te contamos qué suele financiar y cuándo conviene pedirla.') + f'''
<section aria-labelledby="types-title">
  <div class="wrap">
    <h2 class="sr-only" id="types-title">Los cinco tipos de ayuda</h2>
    {type_cards(c)}
    <p class="note">Las condiciones exactas dependen de cada convocatoria. En el estudio te decimos cuáles encajan con tu caso.</p>
  </div>
</section>
{bridge_rule()}
''' + cta_band(c, '¿No sabes cuál encaja?') + '</main>' + footer(c)
    out = {'tipos-de-ayuda/index.html': body}
    for t in TYPES:
        out.update(type_page(t))
    return out


def type_page(t):
    route = f"tipos-de-ayuda/{t['slug']}/"
    c = Ctx(route)
    a = c.href
    ld = jsonld(org(), crumbs_ld([('tipos-de-ayuda/', 'Tipos de ayuda'), (route, t['name'])]),
                {'@type': 'Service', 'name': t['h1'], 'serviceType': 'Gestión de subvenciones', 'url': f'{SITE}/{route}', 'description': t['lead'],
                 'provider': {'@id': SITE + '/#estorkia'}, 'areaServed': ['Álava', 'Bizkaia', 'Gipuzkoa']})
    covers = ''.join(f'<li>{x}</li>' for x in t['covers'])
    need = ''.join(f'<li>{x}</li>' for x in t['need'])
    body = head(c, f"{t['h1']} · Estorkia", f"{t['h1']}: {t['short'][0].lower()}{t['short'][1:]} Te ayudamos a pedirla y a cobrarla.", ld)
    body += header(c, 'tipos-de-ayuda/') + '<main id="main">' + page_hero(
        c, [('tipos-de-ayuda/', 'Tipos de ayuda'), (route, t['name'])], f"Tipos de ayuda · {t['name']}", t['h1'], t['lead'],
        f'<a class="btn btn-primary" href="{a("contacto/")}">Pide tu estudio de ayudas {ARROW}</a>') + f'''
<section aria-labelledby="covers-title">
  <div class="wrap split">
    <div class="head">{icon(t['icon'], ' icon-lg')}<h2 class="h2" id="covers-title">Qué se puede financiar</h2><p class="lead">Lo habitual en este tipo de ayuda. Cada convocatoria fija sus propias condiciones.</p></div>
    <ul class="checks card">{covers}</ul>
  </div>
</section>
<section class="surface" aria-labelledby="when-title">
  <div class="wrap grid-2">
    <div class="card"><span class="eyebrow">Cuándo pedirla</span><h2 class="h3" id="when-title">Antes de empezar, casi siempre</h2><p class="muted">{t['when']}</p></div>
    <div class="card"><span class="eyebrow">Lo que te pediremos</span><h2 class="h3">Para empezar el estudio</h2><ul class="checks">{need}</ul></div>
  </div>
  <div class="wrap"><p class="note">¿Cómo seguimos después? <a class="link" href="{a('como-funciona/')}">Ver cómo funciona {ARROW}</a></p></div>
</section>
{bridge_rule()}
<section aria-labelledby="other-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Más tipos de ayuda</span><h2 class="h2" id="other-title">Otras ayudas que gestionamos</h2></div>
    {type_cards(c, exclude=t['slug'])}
  </div>
</section>
''' + cta_band(c) + '</main>' + footer(c)
    return {f'{route}index.html': body}


# ── cómo funciona ─────────────────────────────────────────────────────────
def build_svg():
    ay = lambda x: 150 - 128 * (1 - ((x - 500) / 440) ** 2)
    arch = lambda a, b: f'M{a} {ay(a):.1f} ' + ' '.join(f'L{x} {ay(x):.1f}' for x in range(a, b + 1, 10))
    edges = [(60, 250), (250, 500), (500, 750), (750, 940)]
    segs = []
    for i, (a, b) in enumerate(edges):
        p = []
        if i == 0: p.append('<path class="bank" d="M0 156 H66 L54 232 H0 Z"/><rect class="pier" x="52" y="150" width="16" height="64" rx="3"/>')
        if i == 3: p.append('<path class="bank" d="M1000 156 H934 L946 232 H1000 Z"/><rect class="pier" x="932" y="150" width="16" height="64" rx="3"/>')
        if i in (1, 2): p.append(f'<rect class="pier" x="{(a+b)//2-6}" y="150" width="12" height="58" rx="3"/>')
        p += [f'<line class="hanger" style="--j:{j}" x1="{x}" x2="{x}" y1="{ay(x):.1f}" y2="150"/>' for j, x in enumerate([x for x in range(105, 900, 55) if a <= x < b])]
        p.append(f'<path class="deck" pathLength="1" d="M{0 if i == 0 else a} 150 H{1000 if i == 3 else b}"/>')
        p.append(f'<path class="arch" pathLength="1" d="{arch(a, b)}"/>')
        segs.append(f'<g class="seg">{"".join(p)}</g>')
    return f'''<svg viewBox="0 -44 1000 284" width="1000" height="284" aria-hidden="true">
  <path class="water" d="M0 222 {' '.join(['q 25 -6 50 0'] * 20)}"/><path class="ghost" d="{arch(60, 940)}"/><path class="ghost" d="M0 150 H1000"/>
  {''.join(segs)}
  <g class="goal"><circle cx="968" cy="126" r="17"/><path d="M960 126.5l6 6 11-12"/></g>
  <g class="flier is-off"><g transform="scale(1.15)">{FLY}</g></g>
</svg>'''


def how():
    c = Ctx('como-funciona/')
    a = c.href
    ld = jsonld(org(), crumbs_ld([('como-funciona/', 'Cómo funciona')]),
                {'@type': 'HowTo', 'name': 'Cómo conseguir una subvención con Estorkia', 'step': [{'@type': 'HowToStep', 'position': i + 1, 'name': n, 'text': d} for i, (n, d, _) in enumerate(STEPS)]})
    phase_btns = ''.join(f'<button type="button" class="phase-btn" data-phase="{i}" aria-pressed="false"><span class="k">Paso {i+1}</span><span class="t">{n}</span></button>' for i, (n, *_ ) in enumerate(STEPS))
    detail = ''.join(f'''<li class="step-card" id="paso-{i+1}"><span class="n" aria-hidden="true">{i+1}</span><div><h3 class="h3">{n}</h3><p>{d}</p><p class="you"><b>Tú</b> {you}</p></div></li>''' for i, (n, d, you) in enumerate(STEPS))
    body = head(c, 'Cómo funciona · Estorkia, subvenciones para pymes',
                'Estudio, solicitud, justificación y cobro: así conseguimos tu subvención, con un solo equipo de principio a fin. Si no hay subvención, no te cuesta nada.', ld)
    body += header(c, 'como-funciona/') + '<main id="main">' + page_hero(
        c, [('como-funciona/', 'Cómo funciona')], 'Cómo funciona', 'Del estudio al cobro de tu subvención, en cuatro pasos',
        'Tendemos el puente entre tu empresa y las ayudas: nosotros hacemos el trabajo y tú sigues con tu negocio.',
        f'<a class="btn btn-primary" href="{a("contacto/")}">Pide tu estudio de ayudas {ARROW}</a>') + f'''
<section aria-labelledby="steps-title">
  <div class="wrap">
    <div class="head"><span class="eyebrow">Los cuatro pasos</span><h2 class="h2" id="steps-title">Qué hacemos nosotros y qué haces tú</h2></div>
    <div class="build" data-build>{build_svg()}
      <div class="build-labels"><span>Tu empresa</span><span>Ayuda cobrada</span></div>
      <div class="phase-list" role="group" aria-label="Ver un paso en el puente">{phase_btns}</div>
    </div>
    <ol class="steps-detail">{detail}</ol>
  </div>
</section>
{bridge_rule()}
<section class="surface" aria-labelledby="need-title">
  <div class="wrap split">
    <div class="head"><span class="eyebrow">Lo que necesitamos</span><h2 class="h2" id="need-title">Lo que te pediremos, sin sorpresas</h2><p class="lead">Poco y en el momento justo. La memoria, los formularios y la justificación los preparamos nosotros.</p></div>
    <ul class="checks card">
      <li>Los datos básicos de tu empresa.</li>
      <li>Qué quieres hacer, cuánto cuesta y cuándo quieres empezar.</li>
      <li>Los presupuestos de los proveedores.</li>
      <li>Tu autorización para presentar la solicitud en tu nombre.</li>
      <li>Al final, las facturas y los justificantes de pago.</li>
    </ul>
  </div>
</section>
<section class="deep" aria-labelledby="g-title">
  <div class="wrap trust-head">
    <img class="seal" src="{a('assets/img/sello.svg')}" alt="Sello de Estorkia, consultoría de subvenciones" width="150" height="150" loading="lazy">
    <div class="head"><span class="eyebrow">Nuestra garantía</span><h2 class="statement" id="g-title">{guarantee_words()}</h2><a class="btn btn-primary" href="{a('contacto/')}">Pide tu estudio de ayudas {ARROW}</a></div>
  </div>
</section>
</main>''' + footer(c)
    return {'como-funciona/index.html': body}


# ── contacto ──────────────────────────────────────────────────────────────
def contact():
    c = Ctx('contacto/')
    a = c.href
    ld = jsonld(org(), crumbs_ld([('contacto/', 'Contacto')]), {'@type': 'ContactPage', 'name': 'Contacto · Estorkia', 'about': {'@id': SITE + '/#estorkia'}})
    radios = lambda name, opts: ''.join(f'<label class="opt opt-radio"><input type="radio" name="{name}" value="{o}"{" checked" if i == 0 else ""}><span>{o}</span></label>' for i, o in enumerate(opts))
    mail = f'<a class="link" href="mailto:{EMAIL}">{EMAIL}</a>' if EMAIL else marker('EMAIL')
    types = ''.join(f'<option>{t["name"]}</option>' for t in TYPES) + '<option>Aún no lo sé</option>'
    body = head(c, 'Contacto · Pide tu estudio de ayudas · Estorkia',
                f'Pide tu estudio de ayudas sin compromiso: elige cuándo te viene bien y te llamamos nosotros. Pymes de Álava, Bizkaia y Gipuzkoa.', ld)
    body += header(c, 'contacto/') + '<main id="main">' + page_hero(
        c, [('contacto/', 'Contacto')], 'Contacto', 'Pide tu estudio de ayudas',
        'Elige cuándo te viene bien y te llamamos nosotros. Revisamos tu caso sin compromiso y te decimos qué subvenciones encajan con tu proyecto.') + f'''
<section aria-labelledby="form-title">
  <div class="wrap contact-grid">
    <form class="form" name="estudio" method="POST" action="{a('api/contacto')}" data-validate data-success="{a('gracias/')}" novalidate aria-labelledby="form-title">
      <p hidden><label>No rellenes este campo <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
      <h2 class="h3" id="form-title">Reserva tu llamada</h2>
      <p class="form-prefill" role="status" hidden>Hemos añadido tus respuestas del test al mensaje. Revísalo y completa tus datos.</p>
      <div class="row-2">
        <div class="field"><label for="f-nombre">Nombre y apellidos</label><input id="f-nombre" name="nombre" required autocomplete="name" aria-describedby="e-nombre"><p class="err" id="e-nombre">Escribe tu nombre.</p></div>
        <div class="field"><label for="f-empresa">Empresa</label><input id="f-empresa" name="empresa" required autocomplete="organization" aria-describedby="e-empresa"><p class="err" id="e-empresa">Escribe el nombre de tu empresa.</p></div>
      </div>
      <div class="row-2">
        <div class="field"><label for="f-tel">Teléfono</label><input id="f-tel" type="tel" name="telefono" required autocomplete="tel" inputmode="tel" pattern="[0-9 +()\\-]{{9,}}" aria-describedby="e-tel"><p class="err" id="e-tel">Escribe un teléfono para llamarte.</p></div>
        <div class="field"><label for="f-email">Email</label><input id="f-email" type="email" name="email" required autocomplete="email" aria-describedby="e-email"><p class="err" id="e-email">Escribe un email válido.</p></div>
      </div>
      <div class="row-2">
        <div class="field"><label for="f-terr">Dónde está tu empresa</label><select id="f-terr" name="territorio" required aria-describedby="e-terr"><option value="">Elige una opción</option><option>Álava</option><option>Bizkaia</option><option>Gipuzkoa</option></select><p class="err" id="e-terr">Elige dónde está tu empresa.</p></div>
        <div class="field"><label for="f-tipo">Qué quieres financiar</label><select id="f-tipo" name="tipo"><option value="">Elige una opción</option>{types}</select></div>
      </div>
      <fieldset class="call-when"><legend>¿Cuándo te llamamos?</legend>
        <p class="call-label" id="l-dia">Día</p><div class="call-options" role="radiogroup" aria-labelledby="l-dia">{radios('dia', CALL_DAYS)}</div>
        <p class="call-label" id="l-franja">Franja</p><div class="call-options" role="radiogroup" aria-labelledby="l-franja">{radios('franja', CALL_SLOTS)}</div>
      </fieldset>
      <div class="field"><label for="f-msg">Cuéntanos tu proyecto (opcional)</label><textarea id="f-msg" name="mensaje" rows="4"></textarea></div>
      <div class="consent"><input id="f-ok" type="checkbox" name="privacidad" required aria-describedby="e-ok"><label for="f-ok">He leído la <a href="{a('privacidad/')}">política de privacidad</a> y acepto que Estorkia use estos datos para responder a mi consulta.</label><p class="err" id="e-ok">Marca la casilla para continuar.</p></div>
      <button class="btn btn-primary" type="submit">Reservar llamada {ARROW}</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
    <aside class="contact-side" aria-label="Cómo te atendemos">
      <div class="contact-item">{icon('phone')}<div><h2 class="h3">Te llamamos nosotros</h2><p>Elige el día y la franja que mejor te vengan. Te llamamos para revisar tu caso, sin compromiso.</p></div></div>
      <div class="contact-item">{icon('mail')}<div><h2 class="h3">Email</h2><p>{mail}</p></div></div>
      <div class="contact-item">{icon('pin')}<div><h2 class="h3">Zona</h2><p>Estamos en {CITY}. Trabajamos con pymes de Álava, Bizkaia y Gipuzkoa, por videollamada o en tu empresa.</p></div></div>
    </aside>
  </div>
</section>
{bridge_rule()}
</main>''' + footer(c)
    return {'contacto/index.html': body}


def thanks():
    c = Ctx('gracias/')
    a = c.href
    body = head(c, 'Solicitud recibida · Estorkia', 'Hemos recibido tu solicitud. Te llamamos el día y en la franja que elegiste.', noindex=True)
    body += header(c) + f'''<main id="main"><section class="message"><div class="wrap" data-enter>
{stand_stork('mini-stork big', 72, 96)}
<span class="eyebrow" style="--d:1">Solicitud recibida</span><h1 class="h1" style="--d:2">Gracias. Te llamamos el día y en la franja que elegiste.</h1>
<p class="lead" style="--d:3">Mientras tanto, puedes ver qué suele financiar cada tipo de ayuda.</p>
<div class="actions" style="--d:4"><a class="btn btn-primary" href="{a('tipos-de-ayuda/')}">Ver tipos de ayuda {ARROW}</a><a class="btn btn-ghost" href="{a('')}">Volver al inicio</a></div></div></section></main>''' + footer(c)
    return {'gracias/index.html': body}


import legal  # noqa: E402
ALL = [home, types_hub, how, contact, thanks] + legal.ALL


# ── 404 y enlaces para la bio de redes ────────────────────────────────────
def not_found():
    c = Ctx('404.html', absolute=True)  # se sirve en cualquier ruta: enlaces desde la raíz
    a = c.href
    body = head(c, 'Página no encontrada · Estorkia', 'Esta página no existe. Vuelve al inicio o pide tu estudio de ayudas.', noindex=True)
    body += header(c) + f'''<main id="main"><section class="message"><div class="wrap" data-enter>
{stand_stork('mini-stork big', 72, 96)}
<span class="eyebrow" style="--d:1">Error 404</span><h1 class="h1" style="--d:2">Esta página no ha llegado a su destino.</h1>
<p class="lead" style="--d:3">Puede que el enlace esté mal o que la hayamos movido. Te llevamos de vuelta.</p>
<div class="actions" style="--d:4"><a class="btn btn-primary" href="{a('')}">Volver al inicio {ARROW}</a><a class="btn btn-ghost" href="{a('tipos-de-ayuda/')}">Ver tipos de ayuda</a></div></div></section></main>''' + footer(c)
    return {'404.html': body}


def links():
    c = Ctx('enlaces/')
    a = c.href
    body = head(c, 'Estorkia · Enlaces', 'Reserva una llamada, haz el test de 60 segundos o descubre qué subvenciones puede pedir tu pyme.', jsonld(org()))
    body += f'''<main id="main" class="links-page"><div class="links-card" data-enter>
  <a href="{a('')}" style="--d:0"><img src="{a('assets/img/estorkia-subvenciones.svg')}" alt="Estorkia, consultoría de subvenciones" width="300" height="96"></a>
  <h1 class="h3" style="--d:1">Tendemos el puente entre tu empresa y las ayudas.</h1>
  <nav class="biglinks" aria-label="Enlaces de Estorkia" style="--d:2">
    <a class="biglink primary" href="{a('contacto/')}">{icon("phone")}<span>Reserva una llamada: te llamamos nosotros</span></a>
    <a class="biglink" href="{a('')}#buscador">{icon("chat")}<span>¿Qué ayudas encajan con tu empresa? Test de 60 segundos</span></a>
    <a class="biglink" href="{a('tipos-de-ayuda/')}">{icon("inversion")}<span>Qué ayudas puede pedir tu empresa</span></a>
    <a class="biglink" href="{a('como-funciona/')}">{icon("idi")}<span>Cómo funciona</span></a>
    <a class="biglink" href="{a('')}">{icon("pin")}<span>Visita la web</span></a>
  </nav>
  {social_links('social social-lg')}
  <p class="small muted" style="--d:3">{GUARANTEE}</p>
  <p class="links-legal" style="--d:4"><a href="{a('aviso-legal/')}">Aviso legal</a> · <a href="{a('privacidad/')}">Privacidad</a> · <a href="{a('cookies/')}">Cookies</a></p>
</div></main>
</body>
</html>'''
    return {'enlaces/index.html': body}


ALL += [not_found, links]


# ── archivos para buscadores y redirecciones ───────────────────────────────
INDEXABLE = ['', 'tipos-de-ayuda/'] + [f"tipos-de-ayuda/{t['slug']}/" for t in TYPES] + ['como-funciona/', 'contacto/', 'enlaces/', 'aviso-legal/', 'privacidad/', 'cookies/']


def seo_files():
    import datetime
    today = datetime.date.today().isoformat()
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
        f'  <url><loc>{SITE}/{r}</loc><lastmod>{today}</lastmod></url>\n' for r in INDEXABLE) + '</urlset>\n'
    robots = f'User-agent: *\nAllow: /\nDisallow: /gracias/\n\nSitemap: {SITE}/sitemap.xml\n'
    # 301 desde las URLs de versiones anteriores
    old = {'/index.html': '/', '/ayudas.html': '/tipos-de-ayuda/', '/como-trabajamos.html': '/como-funciona/', '/tarifas.html': '/como-funciona/',
           '/nosotros.html': '/', '/preguntas.html': '/', '/contacto.html': '/contacto/', '/gracias.html': '/gracias/',
           '/subvenciones-alava.html': '/tipos-de-ayuda/', '/subvenciones-bizkaia.html': '/tipos-de-ayuda/', '/subvenciones-gipuzkoa.html': '/tipos-de-ayuda/'}
    # Solo rutas relativas: sirve igual en Netlify y en Cloudflare Pages. www → estorkia.com se hace en el panel del proveedor.
    redirects = ''.join(f'{a} {b} 301\n' for a, b in old.items())
    return {'sitemap.xml': sitemap, 'robots.txt': robots, '_redirects': redirects}


EXTRAS = [seo_files]


# ── muestras de ilustraciones (solo con build.py --muestras; noindex, fuera del sitemap y de los enlaces) ──
def muestras():
    import gzip
    c = Ctx('muestras/')
    kb = lambda svg: f'{len(gzip.compress(svg.encode("utf-8"), 9)) / 1024:.1f} KB gzip'
    sobre = f'<g transform="translate(441 407.6) scale(1.6)">{il.stork_stand("sobre")}</g>'
    moneda = f'<g transform="translate(1135 325.6) scale(1.6)">{il.stork_stand("moneda")}</g>'
    vuelo = f'<g transform="translate(720 150) scale(1.35)">{il.stork_fly("sobre")}</g>'
    grandes = [
        ('E1 · Hero: la orilla de la empresa, la cigüeña espera con el sobre', il.escena('m-hero', il.rio(), il.orilla('empresa'), sobre, par='xMinYMid slice')),
        ('E2-E3 · El viaje: río de papeles, puente por tramos y la cigüeña en la ruta', il.escena('m-viaje', il.rio(), il.orilla('empresa'), il.orilla('dinero'), il.puente_tramos(), il.papeles(10), vuelo)),
        ('E10 · Pie: la cigüeña se posa en la orilla del dinero con la moneda', il.escena('m-pie', il.rio(), il.orilla('dinero'), moneda, par='xMaxYMid slice')),
    ]
    # Encuadres de móvil (caja de 390 px, como la verán las escenas); la ruta va sin id para no repetirla en la página
    puente_movil = il.puente_tramos().replace(' id="ruta-cigüeña"', '')
    moviles = [
        ('E1 a 390 × 320 (38 vh) · xMinYMid slice', il.escena('m-hero-movil', il.rio(), il.orilla('empresa'), sobre, par='xMinYMid slice'), '390 / 320'),
        ('E2 a 390 × 240 · viewBox 380 330 680 390, meet', il.escena('m-rio-movil', il.rio(), il.orilla('empresa'), il.orilla('dinero'), il.papeles(6, defs=False),
                                                                    viewbox='380 330 680 390', par='xMidYMid meet'), '390 / 240'),
        ('E3 a 390 × 300 · viewBox 340 110 760 520, meet', il.escena('m-puente-movil', il.rio(), il.orilla('empresa'), il.orilla('dinero'), puente_movil, vuelo,
                                                                     viewbox='340 110 760 520', par='xMidYMid meet'), '390 / 300'),
        ('E10 a 390 × 320 · xMaxYMid slice', il.escena('m-pie-movil', il.rio(), il.orilla('dinero'), moneda, par='xMaxYMid slice'), '390 / 320'),
    ]
    sueltas = [
        ('Cigüeña en vuelo · sobre · ala arriba', il.escena('m-v1', il.stork_fly('sobre'), viewbox='-60 -70 140 105')),
        ('Cigüeña en vuelo · sobre · ala abajo', il.escena('m-v2', il.stork_fly('sobre', ala='abajo'), viewbox='-60 -70 140 105')),
        ('Cigüeña en vuelo · moneda', il.escena('m-v3', il.stork_fly('moneda'), viewbox='-60 -70 140 105')),
        ('Cigüeña posada · sobre', il.escena('m-p1', il.stork_stand('sobre'), viewbox='-28 -4 120 90')),
        ('Cigüeña posada · moneda', il.escena('m-p2', il.stork_stand('moneda'), viewbox='-28 -4 120 90')),
        ('Puente mini (page-hero interior)', il.puente_mini()),
    ]
    rejilla = ''.join(f'<use href="#papel-{m}-{v}" x="{12 + 84 * i}" y="{8 + 92 * j}" width="64" height="80"/>'
                      for j, v in enumerate('ab') for i, m in enumerate(('impreso', 'calendario', 'sello', 'factura', 'carpeta')))
    sueltas.append(('Papeles · 5 modelos × 2 variantes', f'<svg viewBox="0 0 436 192" aria-hidden="true" focusable="false">{rejilla}</svg>'))
    fig = lambda t, svg, cls: f'<figure class="muestra {cls}"><div class="muestra-lienzo">{svg}</div><figcaption><span class="eyebrow">{E(t)}</span><span class="muestra-peso">{kb(svg)}</span></figcaption></figure>'
    movil = lambda t, svg, ar: (f'<figure class="muestra movil"><div class="muestra-lienzo" style="aspect-ratio:{ar}">{svg}</div>'
                                f'<figcaption><span class="eyebrow">{E(t)}</span></figcaption></figure>')
    mapa = (f'<figure class="muestra"><div class="muestra-lienzo"><img src="{c.href("assets/img/ilustraciones/euskadi.svg")}" width="600" height="420" '
            f'alt="Mapa de Euskadi con Álava, Bizkaia y Gipuzkoa y Vitoria-Gasteiz marcada"></div><figcaption><span class="eyebrow">E7 · Mapa de Euskadi (archivo)</span></figcaption></figure>')
    body = head(c, 'Muestras de ilustraciones · Estorkia', 'Página interna para revisar las ilustraciones de marca.', noindex=True)
    body += header(c) + f'''<main id="main"><section class="muestras"><div class="wrap">
  <div class="head"><span class="eyebrow">Revisión interna</span><h1 class="h1">Ilustraciones de marca</h1>
  <p class="lead">Las piezas de <code>src/ilustraciones.py</code> tal como las usarán las escenas, sin movimiento.</p></div>
  <div class="muestras-grandes">{''.join(fig(t, s, 'grande') for t, s in grandes)}</div>
  <h2 class="h3 muestras-sub">Encuadres en móvil</h2>
  <div class="muestras-moviles">{''.join(movil(t, s, ar) for t, s, ar in moviles)}</div>
  <h2 class="h3 muestras-sub">Piezas sueltas</h2>
  <div class="muestras-rejilla">{''.join(fig(t, s, '') for t, s in sueltas)}{mapa}</div>
</div></section></main>''' + footer(c)
    return {'muestras/index.html': body}
