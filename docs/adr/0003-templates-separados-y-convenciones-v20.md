# Templates inline hasta 50 líneas y convenciones de nombres

El contrato exigía templates inline siempre, y eso dejó componentes con más de 150 líneas de HTML dentro del `.ts`. Ahora un template de hasta 50 líneas queda inline y uno mayor se extrae a su `.html` con `templateUrl`. El umbral evita crear archivos para componentes mínimos.

Los servicios conservan el sufijo `Service` en la clase, aunque la guía de Angular lo omite, porque `inject(AuthSessionService)` se entiende mejor fuera de contexto.

## Considered Options

- **Todo inline:** era la norma anterior; se abandonó por los templates largos.
- **Todo separado:** es el patrón del CLI, pero multiplica archivos sin beneficio en componentes pequeños.
