#!/usr/bin/env python3
"""Reglas de contenido: sin testimonios inventados, textos de escenas definidos y nada prohibido en el texto visible.
Uso: python3 src/test-contenido.py  (genera public/ antes de comprobar)"""
import pathlib, re, subprocess, sys
from html.parser import HTMLParser

SRC = pathlib.Path(__file__).resolve().parent
PUBLIC = SRC.parent / 'public'
sys.path.insert(0, str(SRC))
import content  # noqa: E402

PROHIBIDO = re.compile(r'\d+\s?%|€|\beuros?\b|honorario|precio|tarifa|\bIA\b|inteligencia artificial|automatiz', re.I)


class _Texto(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.partes = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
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
