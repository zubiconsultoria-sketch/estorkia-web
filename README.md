# estorkia.com

Web pública de Estorkia, consultoría de subvenciones en Vitoria-Gasteiz. Sitio estático: cada
página tiene su carpeta y su HTML con el texto ya escrito, sin depender de JavaScript para que
Google lo lea.

## Estructura

| Ruta | Página |
|---|---|
| `/` | Portada: hero, buscador, resumen de los pasos, equipo, confianza y preguntas frecuentes |
| `/tipos-de-ayuda/` | Los cinco tipos de ayuda |
| `/tipos-de-ayuda/{inversion,contratacion,digitalizacion,energia,innovacion}/` | Una página por tipo |
| `/como-funciona/` | Los cuatro pasos: estudio, solicitud, justificación y cobro (solo aquí) |
| `/contacto/` | Formulario «Reserva tu llamada» (lo recibe `worker/contacto.js`), email y zona |
| `/gracias/` | Confirmación tras enviar el formulario (no indexada) |
| `/enlaces/` | Página para la bio de redes |
| `/aviso-legal/`, `/privacidad/`, `/cookies/` | Textos legales (borradores con marcadores) |
| `/404.html` | Página de error con la marca |

## Cómo se trabaja

```
src/content.py   textos y datos (email y datos legales arriba del todo)
src/layout.py    <head> con SEO, cabecera, pie, iconos, ilustraciones y JSON-LD
src/pages.py     páginas, sitemap, robots y redirecciones
src/legal.py     textos legales
static/          CSS, JS, logos, favicon, imagen para redes y cabeceras (_headers)
worker/          Worker de Cloudflare: sirve public/ y envía el formulario por email
wrangler.jsonc   configuración del Worker (sin claves)
public/          salida generada (lo que se publica; no se sube al repositorio)
```

Para regenerar la web después de cambiar un texto:

```bash
python3 src/build.py
```

Para revisarla (errores, desbordes, un H1, enlaces, alt, tamaños táctiles y JSON-LD a 1440 y 390 px):

```bash
node src/check.js
```

## Reglas de contenido

- Tuteo, frases cortas, sin jerga administrativa. Títulos en frase normal.
- Nunca precios, honorarios, porcentajes, importes ni calculadoras. Si preguntan: «te lo explicamos en
  el estudio, sin compromiso». Sí: «si no hay subvención, no te cuesta nada».
- Ayudas solo por tipo (inversión, contratación, digitalización, energía, innovación); nunca
  convocatorias ni programas concretos.
- No mencionar herramientas, automatizaciones ni IA.
- No inventar cifras, clientes ni testimonios: marcadores visibles como `[Nº DE EXPEDIENTES]`.

## Despliegue en Netlify

`netlify.toml` publica `public/` y ejecuta `python3 src/build.py`. El dominio es `estorkia.com`;
`www` redirige al dominio sin `www`. Las URLs de versiones anteriores redirigen con 301.

## Test «¿Qué ayudas encajan con tu empresa?»

En la portada (`/#buscador`): cinco preguntas de una en una, barra de progreso, botón Atrás y
resultado por tipo de ayuda. Las preguntas y a qué tipo apunta cada plan están en `src/content.py`
(`QUIZ`, `PLAN_TO_TYPE`). No usa cookies ni almacenamiento: las respuestas pasan al formulario de
contacto en el fragmento `#` de la URL (no llega al servidor) y se borran de la URL en cuanto la
persona empieza a rellenar el formulario.

Prueba con teclado, sin y con consentimiento:

```bash
node src/test-buscador.js
```

### Evento de analítica `test_completado`

Se envía solo si el banner de consentimiento ha puesto `window.estorkiaConsent = { analytics: true }`.
Usa `gtag`, `plausible` o `dataLayer` (el primero que exista) y lleva solo las respuestas del test
(tipos, forma, personas, zona, cuándo), nunca datos personales. Hoy la web no tiene analítica ni
banner: hasta que los haya, no se envía nada.

## Publicación automática en Netlify

```bash
python3 src/deploy.py            # genera la web y la publica en producción
python3 src/deploy.py --preview  # enlace de prueba, sin tocar la web publicada
```

Usa la API de Netlify; la llave la añade el proxy del entorno (no está en el código ni en el
repositorio). La primera vez crea el sitio y guarda su id en `.netlify-site.json`. Solo sube los
archivos que han cambiado. Netlify detecta el formulario de contacto en cada despliegue.

## Publicación en Cloudflare Workers (conectado a GitHub)

| Campo en Cloudflare | Valor |
|---|---|
| Framework preset | None |
| Build command | `python3 src/build.py` |
| Deploy command | `npx wrangler deploy` (lee `wrangler.jsonc`: publica `public/` y el Worker) |
| Root directory | (vacío, la raíz del repositorio) |
| Python | 3.13 (lo fija `.python-version`; funciona con 3.11 o superior) |
| Node | No hace falta para el build (no hay `package.json`); solo para las pruebas locales |

- No hay dependencias que instalar: el generador usa solo la biblioteca estándar de Python.
- `public/` no se sube al repositorio: Cloudflare la genera en cada build.
- `_headers` y `_redirects` funcionan igual en Cloudflare. La redirección de `www.estorkia.com`
  a `estorkia.com` se configura en el panel de Cloudflare (regla de redirección), no en `_redirects`.
- El formulario lo recibe el Worker (`worker/index.js` → `worker/contacto.js`, ver abajo).
- `netlify.toml` y `src/deploy.py` solo sirven para Netlify; Cloudflare los ignora.

### Formulario de contacto en Cloudflare

`worker/contacto.js` recibe el formulario en `/api/contacto`, comprueba los datos, descarta
robots (campo oculto `bot-field`) y lo envía por email con Brevo. Sin JavaScript también funciona:
redirige a `/gracias/`.

Variables en Cloudflare → Workers & Pages → estorkia-web → Settings → Variables and Secrets
(tipo **Secret** para la clave):

| Variable | Tipo | Valor |
|---|---|---|
| `BREVO_API_KEY` | Secret (cifrada) | clave de la API de Brevo |
| `CONTACT_FROM` | en `wrangler.jsonc` (`vars`) | remitente verificado en Brevo: `estorkia@estorkia.com` |
| `CONTACT_TO` | en `wrangler.jsonc` (`vars`) | `estorkia@estorkia.com` |

En Brevo hay que verificar el dominio `estorkia.com` (registros DKIM y DMARC que da Brevo).
No tocan los registros MX de Google Workspace. Para probar en local: copia `.dev.vars.example`
como `.dev.vars` y ejecuta `npx wrangler dev`.

**Comprobación semanal.** Cada lunes a las 07:17 UTC el Worker hace una consulta de solo lectura a
Brevo (`keepBrevoKeyAlive` en `worker/index.js`). Así la clave no caduca por 90 días sin uso. El
resultado queda en Cloudflare → estorkia-web → Observability: «la clave de Brevo funciona» o un error.
La clave caduca igualmente en la fecha que se eligió al crearla en Brevo: antes de esa fecha hay que
crear otra y cambiar `BREVO_API_KEY` en Cloudflare.
