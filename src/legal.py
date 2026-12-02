"""Estorkia · textos legales. BORRADOR: los datos de la empresa van como marcadores visibles
y el texto debe revisarlo vuestra asesoría legal antes de publicar."""
from content import SITE, CITY, EMAIL, LEGAL_NAME, LEGAL_NIF, LEGAL_ADDRESS, LEGAL_DATE
from layout import Ctx, head, header, footer, page_hero, marker, crumbs_ld, jsonld, org

M = marker
REVIEW = f'<p class="legal-review">{M("REVISAR CON ASESORÍA LEGAL ANTES DE PUBLICAR")}</p>'


def _page(route, name, title, desc, sections):
    c = Ctx(route)
    body = head(c, f'{title} · Estorkia', desc, jsonld(org(), crumbs_ld([(route, name)])))
    html = ''.join(f'<section class="legal-block"><h2 class="h3">{h}</h2>{t}</section>' for h, t in sections)
    body += header(c) + '<main id="main">' + page_hero(c, [(route, name)], 'Legal', title, f'Última actualización: {LEGAL_DATE}', art=False) + f'''
<section aria-label="{name}"><div class="wrap legal">{html}</div></section>
</main>''' + footer(c)
    return {f'{route}index.html': body}


def aviso():
    return _page('aviso-legal/', 'Aviso legal', 'Aviso legal', 'Aviso legal de estorkia.com: quién es el titular de la web, para qué sirve, condiciones de uso y propiedad intelectual.', [
        ('Quién es el titular de esta web', f'<p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico, te informamos de que esta web, {SITE.replace("https://", "")}, es de {LEGAL_NAME}, con NIF {LEGAL_NIF} y domicilio en {LEGAL_ADDRESS}.</p><p>Puedes escribirnos a <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>'),
        ('Para qué sirve esta web', '<p>Esta web informa sobre los servicios de Estorkia, consultoría de subvenciones para pymes, y permite pedir un estudio de ayudas. La información sobre ayudas es orientativa: las condiciones de cada ayuda dependen de su convocatoria oficial.</p>'),
        ('Uso de la web', '<p>Al usar esta web te comprometes a hacerlo de forma lícita y a no dañar su funcionamiento. No nos hacemos responsables del mal uso que se haga de sus contenidos ni de los daños que puedan derivarse de interrupciones técnicas ajenas a nosotros.</p>'),
        ('Propiedad intelectual', '<p>Los textos, el logotipo, el sello, las ilustraciones y el diseño de esta web son de Estorkia o se usan con permiso. No puedes copiarlos ni reutilizarlos sin nuestra autorización por escrito.</p>'),
        ('Enlaces a otras webs', '<p>Si enlazamos a otras webs, lo hacemos para darte información útil. No controlamos su contenido y no respondemos de él.</p>'),
        ('Ley aplicable', f'<p>Este aviso legal se rige por la ley española. Para cualquier conflicto, las partes se someten a los juzgados y tribunales de Vitoria-Gasteiz, salvo que la ley disponga otra cosa.</p>'),
    ])


def privacidad():
    return _page('privacidad/', 'Privacidad', 'Política de privacidad', 'Qué datos tratamos cuando nos escribes, para qué, cuánto tiempo y cuáles son tus derechos.', [
        ('Quién trata tus datos', f'<p>El responsable del tratamiento es {LEGAL_NAME}, con NIF {LEGAL_NIF} y domicilio en {LEGAL_ADDRESS}. Contacto: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>'),
        ('Qué datos tratamos', '<p>Los que nos das en el formulario de contacto o cuando nos escribes: nombre, empresa, teléfono, email, dónde está tu empresa, qué quieres financiar, cuándo prefieres que te llamemos y lo que nos cuentes de tu proyecto.</p>'),
        ('Para qué los usamos', '<p>Para responder a tu consulta, llamarte cuando nos has pedido y preparar el estudio de ayudas que nos pides. Si después nos encargas el trabajo, para gestionar tu expediente. No los usamos para enviarte publicidad.</p>'),
        ('Por qué podemos usarlos', '<p>Porque nos das tu consentimiento al enviar el formulario y, si nos encargas el trabajo, porque es necesario para cumplir el encargo.</p>'),
        ('Cuánto tiempo los guardamos', f'<p>Mientras tratemos tu consulta y, si no nos encargas el trabajo, como máximo un año. Si nos lo encargas, durante el encargo y los plazos que exige la ley.</p>'),
        ('Con quién los compartimos', f'<p>No vendemos tus datos. Para atenderte usamos tres proveedores que actúan como encargados del tratamiento:</p><ul class="legal-list"><li><strong>Cloudflare, Inc.</strong>: aloja esta web y recibe el formulario que envías desde ella.</li><li><strong>Sendinblue SAS</strong> (Brevo), con sede en Francia: nos reenvía por email lo que escribes en el formulario.</li><li><strong>Google Ireland Limited</strong> (Google Workspace): nos da el correo profesional, así que guarda los mensajes que nos envías o que te enviamos.</li></ul><p>Algunos de sus servidores pueden estar fuera de la Unión Europea; esas transferencias se amparan en las cláusulas contractuales tipo aprobadas por la Comisión Europea y, en su caso, en el Marco de Privacidad de Datos UE-EE. UU. Si nos encargas el trabajo, presentaremos tu información a la administración que convoca la ayuda.</p>'),
        ('Tus derechos', f'<p>Puedes pedirnos acceder a tus datos, corregirlos, borrarlos, limitar su uso, oponerte a él o llevártelos a otro sitio. Escríbenos a <a href="mailto:{EMAIL}">{EMAIL}</a>. Si crees que no los tratamos bien, puedes reclamar ante la Agencia Española de Protección de Datos.</p>'),
    ])


def cookies():
    return _page('cookies/', 'Cookies', 'Política de cookies', 'Esta web no usa cookies de análisis ni de publicidad. Te contamos qué se carga al visitarla.', [
        ('Qué cookies usamos', '<p>Ninguna de análisis ni de publicidad. Esta web no instala cookies propias para seguirte.</p>'),
        ('Qué se carga de terceros', f'<p>Las tipografías de la web se cargan desde Google Fonts. Al hacerlo, tu navegador se conecta a servidores de Google, que reciben tu dirección IP. Google no instala cookies por ello. Si prefieres evitarlo, puedes bloquear las fuentes externas en tu navegador: la web seguirá funcionando con las fuentes de tu equipo.</p>'),
        ('Si en el futuro añadimos cookies', '<p>Si algún día añadimos cookies que no sean técnicas, por ejemplo para medir visitas, te pediremos permiso antes y actualizaremos esta página.</p>'),
        ('Cómo borrar las cookies', '<p>Puedes ver y borrar las cookies desde la configuración de tu navegador.</p>'),
    ])


ALL = [aviso, privacidad, cookies]
