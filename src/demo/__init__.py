"""Página de demostración del motor de movimiento (tarea 02). Solo se genera con `python3 src/build.py --demo`:
no se publica. La escena vive en src/demo/demo.js y build.py la copia a public/assets/js/scenes/demo.js."""
import pathlib
from layout import Ctx, head, header, footer

SCENE = pathlib.Path(__file__).resolve().parent / 'demo.js'

# Estilo solo de la demo (no entra en site.css). Nada se oculta aquí: los estados iniciales los pone la escena con GSAP.
STYLE = '''<style>
.demo-scene { min-height: 100svh; display: grid; align-content: center; gap: 28px; padding-block: 64px; }
.demo-art { width: 100%; max-width: 900px; height: auto; overflow: visible; }
.demo-line { fill: none; stroke: var(--accent); stroke-width: 6; stroke-linecap: round; }
.demo-dot { fill: var(--fg); }
.demo-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
@media (max-width: 900px) { .demo-cards { grid-template-columns: 1fr; } }
.demo-pad { padding-block: 120px; } @media (max-width: 760px) { .demo-pad { padding-block: 64px; } }
</style>'''


def page():
    c = Ctx('demo-movimiento/')
    body = head(c, 'Demo del motor de movimiento · Estorkia', 'Página interna de prueba del motor de movimiento.', noindex=True).replace('</head>', STYLE + '\n</head>')
    cards = ''.join(f'<li class="card demo-card"><h3 class="h3">{t}</h3><p>{d}</p></li>' for t, d in [
        ('Estudio', 'Vemos qué ayudas encajan con tu proyecto.'),
        ('Solicitud', 'La pedimos por ti, con todos los papeles.'),
        ('Cobro', 'El dinero llega a tu cuenta.')])
    intro = ''.join(f'<p class="lead">{t}</p>' for t in [
        'Esta página solo existe en las pruebas. Sirve para comprobar que el motor carga GSAP después de la carga de la página.',
        'Con «reducir movimiento» no se descarga nada y todo queda quieto y a la vista.',
        'Baja hasta la escena: se fija mientras el trazo se dibuja y el punto lo recorre.'])
    body += header(c) + f'''<main id="main">
<section class="demo-pad"><div class="wrap" style="display:grid;gap:22px"><span class="eyebrow">Demo interna</span><h1 class="h1">Motor de movimiento</h1>{intro}</div></section>
<section class="demo-pad surface"><div class="wrap" style="min-height:150svh;display:grid;align-content:start;gap:22px"><h2 class="h2">Antes de la escena</h2><p class="lead">Un poco de recorrido para que la escena quede lejos al abrir la página.</p></div></section>
<section class="demo-scene" data-scene="demo" aria-labelledby="demo-title"><div class="wrap" style="display:grid;gap:28px">
  <h2 class="h2" id="demo-title">Una escena de prueba</h2>
  <svg class="demo-art" viewBox="0 0 900 200" aria-hidden="true"><path class="demo-line" d="M20 170 Q 450 -40 880 170"/><circle class="demo-dot" r="12" cx="20" cy="170"/></svg>
  <ul class="demo-cards">{cards}</ul>
</div></section>
<section class="demo-pad"><div class="wrap"><h2 class="h2">Después de la escena</h2><p class="lead">Aquí sigue la página con normalidad.</p></div></section>
</main>''' + footer(c)
    return {'demo-movimiento/index.html': body}
