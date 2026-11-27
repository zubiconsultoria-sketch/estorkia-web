#!/usr/bin/env python3
"""Genera la web de Estorkia en public/: copia static/ y escribe cada página en su carpeta.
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


css = OUT / 'assets' / 'site.css'
css.write_text(minify_css(css.read_text()), encoding='utf-8')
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
