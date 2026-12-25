# Sistema DSC — Frontend

Aplicación frontend **Angular 22** (standalone, TypeScript estricto, Tailwind CSS v4) con arquitectura enterprise **Core / Shared / Features / Layout**. Diseñada para ser **TypeScript-only** en el código de aplicación y tooling (sin `.js` de producto).

## Requisitos previos

| Herramienta | Versión mínima recomendada |
| ----------- | -------------------------- |
| Node.js | 22.12+ (LTS) o 24+/26+ |
| pnpm | 9+ (proyecto usa `pnpm@11`) |
| Angular CLI | 22.x |
| Git | 2.40+ |

```bash
node -v
pnpm -v
```

## Instalación

```bash
pnpm install
pnpm structure   # asegura carpetas enterprise (script TypeScript)
pnpm start       # http://localhost:4200/
```

## Scripts disponibles

| Script | Descripción |
| ------ | ----------- |
| `pnpm start` | Servidor de desarrollo |
| `pnpm build:prod` | Build para publicar, con las vistas previas de `/especialidades` |
| `pnpm build` | Solo la compilación de Angular, sin vistas previas |
| `pnpm previews` | Genera los PNG de vista previa que falten (requiere el Chromium de Playwright) |
| `pnpm watch` | Build continuo (development) |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm structure` | Crea/verifica carpetas Core/Shared/Features/Layout y `docs/adr` (`scripts/setup-app-structure.mts`) |

## Vistas previas de especialidades

`pnpm build:prod` escribe un HTML por ficha con sus metadatos, a partir del catálogo versionado. Al añadir una ficha o cambiar una insignia, ejecuta `pnpm previews` y versiona los PNG de `public/assets/vistas-previas`; si falta alguno, el build falla e indica la ficha.

Antes de compilar, `pnpm build:prod` ejecuta las mismas comprobaciones del catálogo que las pruebas y se detiene con la ficha y el motivo. La lista de fichas y sus requisitos esperados está solo en `src/app/features/specialties/sources/`: si una edición añade o quita alguno, actualiza ahí su línea.

Si el nombre de una ficha cambia su dirección, añade la anterior a `aliases` en `<rama>.catalog.ts`; si se retira, pásala a `retired`. En ambos casos conserva su `id`. Los enlaces y QR ya repartidos seguirán funcionando.

Los enlaces absolutos usan `https://sistema-dsc-pruebas.pages.dev`. Para publicar en otra dirección, define `DSC_PUBLIC_ORIGIN` al compilar (en Docker, como `--build-arg`):

```bash
DSC_PUBLIC_ORIGIN=https://dsc.example.org pnpm build:prod
```

## Docker (sin instalar Node ni .NET)

Desde la raíz del workspace (`sistema-dsc/`):

```bash
docker compose up --build
```

App en http://localhost:4200. Detalle en el README de esa carpeta.

## API en desarrollo

`pnpm start` proxifica `/api` a `http://localhost:5090`. La API no declara CORS.

Calendario: http://localhost:4200/calendario (público; inscripción con login).

## TypeScript-only

Norma del repositorio:

- **Código de app**: solo `.ts` (plantillas inline hasta 50 líneas; las mayores, en su propio `.html` con `templateUrl`, según el [ADR 0003](./docs/adr/0003-templates-separados-y-convenciones-v20.md)).
- **Prohibido** añadir `.js` / `.jsx` de aplicación (`allowJs: false`).
- **Tailwind CSS v4** en `src/styles.css` (`@import "tailwindcss"` + `@theme`). Config vía `.postcssrc.json` (sin `tailwind.config.js`).
- **Importante:** Tailwind ignora carpetas llamadas `home` al escanear clases; nombrar features como `landing`, `auth`, `dashboard`, etc.
- Estilos de componente: utilidades en el `template` o `styles: \`...\`` inline en el `.ts` si hace falta CSS local.
- **Tooling**: scripts en `scripts/*.mts` con Node type-stripping (`node --experimental-strip-types`).
- Schematics CLI: template en `.html` propio e `inlineStyle`; si el template no supera 50 líneas, pásalo a inline.

## Arquitectura

```text
src/app/
├── core/           # Singletons (guards, interceptors, services, tokens) — sin UI
├── shared/         # Dumb components, directives, pipes, utils
├── features/       # Dominios lazy-loaded (ej. attendance-list/)
└── layout/         # Shell (main-layout)
docs/adr/           # Architecture Decision Records
```

### Alias TypeScript

| Alias | Ruta |
| ----- | ---- |
| `@core/*` | `src/app/core/*` |
| `@shared/*` | `src/app/shared/*` |
| `@features/*` | `src/app/features/*` |
| `@layout/*` | `src/app/layout/*` |

### Estado y asincronía

- **Signals** → estado local / UI
- **RxJS** → HTTP y streams asíncronos

## Convenciones

1. Solo Standalone Components — sin NgModules.
2. TypeScript `strict` + `strictTemplates`.
3. JSDoc obligatorio en servicios, componentes, interfaces públicas y funciones complejas.
4. Features con `loadChildren` / `loadComponent`.
5. Agentes: seguir el [contrato de desarrollo](./agents.md) y sus referencias según la tarea.

## Documentación para agentes

| Archivo | Rol |
| ------- | --- |
| [`agents.md`](./agents.md) | Contrato de desarrollo (prevalece) |
| [`GLOSSARY.md`](./GLOSSARY.md) | Vocabulario del dominio |
| Azure DevOps Boards | Specs, tickets y avance |
| [`CODING_STANDARDS.md`](./CODING_STANDARDS.md) | Estándares de revisión de UI |
| [`.claude/system-prompt.md`](./.claude/system-prompt.md) | Entrada al contrato para Claude |
| [Skill Angular](./.claude/skills/angular-developer/SKILL.md) | Guía técnica compartida |
| `docs/adr/` | Decisiones arquitectónicas |

## Licencia

Privado — Sistema DSC.
