# Reconstrucción diaria (preparada, sin activar)

Las convocatorias y las noticias de la portada dependen de la fecha: una ayuda que cierra hoy no debe verse mañana. El navegador ya recalcula los plazos con la fecha de hoy en Vitoria, pero el HTML también tiene que estar al día para Google y para quien navega sin JavaScript. Por eso la web se reconstruye cada madrugada.

## Cómo se activa (en el encargo 5, con el «sí» de los socios)

Ya está escrita en `.github/workflows/publicar.yml`: publica al cambiar `main` y todos los días a las 3:17 UTC (4:17 o 5:17 en Vitoria). Solo hay que poner Settings → Pages → Source en «GitHub Actions».

- GitHub solo ejecuta las programaciones de la rama principal, así que no hace nada hasta que esté en `main`.
- No hace falta ningún «build hook» ni ninguna clave: la propia Action construye con la fecha del día y publica en GitHub Pages.
- Si un día falla, GitHub avisa por correo a quien administra el repositorio y la web sigue mostrando la versión anterior.

- En los repositorios públicos, GitHub apaga las programaciones tras 60 días sin cambios en el repositorio y avisa por correo. Se vuelve a encender en Actions → «Publicar la web» → «Enable workflow».

## Cómo comprobarlo después de activarla

En GitHub, pestaña **Actions**, debe aparecer una ejecución cada madrugada con el motivo «schedule».
