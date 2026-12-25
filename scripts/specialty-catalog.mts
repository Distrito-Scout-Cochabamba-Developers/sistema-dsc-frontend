/** Catálogo de especialidades de la app y sus comprobaciones previas a publicar. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BranchSource } from '../src/app/features/specialties/sources/specialty-source.models.ts';
import type {
  BranchCatalog,
  SpecialtyBranchCode,
} from '../src/app/features/specialties/specialty.models.ts';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Los imports de la app no llevan extensión y Node la exige.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const fromApp = context.parentURL?.includes('/src/app/') && specifier.startsWith('.');
    return nextResolve(fromApp ? `${specifier}.ts` : specifier, context);
  },
});

const { CUBS_CATALOG } = await import('../src/app/features/specialties/data/cubs/cubs.catalog.ts');
const { SCOUTS_CATALOG } =
  await import('../src/app/features/specialties/data/scouts/scouts.catalog.ts');
const { CUBS_SOURCE } = await import('../src/app/features/specialties/sources/cubs/cubs.source.ts');
const { SCOUTS_SOURCE } =
  await import('../src/app/features/specialties/sources/scouts/scouts.source.ts');
const { SPECIALTY_BRANCHES } = await import('../src/app/features/specialties/specialty.models.ts');
const { APPROVED_EDITIONS, findPublicationIssues, summarizeSource } =
  await import('../src/app/features/specialties/specialty-publication.ts');
const { listSpecialties } =
  await import('../src/app/features/specialties/services/branch-specialties.ts');

// Por código, para que una rama nueva sin catálogo o sin fuente no se publique en silencio.
const CATALOG_BY_BRANCH: Readonly<Record<SpecialtyBranchCode, BranchCatalog>> = {
  CUBS: CUBS_CATALOG,
  SCOUTS: SCOUTS_CATALOG,
};
const SOURCE_BY_BRANCH: Readonly<Record<SpecialtyBranchCode, BranchSource>> = {
  CUBS: CUBS_SOURCE,
  SCOUTS: SCOUTS_SOURCE,
};

export const CATALOGS = SPECIALTY_BRANCHES.map(({ code }) => required(CATALOG_BY_BRANCH, code));
const SOURCES = SPECIALTY_BRANCHES.map(({ code }) => required(SOURCE_BY_BRANCH, code));

/** Node no comprueba los tipos de este script: la rama ausente se detecta también al ejecutarlo. */
function required<T>(
  entries: Readonly<Record<SpecialtyBranchCode, T>>,
  code: SpecialtyBranchCode,
): T {
  if (!entries[code]) throw new Error(`Falta la rama ${code} en scripts/specialty-catalog.mts`);
  return entries[code];
}

/** Una línea por problema que impide publicar, con la ficha y el motivo; vacío si no hay ninguno. */
export function listCatalogProblems(): readonly string[] {
  const badges = new Map(
    SPECIALTY_BRANCHES.map(({ code, slug }) => [
      code,
      readdirSync(join(ROOT, 'public/assets/especialidades', slug)),
    ]),
  );
  return findPublicationIssues({
    catalogs: CATALOGS,
    sources: SOURCES,
    badgeFiles: (branch) => badges.get(branch) ?? [],
  }).map(
    ({ branch, specialtyId, code, detail }) => `${specialtyId ?? branch}: ${code} (${detail})`,
  );
}

/** Recuentos comprobados, una línea por rama. */
export const CATALOG_SUMMARY = SOURCES.map(summarizeSource).join('\n');

/** Genera solo recuentos y revisiones para el navegador; el resto del cotejo queda en Node. */
export function prepareCatalog(): void {
  const problems = listCatalogProblems();
  if (problems.length > 0) {
    console.error(
      `El catálogo de especialidades no se puede publicar:\n  ${problems.join('\n  ')}`,
    );
    process.exit(1);
  }
  const file = join(ROOT, 'src/app/features/specialties/specialty-summary.generated.ts');
  const lines = CATALOGS.map((catalog) => {
    const count = listSpecialties(catalog).length;
    const { revision } = APPROVED_EDITIONS[catalog.branch];
    return `  ${catalog.branch}: { count: ${count}, revision: ${revision} },`;
  });
  const content = [
    '/** Fichas vigentes y revisión por rama. Generado por scripts/specialty-catalog.mts. */',
    'export const SPECIALTY_SUMMARY = {',
    ...lines,
    '} as const;',
    '',
  ].join('\n');
  if (!existsSync(file) || readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== content) {
    writeFileSync(file, content);
  }
}
