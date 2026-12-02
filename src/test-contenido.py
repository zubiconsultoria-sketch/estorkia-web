#!/usr/bin/env python3
"""Reglas de contenido: sin testimonios inventados, textos de escenas definidos y nada prohibido en el texto visible.
Uso: python3 src/test-contenido.py  (genera public/ antes de comprobar)"""
import json, pathlib, re, subprocess, sys
from html.parser import HTMLParser

SRC = pathlib.Path(__file__).resolve().parent
PUBLIC = SRC.parent / 'public'
sys.path.insert(0, str(SRC))
import content  # noqa: E402

PROHIBIDO = re.compile(r'\d+\s?%|€|\beuros?\b|honorario|precio|tarifa|\bIA\b|inteligencia artificial|automatiz', re.I)


def _cadenas(valor, clave=''):
    """Cadenas de un JSON-LD, sin URLs ni claves técnicas (@type, @id, url...)."""
    if isinstance(valor, dict):
        for k, v in valor.items():
            if not k.startswith('@') and k not in ('url', 'sameAs', 'logo', 'image', 'telephone', 'email'):
                yield from _cadenas(v, k)
    elif isinstance(valor, list):
        for v in valor:
            yield from _cadenas(v, clave)
    elif isinstance(valor, str) and not re.match(r'^(https?:|/|mailto:|tel:)', valor):
        yield valor


class _Texto(HTMLParser):
    """Texto visible, más lo que se ve fuera de la página: meta description/og/twitter, alt, aria-label, title y JSON-LD."""
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.ld = False
        self.ld_buf = []
        self.partes = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('script', 'style'):
            self.skip += 1
            self.ld = tag == 'script' and a.get('type') == 'application/ld+json'
            self.ld_buf = []
        if tag == 'meta':
            nombre = (a.get('name') or a.get('property') or '').lower()
            if nombre == 'description' or nombre.startswith(('og:', 'twitter:')):
                if not re.match(r'^(https?:|/)', a.get('content') or '') and nombre not in ('og:type', 'twitter:card'):
                    self.partes.append(a.get('content') or '')
        for k in ('alt', 'aria-label', 'title'):
            if a.get(k):
                self.partes.append(a[k])

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.skip:
            self.skip -= 1
            if self.ld:
                try:
                    self.partes.extend(_cadenas(json.loads(''.join(self.ld_buf))))
                except ValueError:
                    self.partes.append('JSON-LD ilegible')
                self.ld = False

    def handle_data(self, data):
        if self.ld:
            self.ld_buf.append(data)
        elif not self.skip:
            self.partes.append(data)


def texto_visible(path):
    p = _Texto()
    p.feed(pathlib.Path(path).read_text(encoding='utf-8'))
    return ' '.join(p.partes)


fallos = []


def check(nombre, cond, detalle=''):
    if cond:
        print(f'ok   {nombre}')
    else:
        print(f'FAIL {nombre} {detalle}')
        fallos.append(nombre)


check('sin QUOTES', not hasattr(content, 'QUOTES'))
esc = getattr(content, 'ESCENAS', {})
check('ESCENAS tiene rio, puente y de_aqui', set(esc) >= {'rio', 'puente', 'de_aqui'})
check('cada escena lleva h2 y texto', all(isinstance(esc.get(k, {}).get('h2'), str) and isinstance(esc.get(k, {}).get('texto'), str) for k in ('rio', 'puente', 'de_aqui')))
check('puente tiene 4 pasos', len(esc.get('puente', {}).get('pasos', [])) == 4)
check('TIPOS_H2 definido', isinstance(getattr(content, 'TIPOS_H2', None), str))

subprocess.run([sys.executable, str(SRC / 'build.py')], check=True, stdout=subprocess.DEVNULL)
paginas = sorted(PUBLIC.rglob('*.html'))
check('hay páginas generadas', bool(paginas))
for f in paginas:
    m = PROHIBIDO.search(texto_visible(f))
    check(f'sin palabras prohibidas: {f.relative_to(PUBLIC)}', not m, f'-> {m.group(0)!r}' if m else '')

sys.exit(1 if fallos else 0)
