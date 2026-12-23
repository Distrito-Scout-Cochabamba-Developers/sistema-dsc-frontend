# 0009. XMLHttpRequest como transporte de HttpClient

- Estado: Accepted
- Fecha: 2026-12-23
- Decisores: Equipo frontend DSC

## Contexto

La pantalla de envíos sube varios archivos de hasta 50 MB y muestra el avance. `HttpClient` con `fetch` no lo informa: si se pide `reportUploadProgress`, lanza un error.

## Decisión

`app.config.ts` usa `withXhr()` en lugar de `withFetch()` para toda la aplicación. Así la subida pasa por los mismos interceptores (sesión y reintentos) que el resto de las llamadas.

## Consecuencias

- `reportUploadProgress` funciona en cualquier servicio.
- No se pueden usar las opciones propias de `fetch` (`keepalive`, `priority`, `cache`); hoy nadie las usa.
- Si algún día hay SSR, habrá que revisar esta decisión.
