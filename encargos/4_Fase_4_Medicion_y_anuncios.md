# Fase 4. Medición y Google Ads

Lee primero `encargos/0_Reglas_y_marca.md`. Requisito: fase 3 aprobada. Rama `fase-4-medicion`.

## Objetivo

Saber cada viernes de dónde vienen los contactos y qué pieza los trae, respetando la privacidad.

## Tareas

### 1. Medición general
Propón dos opciones de analítica sin cookies, con su coste y dónde guardan los datos, y **espera nuestra elección** antes de instalar ninguna. No te detengas por eso: sigue con el resto de tareas. Mientras, deja una función única, `medir(evento, datos)`, que no envía nada.

| Evento | Cuándo |
|---|---|
| `test_terminado` | Se ve el resultado del test |
| `llego_a_tiempo_terminado` | Se ve la respuesta |
| `estudio_enviado` | Envío aceptado, no al pulsar |
| `te_llamamos_enviado` | Envío aceptado |
| `aviso_pedido` | Envío aceptado |
| `reserva_abierta` | Se pulsa el enlace de reserva |
| `calendario_mes` | Se elige un mes; dato: el mes |

Nunca se envían nombre, teléfono, correo ni texto libre. Cada evento se cuenta una vez, también si se recarga `/gracias/`.

### 2. Origen de los contactos
Guarda en `sessionStorage` la primera página de la visita, la web de procedencia (solo el dominio) y los parámetros `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` y `utm_content`. Añádelos como campos ocultos en los formularios. Limita cada valor a 100 caracteres y trátalos como texto, nunca como HTML. Infórmalo en la política de privacidad y apúntalo para el asesor.

### 3. Consentimiento
Solo si `sitio.json` tiene identificador de Google Ads. Aviso con el diseño de la marca: «Aceptar» y «Rechazar» con el mismo tamaño y peso, y «Configurar». Nada de Google se carga antes de aceptar. Usa el modo de consentimiento v2 de Google con todo denegado de partida. La elección se guarda 6 meses y se puede cambiar desde «Preferencias de cookies» en el pie. Sin identificador no hay aviso ni cookies.

### 4. Conversiones
Dos conversiones: `estudio_enviado` y `te_llamamos_enviado`. Solo con consentimiento y con envío aceptado. Sin conversiones mejoradas ni datos personales. Consulta la documentación oficial vigente de Google antes de escribir el código.

### 5. Cookies y privacidad
Actualiza `/cookies/` con las que se usen de verdad, comprobadas en el navegador: nombre, quién la pone, para qué y cuánto dura. Marca el texto como pendiente de revisar por el asesor.

### 6. Resumen semanal
`docs/medicion.md`, de una página y sin tecnicismos: dónde mirar visitas, solicitudes y llamadas pedidas, y cómo calcular solicitudes entre visitas. Incluye cómo poner los enlaces con `utm_` para LinkedIn, correo y gestorías, con un ejemplo listo para copiar de cada uno.

## Pruebas propias de esta fase

- Sin identificador: 0 cookies y 0 peticiones a Google, comprobado en la red.
- Con identificador de prueba: antes de decidir y tras rechazar, 0 peticiones a dominios de Google; tras aceptar, se carga; al retirar el consentimiento, se detiene.
- Cada evento se dispara una vez, con los datos correctos. Recargar `/gracias/` no duplica.
- Parámetros `utm_` con símbolos, muy largos o con etiquetas HTML: no rompen nada ni se ejecutan.
- Aviso usable con teclado y lector de pantalla, y sin tapar el botón principal en un móvil de 390 px.
- El rendimiento de Lighthouse no baja más de 3 puntos respecto a la fase 3.

Aplica el protocolo de verificación completo y entrega con el informe.
