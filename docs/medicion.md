# Medición: qué mirar cada viernes

## Dónde está cada dato

| Dato | Dónde |
|---|---|
| Solicitudes de estudio | Formspree o el correo: mensajes con el asunto «Estudio personalizado» |
| Llamadas pedidas | Mensajes con el asunto «Te llamamos» |
| Avisos pedidos | Mensajes con el asunto «Avísame cuando abra». **Los avisos se envían a mano** |
| Visitas | Todavía no se miden: hay que elegir una de las dos opciones de abajo |

Cada solicitud trae al final de dónde viene: `primera_pagina` (por dónde entró), `procedencia` (la web anterior) y los `utm_` del enlace.

## La cuenta del viernes

**Solicitudes entre visitas**: (estudios + llamadas de la semana) ÷ visitas de la semana × 100.
Ejemplo inventado: 6 solicitudes y 300 visitas son 6 ÷ 300 × 100 = 2 de cada 100.
Apunta el número cada semana y compara con las anteriores, no con otras empresas.

## Enlaces listos para copiar

- **LinkedIn:** `https://estorkia.com/?utm_source=linkedin&utm_medium=social&utm_campaign=calendario-2027`
- **Correo:** `https://estorkia.com/convocatorias/?utm_source=correo&utm_medium=email&utm_campaign=novedades-enero`
- **Gestorías:** `https://estorkia.com/estudio/?utm_source=gestoria-nombre&utm_medium=colaborador&utm_campaign=gestorias-2027`

Cambia solo lo que va detrás de cada `=`. Siempre en minúsculas, sin espacios ni tildes, y sin datos de personas. En `utm_source`, el nombre de cada gestoría.

## Visitas: dos opciones sin cookies (falta elegir)

| | Plausible | Umami Cloud |
|---|---|---|
| Coste (consultado el 28/12/2026) | Desde 9 $ al mes, hasta 10.000 páginas vistas | 0 $ hasta 100.000 eventos al mes; después, 20 $ al mes |
| Dónde guarda los datos | Unión Europea | Estados Unidos y Unión Europea |
| Cuánto tiempo los guarda | Sin límite | 6 meses en el plan de 0 $ |
| Eventos propios | Sí | Sí |

Recomendación: Plausible, porque todos los datos se quedan en la Unión Europea y no se borran.
Hasta entonces la función `medir()` de la web reconoce los eventos, pero no los envía a nadie.

## Google Ads

En `src/_data/sitio.json`, cuando exista la cuenta:

```json
"google_ads": { "id": "AW-000000000", "estudio_enviado": "etiqueta-1", "te_llamamos_enviado": "etiqueta-2" }
```

Con eso aparece el aviso de cookies y cambian solas las páginas de cookies y de privacidad. Antes de activarlo, el asesor debe revisar esos dos textos, y en Google Ads hay que dejar apagadas las conversiones mejoradas.

## Para el asesor

- Política de cookies y política de privacidad: revisar los textos nuevos.
- Origen del contacto: se guarda en la pestaña del navegador (se borra al cerrarla) y solo llega a Estorkia si la persona envía un formulario. Confirmar que basta con informarlo.
