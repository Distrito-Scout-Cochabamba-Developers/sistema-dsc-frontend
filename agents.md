# agents.md — Contrato de Desarrollo

Documento normativo para humanos y agentes de IA. **Léelo completo antes de crear o modificar código en este repositorio.**

---

## 1. Propósito

Este contrato alinea a todos los contribuidores con una arquitectura Angular enterprise, predecible y documentada, apta para trabajo paralelo por múltiples agentes sin degradar la cohesión del código.

---

## 2. Stack y fundamentos

| Aspecto | Norma |
| --------- | -------- |
| Framework | Angular **22+**, **Standalone Components** por defecto |
| Lenguaje | **TypeScript-only** (`allowJs: false`); sin `.js` de aplicación |
| Estilos | **Tailwind CSS v4** (utilidades en templates) + `src/styles.css` global; sin `*.css` por componente salvo necesidad real |
| Template | **Inline si ≤50 líneas; `templateUrl` a `.html` propio si supera 50** (ver [ADR 0003](./docs/adr/0003-templates-separados-y-convenciones-v20.md)) |
| TypeScript | Modo **estricto** + `strictTemplates` obligatorio |
| Enrutamiento | `Router` con **lazy loading** de features |
| UI en core | **Prohibida** |

### Prohibiciones absolutas

- **NgModules** (`NgModule`, `*Module.ts` de aplicación): no crear, no restaurar, no sugerir.
- Añadir archivos **JavaScript** de producto o tooling (usar `.ts`).
- Template inline en un componente cuyo template supera 50 líneas: extraer a `.html` propio vía `templateUrl` (ver [ADR 0003](./docs/adr/0003-templates-separados-y-convenciones-v20.md)).
- Crear `styleUrl`/`*.css` de componente sin necesidad real (Tailwind ya cubre el 100% de los casos actuales).
- Desactivar el modo estricto de TypeScript sin ADR aprobado.
- Colocar componentes, templates o estilos de UI dentro de `core/`.
- Acoplar `shared/` a lógica de negocio o a imports de `features/`.
- Generar código **sin** documentación JSDoc en entidades nuevas (ver §5).

---

## 3. Arquitectura (Core / Shared / Features / Layout)

```text
src/app/
├── core/       → Singletons: guards, interceptors, servicios globales, InjectionTokens
├── shared/     → Dumb components, directives, pipes, utils (agnósticos al dominio)
├── features/   → Páginas/dominios enrutados (lazy-loaded)
└── layout/     → Shell: navbar, sidebar, footer, regiones de outlet
docs/adr/       → Architecture Decision Records
```

### Reglas de dependencia

```text
features  →  shared, core, layout (consumo limitado)
layout    →  shared, core
shared    →  (Angular / libs públicas únicamente; NUNCA features ni core de negocio)
core      →  (Angular / libs; sin UI; sin imports de features)
```

- **`core`**: una sola instancia por app (providers en `app.config.ts`). Sin selectores de UI.
- **`shared`**: presentación pura; inputs/outputs o model signals; sin llamadas HTTP de dominio.
- **`features`**: cada feature es un bounded context con sus rutas, containers y servicios de dominio.
- **`layout`**: composición estructural; no reglas de negocio.

### Lazy loading (obligatorio para features)

```typescript
{
  path: 'ejemplo',
  loadChildren: () =>
    import('./features/ejemplo/ejemplo.routes').then((m) => m.EJEMPLO_ROUTES),
}
```

Preferir `loadComponent` / `loadChildren` frente a imports estáticos de features en el bundle inicial.

---

## 4. Estado y asincronía

| Caso | Tecnología |
| ------ | ------------ |
| Estado local de componente / UI | **Angular Signals** (`signal`, `computed`, `effect` con justificación) |
| Flujos asíncronos (HTTP, streams, eventos) | **RxJS** |
| Bridge RxJS → Signal | `toSignal` / `toObservable` cuando corresponda |

### Normas

1. No usar `BehaviorSubject` como estado local de UI si un `signal` basta.
2. No suscribirse manualmente en componentes sin estrategia de teardown (`takeUntilDestroyed`, `async` pipe, o `toSignal`).
3. Stores globales de terceros (NgRx, etc.): **solo** tras ADR en `docs/adr/`.
4. Servicios de estado global viven en `core/services/` y exponen API clara (signals y/o observables documentados).

---

## 5. Documentación (obligatoria)

### 5.1 JSDoc — regla estricta

Todo agente **debe** documentar con bloques JSDoc cada entidad nueva que cree:

- Servicios (`@Injectable`)
- Componentes (`@Component`)
- Directivas y pipes
- Interfaces y types públicos
- Guards e interceptores
- Funciones complejas (más de una responsabilidad trivial, lógica de dominio, o efectos colaterales)

Plantilla mínima:

```typescript
/**
 * [Propósito en una frase.]
 *
 * [Contexto opcional: cuándo usarlo / restricciones de capa.]
 *
 * @param nombre - Descripción del parámetro.
 * @returns Descripción del valor de retorno.
 * @throws {ErrorType} Cuándo se lanza (si aplica).
 */
```

Ejemplo de componente:

```typescript
/**
 * Botón de acción primaria reutilizable (presentational).
 * Vive en `shared`; no contiene lógica de negocio ni llamadas HTTP.
 *
 * @remarks
 * Usar solo para CTAs tipados por Inputs; el padre decide el side-effect.
 */
@Component({ /* ... */ })
export class PrimaryButtonComponent {}
```

Ejemplo de servicio:

```typescript
/**
 * Gestiona la sesión de usuario a nivel de aplicación (singleton en `core`).
 *
 * @remarks
 * Expone estado vía Signals; las llamadas HTTP usan RxJS internamente.
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  /**
   * Intenta autenticar con credenciales.
   *
   * @param credentials - Usuario y contraseña ya validados en UI.
   * @returns Observable que completa con el perfil autenticado.
   */
  login(credentials: LoginCredentials): Observable<UserProfile> { /* ... */ }
}
```

### 5.2 Decisiones arquitectónicas complejas

Si una decisión no es obvia (nueva dependencia, excepción a las capas, patrón de estado, cambio de routing, etc.):

1. Comentario **inline** breve justificando el *por qué* junto al código.
2. Crear un **ADR** en `docs/adr/NNNN-titulo-corto.md` solo si la decisión es difícil de revertir, sorprende sin contexto y resolvió una disyuntiva real. Basta un título y un párrafo con el porqué. Si la decisión cambia, el ADR nuevo reemplaza al anterior, que se borra.

Las specs, los tickets y el avance viven solo en Azure DevOps Boards. No crear en el repositorio documentos por feature, tableros ni planes: el vocabulario va en `GLOSSARY.md` y el funcionamiento, en el código y sus tests.

### 5.3 Archivos de contexto IA

- **UI:** Antes de modificar una pantalla, revisa los [estándares de UI](./CODING_STANDARDS.md) para localizar componentes compartidos y preparar la revisión móvil.
- **Angular:** Consulta la [skill técnica](./.claude/skills/angular-developer/SKILL.md) para el tema que estés implementando. Este contrato prevalece sobre la skill.
- **Contexto:** Consulta el [README](./README.md) para arquitectura y comandos.

---

## 6. Convenciones de implementación

1. Prefijos y sufijos estándar Angular (`*.component.ts`, `*.service.ts`, `*.guard.ts`, `*.interceptor.ts`, `*.routes.ts`).
2. Selectores de componente con prefijo de aplicación consistente (p. ej. `app-`).
3. No dejar `any` sin justificación documentada.
4. Tests colocados junto al artefacto o en convención del scaffold; no omitir cobertura en lógica de `core` y dominio de features.
5. Commits atómicos; no mezclar refactors de arquitectura con features sin ADR.

---

## 7. Checklist previo a un PR / entrega de agente

- [ ] Sin NgModules nuevos ni archivos `.js` de aplicación
- [ ] Template inline si ≤50 líneas; `templateUrl` a `.html` propio si supera 50. Sin `.css` de componente salvo necesidad real
- [ ] Archivo en la capa correcta (`core` / `shared` / `features` / `layout`)
- [ ] Feature nueva con lazy loading
- [ ] Estado local con Signals; asincronía con RxJS
- [ ] JSDoc en toda entidad nueva pública o compleja
- [ ] Decisiones no triviales documentadas (inline y/o ADR)
- [ ] Estilos globales solo en `styles.css`; sin romper strict TypeScript
- [ ] No se alteró la arquitectura de carpetas sin ADR

---

## 8. Violaciones

Cualquier generación que incumpla este contrato (especialmente ausencia de JSDoc, uso de NgModules, o contaminación de capas) debe **rechazarse y rehacerse** antes de integrarse.

*Última actualización del contrato: 2026-07-17.*

## Agent skills

### Issue tracker

For work items, follow the [Azure DevOps Boards workflow](./docs/agents/issue-tracker.md).

### Triage labels

When triaging or publishing work items, use the [canonical Azure DevOps tags](./docs/agents/triage-labels.md).

### Domain docs

Before changing domain terminology or architecture, follow the [single-context domain guide](./docs/agents/domain.md) for glossary and ADR lookup.
