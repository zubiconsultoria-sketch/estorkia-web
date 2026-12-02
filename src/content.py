"""Estorkia · textos de la web. Voz: tuteo, frases cortas, sin jerga.
Reglas: nunca precios, honorarios, porcentajes ni importes; ayudas solo por tipo
(nunca convocatorias ni programas); nada de herramientas, automatizaciones ni IA;
no inventar cifras, clientes ni testimonios (marcadores visibles entre corchetes)."""

SITE = 'https://estorkia.com'
CITY = 'Vitoria-Gasteiz'

# Datos de contacto: None muestra un marcador visible hasta que se rellenen.
EMAIL = 'estorkia@estorkia.com'

# Datos del titular (aviso legal y privacidad)
LEGAL_NAME = 'Estorkia, sociedad civil'
LEGAL_NIF = 'en trámite'
LEGAL_ADDRESS = 'calle Eduardo Dato 17, 4.º B, 01005 Vitoria-Gasteiz'
LEGAL_DATE = '28 de noviembre de 2026'

# Llamada: la persona elige cuándo y la llamamos nosotros
CALL_DAYS = ['Cualquier día', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
CALL_SLOTS = ['Me da igual', 'Mañana · 9–14 h', 'Tarde · 15–18 h']

GUARANTEE = 'Si no hay subvención, no te cuesta nada.'
PRICE_ANSWER = 'Te lo explicamos en el estudio, sin compromiso.'

# Los cuatro pasos. Se explican UNA sola vez, en /como-funciona/.
STEPS = [
    ('Estudio', 'Revisamos tu empresa y tu proyecto y buscamos las ayudas que encajan. Te decimos por escrito cuáles son y en qué plazos se piden.',
     'Nos cuentas el proyecto en una llamada.'),
    ('Solicitud', 'Preparamos la memoria y la documentación y presentamos la solicitud en tu nombre. Si la administración pide más papeles, respondemos nosotros.',
     'Nos pasas los datos de la empresa y los presupuestos.'),
    ('Justificación', 'Cuando el proyecto está hecho, demostramos a la administración lo que has hecho y pagado, como pide cada ayuda.',
     'Nos envías las facturas y los justificantes de pago.'),
    ('Cobro', 'Seguimos el expediente hasta que la ayuda llega a tu cuenta. Ese día llegan las buenas noticias.',
     'Sigues con tu negocio.'),
]

# Tipos de ayuda: slug, nombre, H1 de su página, frase corta, qué financia, cuándo pedirla, qué te pediremos.
TYPES = [
    dict(slug='inversion', result='Para comprar maquinaria o equipos, o ampliar tus instalaciones.', name='Inversión', icon='inversion',
         h1='Subvenciones a la inversión para pymes',
         short='Maquinaria, equipos, instalaciones y ampliaciones.',
         lead='Si vas a comprar maquinaria, renovar equipos o ampliar tus instalaciones, puede haber una ayuda que pague parte de la inversión.',
         covers=['Maquinaria y equipos productivos.', 'Instalaciones y obras de adecuación.', 'Ampliaciones de capacidad o de nave.', 'Equipos para un producto o servicio nuevo.'],
         when='Antes de comprar o de firmar el pedido. Lo que ya está pagado no suele contar.',
         need=['Qué vas a comprar y para qué.', 'Los presupuestos de los proveedores.', 'Cuándo quieres hacer la inversión.']),
    dict(slug='contratacion', result='Para que contratar le cueste menos a tu empresa.', name='Contratación', icon='empleo',
         h1='Subvenciones a la contratación para pymes',
         short='Nuevas contrataciones y contratos indefinidos.',
         lead='Si vas a ampliar el equipo, hay ayudas pensadas para que contratar le cueste menos a tu empresa.',
         covers=['Nuevas contrataciones.', 'Pasar contratos temporales a indefinidos.', 'Incorporar a personas jóvenes o en desempleo.', 'Formación ligada al nuevo puesto.'],
         when='Normalmente antes de firmar el contrato. Muchas piden mantener el empleo durante un tiempo.',
         need=['Qué puesto quieres cubrir y cuándo.', 'El tipo de contrato previsto.', 'La plantilla actual de la empresa.']),
    dict(slug='digitalizacion', result='Para software de gestión, venta online o ciberseguridad.', name='Digitalización', icon='digital',
         h1='Subvenciones para digitalizar tu pyme',
         short='Software de gestión, comercio electrónico y ciberseguridad.',
         lead='Si quieres ordenar la gestión, vender por internet o proteger tus datos, hay ayudas para la inversión y para quien te ayuda a implantarlo.',
         covers=['Software de gestión de la empresa.', 'Tienda online y comercio electrónico.', 'Ciberseguridad.', 'Equipos informáticos y la consultoría para ponerlo en marcha.'],
         when='Antes de contratar al proveedor o de empezar la implantación.',
         need=['Qué quieres implantar y para qué.', 'Los presupuestos de los proveedores.', 'Cuándo quieres empezar.']),
    dict(slug='energia', result='Para ahorrar energía o instalar renovables.', name='Energía', icon='energia',
         h1='Subvenciones de energía y eficiencia para pymes',
         short='Autoconsumo, eficiencia y menos emisiones.',
         lead='Si vas a instalar placas solares o cambiar equipos por otros que gastan menos, puede haber una ayuda para ello.',
         covers=['Instalaciones de autoconsumo.', 'Mejoras de eficiencia: iluminación, climatización, aislamiento.', 'Renovación de equipos por otros más eficientes.', 'Proyectos que reducen emisiones.'],
         when='Antes de instalar. Conviene tener ya los presupuestos.',
         need=['Qué quieres instalar o cambiar.', 'Los presupuestos de los instaladores.', 'Los consumos actuales, si los tienes a mano.']),
    dict(slug='innovacion', result='Para desarrollar un producto, un proceso o un servicio nuevo.', name='Innovación', icon='idi',
         h1='Subvenciones a la innovación para pymes',
         short='Nuevos productos, procesos o servicios.',
         lead='Si estás desarrollando un producto, un proceso o un servicio nuevo, hay ayudas que cubren parte del trabajo y de los equipos.',
         covers=['Desarrollo de productos o servicios nuevos.', 'Mejora de procesos de producción.', 'Personal técnico dedicado al proyecto.', 'Colaboraciones externas y prototipos.'],
         when='Antes de arrancar el proyecto, con el plan de trabajo definido.',
         need=['En qué consiste el proyecto y qué tiene de nuevo.', 'Quién va a trabajar en él.', 'El calendario y los gastos previstos.']),
]
TYPE_BY_SLUG = {t['slug']: t for t in TYPES}

TERRITORIES = [('alava', 'Álava'), ('bizkaia', 'Bizkaia'), ('gipuzkoa', 'Gipuzkoa')]

TEAM = ['Nicolás', 'Jorge', 'Andreas']

# † Textos propuestos en el guion; pendientes de aprobación de los socios.
ESCENAS = {
    'rio': {'h2': 'Entre tu proyecto y la ayuda hay un río de papeles',
            'texto': 'Memorias, plazos, requisitos, facturas. Las ayudas existen, pero llegar a ellas cuesta. Nosotros tendemos el puente.'},
    'puente': {'h2': 'Cuatro tramos, un solo equipo',
               'texto': 'Del estudio al cobro, nosotros hacemos el trabajo y tú sigues con tu negocio.',
               'pasos': ['Vemos qué ayudas encajan con tu proyecto.', 'La pedimos por ti, con todos los papeles.',
                         'Demostramos lo que has hecho y pagado.', 'El dinero llega a tu cuenta.']},
    'de_aqui': {'h2': 'De aquí, para empresas de aquí',
                'texto': 'Estamos en Vitoria-Gasteiz. Trabajamos con pymes de Álava, Bizkaia y Gipuzkoa, por videollamada o en tu empresa.'},
}
TIPOS_H2 = 'Cinco tipos de ayuda para lo que quieres hacer'

FAQ = [
    ('¿Cuánto cuesta trabajar con Estorkia?', f'{PRICE_ANSWER} Y si no hay subvención, no te cuesta nada.'),
    ('¿Y si no me conceden la ayuda?', GUARANTEE),
    ('¿Puedo pedir una ayuda si ya he empezado el proyecto?', 'Depende de cada ayuda. Muchas piden presentar la solicitud antes de empezar a gastar. Por eso conviene que hablemos cuanto antes.'),
    ('¿Qué ayudas puede pedir mi empresa?', 'Trabajamos con cinco tipos: inversión, contratación, digitalización, energía e innovación. En el estudio te decimos cuáles encajan con tu proyecto.'),
    ('¿Cuánto se tarda en cobrar una subvención?', 'Depende de cada ayuda. Entre la solicitud y el cobro suelen pasar meses. En el estudio te damos los plazos de tu caso.'),
    ('¿Qué tengo que aportar yo?', 'Los datos de la empresa, la información del proyecto y los presupuestos. Más adelante, las facturas y los justificantes de pago. El resto lo preparamos nosotros.'),
    ('¿Trabajáis con empresas fuera de Álava?', f'Sí. Estamos en {CITY} y trabajamos con pymes de Álava, Bizkaia y Gipuzkoa, por videollamada o en tu empresa.'),
    ('¿El estudio me compromete a algo?', 'No. Revisamos tu caso, te decimos qué ayudas encajan y decides tú.'),
]


# ── Test «¿Qué ayudas encajan con tu empresa?» (5 preguntas, unos 60 segundos) ──
# Cada objetivo apunta a un tipo de ayuda. Es una orientación por tipo: nunca programas ni importes.
QUIZ = [
    dict(id='forma', q='¿Eres autónomo o empresa?', multi=False,
         options=[('autonomo', 'Autónomo'), ('empresa', 'Empresa')]),
    dict(id='personas', q='¿Cuántas personas sois?', multi=False,
         options=[('1', '1'), ('2-9', '2–9'), ('10-49', '10–49'), ('50+', '50 o más')]),
    dict(id='zona', q='¿Dónde está tu actividad?', multi=False,
         options=[('vitoria', 'Vitoria-Gasteiz'), ('alava', 'Resto de Álava'), ('euskadi', 'Resto de Euskadi')]),
    dict(id='planes', q='¿Qué tienes en mente para los próximos 12 meses?', hint='Puedes elegir varias.', multi=True,
         options=[('maquinaria', 'Comprar maquinaria o equipos'), ('contratar', 'Contratar'), ('digital', 'Digitalizarte'),
                  ('energia', 'Ahorrar energía o instalar renovables'), ('producto', 'Desarrollar un producto nuevo'),
                  ('negocio', 'Empezar o ampliar el negocio')]),
    dict(id='cuando', q='¿Cuándo quieres empezar?', multi=False,
         options=[('3m', 'En los próximos 3 meses'), ('6m', 'Entre 3 y 6 meses'), ('12m', 'Dentro de 6 a 12 meses'), ('ya', 'Ya he empezado')]),
]
PLAN_TO_TYPE = {'maquinaria': 'inversion', 'contratar': 'contratacion', 'digital': 'digitalizacion',
                'energia': 'energia', 'producto': 'innovacion', 'negocio': 'inversion'}
QUIZ_ORIENTATION = 'Esto es una orientación. En el estudio te decimos qué ayudas concretas puedes pedir y cuánto.'
QUIZ_STARTED = 'Ojo: muchas ayudas hay que pedirlas antes de empezar. Cuéntanos qué has hecho ya y lo revisamos.'

# Redes sociales: la dirección completa de cada perfil. Mientras valga None no aparece en la web.
SOCIAL = {
    'linkedin': 'https://www.linkedin.com/company/estorkia',  # p. ej. 'https://www.linkedin.com/company/estorkia'
    'instagram': 'https://www.instagram.com/estorkia', # p. ej. 'https://www.instagram.com/estorkia'
    'facebook': 'https://www.facebook.com/estorkia',  # p. ej. 'https://www.facebook.com/estorkia'
    'x': 'https://x.com/estorkia',         # p. ej. 'https://x.com/estorkia'
}
