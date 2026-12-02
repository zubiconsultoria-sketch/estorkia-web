#!/usr/bin/env python3
"""Genera la web de Estorkia en public/: copia static/, une el CSS en assets/site.css y escribe cada página en su carpeta.
Uso: python3 src/build.py"""
import pathlib, shutil, sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
OUT = ROOT / 'public'
sys.path.insert(0, str(SRC))

import pages  # noqa: E402

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT / 'static', OUT)
import re


def minify_css(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    css = re.sub(r'\s+', ' ', css)
    css = re.sub(r'\s*([{};,>])\s*', r'\1', css)
    return css.replace(';}', '}').strip()


CSS_ORDER = ('tokens', 'base', 'componentes', 'motion', 'escenas', 'paginas')


def bundle_css(dir):
    """Une los CSS de `dir` en el orden de CSS_ORDER, los minifica, escribe site.css junto a `dir`
    (public/assets/site.css) y borra `dir`. Devuelve el CSS ya minificado."""
    dir = pathlib.Path(dir)
    css = minify_css('\n'.join((dir / f'{n}.css').read_text(encoding='utf-8') for n in CSS_ORDER))
    (dir.parent / 'site.css').write_text(css, encoding='utf-8')
    shutil.rmtree(dir)
    return css


bundle_css(OUT / 'assets' / 'css')
written = []
for make in pages.ALL:
    for rel, html in make().items():
        f = OUT / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(html, encoding='utf-8')
        written.append(rel)
for extra in getattr(pages, 'EXTRAS', []):
    for rel, text in extra().items():
        (OUT / rel).write_text(text, encoding='utf-8')
        written.append(rel)
print(f'{len(written)} archivos generados en public/:')
for w in sorted(written):
    print('  ', w)
