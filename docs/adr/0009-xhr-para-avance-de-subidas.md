# XMLHttpRequest como transporte de HttpClient

La pantalla de envíos sube archivos de hasta 50 MB y muestra el avance, algo que `HttpClient` no informa con `fetch`. Por eso `app.config.ts` usa `withXhr()` en toda la aplicación, y las subidas pasan por los mismos interceptores que el resto de las llamadas.

## Consequences

- No se pueden usar las opciones propias de `fetch` (`keepalive`, `priority`, `cache`).
- Si algún día hay SSR, habrá que revisar esta decisión.
