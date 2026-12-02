#!/usr/bin/env python3
"""Publica public/ en Netlify (sitio «estorkia») por la API de despliegue por archivos.

Uso:
  python3 src/deploy.py            # pide escribir «publicar»; luego la publica en estorkia.netlify.app
  python3 src/deploy.py --preview  # la publica en un enlace de prueba, sin tocar la web real

La llave de Netlify no va en el código: la añade el proxy del entorno a las peticiones a
api.netlify.com. Solo sube los archivos que han cambiado (Netlify compara huellas SHA-1)."""
import hashlib, json, pathlib, subprocess, sys, time, urllib.request, urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
STATE = ROOT / '.netlify-site.json'      # id del sitio en Netlify (se crea la primera vez)
SITE_NAME = 'estorkia'                    # → estorkia.netlify.app (si está libre)
API = 'https://api.netlify.com/api/v1'
HEADERS = {'Authorization': 'Bearer proxy-injected'}  # el proxy lo sustituye por la llave real


def call(method, path, body=None, ctype='application/json'):
    data = json.dumps(body).encode() if isinstance(body, (dict, list)) else body
    req = urllib.request.Request(API + path, data=data, method=method, headers={**HEADERS, 'Content-Type': ctype})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Netlify respondió {e.code} en {method} {path}: {e.read().decode()[:300]}')


def site_id():
    if STATE.exists():
        return json.loads(STATE.read_text())['id']
    for name in (SITE_NAME, SITE_NAME + '-web', SITE_NAME + '-subvenciones'):
        try:
            s = call('POST', '/sites', {'name': name})
            break
        except SystemExit as e:
            if '422' not in str(e):
                raise
    else:
        s = call('POST', '/sites', {})
    STATE.write_text(json.dumps({'id': s['id'], 'name': s['name'], 'url': s.get('ssl_url') or s.get('url')}, indent=2))
    print('Sitio creado en Netlify:', s['name'])
    return s['id']


def main():
    preview = '--preview' in sys.argv
    if not preview and input('Esto publica la web real (no una vista previa). Escribe «publicar» para continuar: ').strip() != 'publicar':
        raise SystemExit('Cancelado: no se ha publicado nada. Para una vista previa usa --preview.')
    subprocess.run([sys.executable, str(ROOT / 'src' / 'build.py')], check=True, stdout=subprocess.DEVNULL)
    files = {}
    for f in sorted(PUBLIC.rglob('*')):
        if f.is_file():
            files['/' + f.relative_to(PUBLIC).as_posix()] = hashlib.sha1(f.read_bytes()).hexdigest()
    sid = site_id()
    body = {'files': files, 'draft': preview}
    d = call('POST', f'/sites/{sid}/deploys', body)
    need = set(d.get('required') or [])
    by_sha = {}
    for p, h in files.items():
        by_sha.setdefault(h, p)
    for h in need:
        p = by_sha[h]
        call('PUT', f"/deploys/{d['id']}/files{urllib.request.quote(p)}", (PUBLIC / p.lstrip('/')).read_bytes(), 'application/octet-stream')
    for _ in range(60):
        st = call('GET', f"/deploys/{d['id']}")
        if st['state'] in ('ready', 'error'):
            break
        time.sleep(2)
    if st['state'] != 'ready':
        raise SystemExit(f"El despliegue terminó en estado «{st['state']}»: {st.get('error_message', '')}")
    url = st.get('deploy_ssl_url') if preview else (st.get('ssl_url') or st.get('url'))
    print(f"{'Enlace de prueba' if preview else 'Web publicada'}: {url}  ({len(need)} archivos subidos de {len(files)})")


if __name__ == '__main__':
    main()
