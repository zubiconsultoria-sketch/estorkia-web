#!/usr/bin/env python3
"""Genera la web de Estorkia en public/: copia static/, une el CSS en assets/site.css y escribe cada página en su carpeta.
Uso: python3 src/build.py"""
import hashlib, pathlib, re, shutil, sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
OUT = ROOT / 'public'
sys.path.insert(0, str(SRC))

import pages  # noqa: E402

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT / 'static', OUT)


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

IMPORT = re.compile(r"""(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}/[^'"?]+)\2""")


def version_imports(js_dir):
    """Añade ?v=<sha1[:8]> a cada import relativo de los JS de js_dir (estático o dinámico con ruta literal).
    Se procesan primero las hojas: la huella de un módulo incluye las de sus imports, así que un cambio en
    una hoja cambia también a quienes la importan y el navegador no mezcla módulos viejos y nuevos."""
    js_dir = pathlib.Path(js_dir)
    done, busy = {}, set()

    def visit(f):
        if f in done:
            return done[f]
        if f in busy:  # ciclo (import dinámico hacia atrás): huella del contenido sin reescribir
            return hashlib.sha1(f.read_bytes()).hexdigest()[:8]
        busy.add(f)

        def sub(m):
            dep = (f.parent / m.group(3)).resolve()
            return f"{m.group(1)}{m.group(2)}{m.group(3)}?v={visit(dep)}{m.group(2)}" if dep.is_file() else m.group(0)
        f.write_text(IMPORT.sub(sub, f.read_text(encoding='utf-8')), encoding='utf-8')
        busy.discard(f)
        done[f] = hashlib.sha1(f.read_bytes()).hexdigest()[:8]
        return done[f]

    for f in sorted(js_dir.rglob('*.js')):
        visit(f.resolve())


version_imports(OUT / 'assets' / 'js')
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
