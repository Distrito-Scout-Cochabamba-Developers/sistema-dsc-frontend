import { listSpecialties } from './services/branch-specialties';
import { relatedSpecialties } from './services/related-specialties';
import type { BranchSource, SourceCard } from './sources/specialty-source.models';
import { findCatalogIssues, type CatalogIssue, type CatalogIssueCode } from './specialty-integrity';
import type { BranchCatalog, Specialty, SpecialtyBranchCode } from './specialty.models';

/** Motivo por el que el conjunto publicado no corresponde a sus fuentes o recursos. */
export type PublicationIssueCode =
  | CatalogIssueCode
  | 'wrong-categories'
  | 'missing-specialty'
  | 'unregistered-specialty'
  | 'misplaced-specialty'
  | 'wrong-order'
  | 'wrong-requirement-count'
  | 'orphan-badge'
  | 'invalid-suggestion';

/** Problema que impide publicar; sin `specialtyId` si no es de una ficha concreta. */
export interface PublicationIssue extends Omit<CatalogIssue, 'code'> {
  readonly code: PublicationIssueCode;
}

/** Todo lo que se publica junto y las fuentes con las que se coteja. */
export interface Publication {
  readonly catalogs: readonly BranchCatalog[];
  /** Una por rama publicada. */
  readonly sources: readonly BranchSource[];
  /** Nombres de los archivos de insignia de una rama. */
  readonly badgeFiles: (branch: SpecialtyBranchCode) => readonly string[];
  readonly suggest?: typeof relatedSpecialties;
}

/**
 * Comprueba que los catálogos se pueden publicar: integridad, correspondencia con el manual,
 * insignias y sugerencias.
 *
 * La usan las pruebas y `pnpm build:prod`; la app no debe importarla.
 *
 * @returns Un problema por ficha y motivo; vacío si todo es publicable.
 */
export function findPublicationIssues({
  catalogs,
  sources,
  badgeFiles,
  suggest = relatedSpecialties,
}: Publication): PublicationIssue[] {
  return [
    ...findCatalogIssues(catalogs, ({ branch, badge }) => badgeFiles(branch).includes(badge)),
    ...sources.flatMap((source) => {
      const catalog = catalogs.find(({ branch }) => branch === source.branch);
      return sourceIssues(source, catalog);
    }),
    ...catalogs.flatMap((catalog) => [
      ...orphanBadges(catalog, badgeFiles(catalog.branch)),
      ...suggestionIssues(catalog, suggest),
    ]),
  ];
}

/** Resumen de lo que exige la fuente de una rama, para mostrarlo al publicar. */
export function summarizeSource({ branch, categories }: BranchSource): string {
  const cards = Object.values(categories).map((category) => Object.values(category));
  const requirements = cards.flat().reduce((total, card) => total + card.requirements, 0);
  const perCategory = cards.map(({ length }) => length).join('/');
  return `${branch}: ${cards.flat().length} fichas (${perCategory}), ${requirements} requisitos`;
}

/** Diferencias entre lo publicado en una rama y lo que registra su manual. */
function sourceIssues(
  { branch, categories }: BranchSource,
  catalog: BranchCatalog | undefined,
): PublicationIssue[] {
  const issues: PublicationIssue[] = [];
  const registered = new Map<string, SourceCard & { readonly category: string }>(
    Object.entries(categories).flatMap(([category, cards]) =>
      Object.entries(cards).map(([id, card]) => [id, { ...card, category }] as const),
    ),
  );
  const published = catalog?.categories ?? [];

  const expectedOrder = Object.keys(categories).join(', ');
  const order = published.map(({ id }) => id).join(', ');
  if (order !== expectedOrder) {
    issues.push({
      branch,
      code: 'wrong-categories',
      detail: `${order} en vez de ${expectedOrder}`,
    });
  }

  const publishedIds = new Set((catalog ? listSpecialties(catalog) : []).map(({ id }) => id));
  for (const [specialtyId, { category }] of registered) {
    if (!publishedIds.has(specialtyId)) {
      issues.push({ branch, specialtyId, code: 'missing-specialty', detail: category });
    }
  }

  for (const category of published) {
    let previousPage = 0;
    for (const { id: specialtyId, requirements } of category.specialties) {
      const report = (code: PublicationIssueCode, detail: string) =>
        issues.push({ branch, specialtyId, code, detail });
      const card = registered.get(specialtyId);
      if (!card) {
        report('unregistered-specialty', category.id);
        continue;
      }
      if (card.category !== category.id) {
        report('misplaced-specialty', `${category.id} en vez de ${card.category}`);
        continue;
      }
      if (card.page <= previousPage) {
        report('wrong-order', `página ${card.page} después de la ${previousPage}`);
      }
      previousPage = card.page;
      if (requirements.length !== card.requirements) {
        report('wrong-requirement-count', `${requirements.length} en vez de ${card.requirements}`);
      }
    }
  }
  return issues;
}

function orphanBadges(catalog: BranchCatalog, files: readonly string[]): PublicationIssue[] {
  const used = new Set(listSpecialties(catalog).map(({ badge }) => badge));
  return files
    .filter((file) => !used.has(file))
    .map((file) => ({ branch: catalog.branch, code: 'orphan-badge', detail: file }));
}

/** Sugerencias repetidas, ajenas a la rama o que apuntan a la propia ficha. */
function suggestionIssues(
  catalog: BranchCatalog,
  suggest: typeof relatedSpecialties,
): PublicationIssue[] {
  const published = listSpecialties(catalog);
  const isValid = (current: Specialty, item: Specialty, index: number, all: readonly Specialty[]) =>
    item !== current && published.includes(item) && all.indexOf(item) === index;
  return published.flatMap((current) =>
    suggest(catalog, current)
      .filter((item, index, all) => !isValid(current, item, index, all))
      .map(({ id }) => ({
        branch: catalog.branch,
        specialtyId: current.id,
        code: 'invalid-suggestion' as const,
        detail: id,
      })),
  );
}
