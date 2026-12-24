# Gaps del backend que limitan autenticación

Login JWT + roles **ya está**. Lo que falta:

| Gap | Impacto | Mitigación en frontend | Falta en API |
| --- | --- | --- | --- |
| No hay `POST /api/v1/auth/logout` | El JWT sigue válido hasta `exp` | «Cerrar sesión» borra storage y memoria | Revocar o acortar token |
| JWT en Web Storage | XSS puede leer el token | Mínimo de JS propio; no hay cookie HttpOnly | — (contrato actual) |
| No hay Google / OAuth | Botón del mockup inerte | Deshabilitado | IdP + callback |
| No hay registro público | «Regístrate» sin destino | Deshabilitado | `POST /api/auth/register` si producto lo pide |
| No hay recuperación de contraseña | Enlace inerte | Deshabilitado | Flujo de reset |

## Preguntas abiertas

1. ¿Logout que invalide el JWT?
2. ¿Google es requisito de producto?
