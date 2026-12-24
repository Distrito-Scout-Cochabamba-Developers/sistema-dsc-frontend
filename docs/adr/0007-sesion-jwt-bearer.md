# Sesión con JWT Bearer

El login devuelve el JWT en el cuerpo y el frontend lo guarda en `sessionStorage`, o en `localStorage` si la persona marca «Recuérdame». Un interceptor lo envía como `Authorization: Bearer`. Seguimos el contrato vigente del backend, que retiró la cookie de sesión.

## Considered Options

- **Cookie HttpOnly:** la usamos primero y se dejó cuando el backend cambió el contrato. Protegía el token frente a XSS, pero en desarrollo obligaba a reescribir la cookie en el proxy.

## Consequences

- Un XSS puede leer el token.
- «Cerrar sesión» solo borra el token local; en el servidor sigue siendo válido hasta que vence.
