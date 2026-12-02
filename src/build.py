#!/usr/bin/env python3
"""Genera la web de Estorkia en public/: copia static/, une el CSS en assets/site.css y escribe cada página en su carpeta.
Uso: python3 src/build.py [--demo] [--muestras]
  --demo      añade la página /demo-movimiento/ y su escena (solo para src/test-movimiento.js; nunca se publica)
  --muestras  añade la página /muestras/ con las ilustraciones de marca (solo para revisarlas; nunca se publica)"""
import hashlib, pathlib, re, shutil, sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
OUT = ROOT / 'public'
sys.path.insert(0, str(SRC))

import pages  # noqa: E402

DEMO = '--demo' in sys.argv[1:]
MUESTRAS = '--muestras' in sys.argv[1:]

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
    found = {f.stem for f in dir.glob('*.css')}
    if found != set(CSS_ORDER):
        raise SystemExit(f'bundle_css: los CSS de {dir} no coinciden con CSS_ORDER (sobran {sorted(found - set(CSS_ORDER))}, faltan {sorted(set(CSS_ORDER) - found)})')
    css = minify_css('\n'.join((dir / f'{n}.css').read_text(encoding='utf-8') for n in CSS_ORDER))
    (dir.parent / 'site.css').write_text(css, encoding='utf-8')
    shutil.rmtree(dir)
    return css


bundle_css(OUT / 'assets' / 'css')


def scene_index(scenes_dir):
    """Escribe scenes/indice.js: nombre de escena → función con import() de ruta literal. main.js no hace
    import(`./scenes/${name}.js`) porque version_imports() no puede poner huella a una ruta construida en tiempo
    de ejecución; con el índice, cada escena se pide con su ?v= y el índice cambia de huella si cambia una escena."""
    scenes_dir = pathlib.Path(scenes_dir)
    scenes_dir.mkdir(parents=True, exist_ok=True)
    names = sorted(f.stem for f in scenes_dir.glob('*.js') if f.name != 'indice.js')
    for n in names:
        if not re.fullmatch(r'[a-z0-9-]+', n):
            raise SystemExit(f'scene_index: nombre de escena no válido: {n}')
    body = ''.join(f"  '{n}': () => import('./{n}.js'),\n" for n in names)
    (scenes_dir / 'indice.js').write_text(
        '/* Generado por src/build.py: escenas disponibles (data-scene="nombre") → módulo. No editar. */\n'
        f'export default {{\n{body}}};\n', encoding='utf-8')
    return names


if DEMO:
    import demo
    (OUT / 'assets' / 'js' / 'scenes').mkdir(parents=True, exist_ok=True)
    shutil.copyfile(demo.SCENE, OUT / 'assets' / 'js' / 'scenes' / 'demo.js')
scene_index(OUT / 'assets' / 'js' / 'scenes')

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
        if f in busy:  # un ciclo no tiene huella estable: mejor parar que publicar módulos sin versión correcta
            raise SystemExit(f'version_imports: ciclo de imports en {f.relative_to(js_dir.resolve())}')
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
if DEMO:
    for rel, html in demo.page().items():
        (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
        (OUT / rel).write_text(html, encoding='utf-8')
        written.append(rel)
if MUESTRAS:
    for rel, html in pages.muestras().items():
        (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
        (OUT / rel).write_text(html, encoding='utf-8')
        written.append(rel)
for extra in getattr(pages, 'EXTRAS', []):
    for rel, text in extra().items():
        (OUT / rel).write_text(text, encoding='utf-8')
        written.append(rel)
print(f'{len(written)} archivos generados en public/:')
for w in sorted(written):
    print('  ', w)
