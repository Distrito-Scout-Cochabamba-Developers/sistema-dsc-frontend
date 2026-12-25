/** Catálogo de especialidades de la app y sus comprobaciones previas a publicar. */
import { readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
const { findPublicationIssues, summarizeSource } =
  await import('../src/app/features/specialties/specialty-publication.ts');

export const CATALOGS = [CUBS_CATALOG, SCOUTS_CATALOG];
const SOURCES = [CUBS_SOURCE, SCOUTS_SOURCE];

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
