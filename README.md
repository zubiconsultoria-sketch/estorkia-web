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
| `/contacto/` | Formulario (Netlify Forms), teléfono, WhatsApp, email y zona |
| `/gracias/` | Confirmación tras enviar el formulario (no indexada) |
| `/enlaces/` | Página para la bio de redes |
| `/aviso-legal/`, `/privacidad/`, `/cookies/` | Textos legales (borradores con marcadores) |
| `/404.html` | Página de error con la marca |

## Cómo se trabaja

```
src/content.py   textos y datos (teléfono, WhatsApp y email arriba del todo)
src/layout.py    <head> con SEO, cabecera, pie, iconos, ilustraciones y JSON-LD
src/pages.py     páginas, sitemap, robots y redirecciones
src/legal.py     textos legales
static/          CSS, JS, logos, favicon, imagen para redes y cabeceras de Netlify
public/          salida generada (lo que se publica)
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
