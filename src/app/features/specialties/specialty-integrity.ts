import { listSpecialties } from './services/branch-specialties';
import type {
  BranchCatalog,
  RetiredSpecialty,
  Specialty,
  SpecialtyBranchCode,
} from './specialty.models';

/** Motivo por el que un catálogo no se puede publicar. */
export type CatalogIssueCode =
  | 'invalid-id'
  | 'duplicate-id'
  | 'invalid-slug'
  | 'duplicate-slug'
  | 'empty-name'
  | 'duplicate-name'
  | 'wrong-branch'
  | 'wrong-category'
  | 'invalid-badge'
  | 'duplicate-badge'
  | 'missing-badge'
  | 'empty-description'
  | 'missing-keywords'
  | 'invalid-keywords'
  | 'missing-requirements'
  | 'invalid-requirement-id'
  | 'duplicate-requirement-id'
  | 'empty-requirement'
  | 'invalid-safety-excerpt'
  | 'unknown-prerequisite'
  | 'invalid-alias'
  | 'duplicate-alias'
  | 'alias-conflict'
  | 'circular-alias'
  | 'chained-alias'
  | 'cross-branch-alias'
  | 'unknown-alias-target';

/** Problema de una ficha o de una dirección anterior. */
export interface CatalogIssue {
  readonly branch: SpecialtyBranchCode;
  /** Ausente si el problema es de una dirección anterior. */
  readonly specialtyId?: string;
  readonly code: CatalogIssueCode;
  /** Valor, requisito o dirección que causa el problema. */
  readonly detail: string;
}

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const POSITIONAL_ID = /^(r|req|requisito|item|paso)?-?\d+$/;
const BADGE = /^[a-z0-9]+(-[a-z0-9]+)*\.(svg|png)$/;

const isBlank = (value: string | undefined) => value !== undefined && value.trim() === '';

/**
 * Comprueba la integridad de los catálogos publicados.
 *
 * Valida lo que ya está cargado; `findPublicationIssues` comprueba además que esté completo.
 *
 * @param catalogs - Catálogos que se publican juntos.
 * @param badgeExists - Indica si el archivo de la insignia está entre los recursos públicos.
 * @returns Un problema por ficha o dirección anterior y motivo; vacío si todo es publicable.
 */
export function findCatalogIssues(
  catalogs: readonly BranchCatalog[],
  badgeExists: (specialty: Specialty) => boolean,
): CatalogIssue[] {
  return catalogs.flatMap((catalog) => [
    ...branchIssues(catalog, badgeExists),
    ...aliasIssues(
      catalog,
      catalogs.filter((other) => other !== catalog),
    ),
  ]);
}

/** Problemas de las fichas vigentes y retiradas de una rama. */
function branchIssues(
  catalog: BranchCatalog,
  badgeExists: (specialty: Specialty) => boolean,
): CatalogIssue[] {
  const { branch, categories, retired = [] } = catalog;
  const issues: CatalogIssue[] = [];
  const knownIds = new Set(listSpecialties(catalog).map(({ id }) => id));
  const seen = {
    id: new Set<string>(),
    slug: new Set<string>(),
    badge: new Set<string>(),
    name: new Set<string>(),
  };

  const isRepeated = (field: keyof typeof seen, value: string) => {
    const repeated = seen[field].has(value);
    seen[field].add(value);
    return repeated;
  };
  const reporterFor =
    (specialtyId: string): Report =>
    (code, detail) =>
      issues.push({ branch, specialtyId, code, detail });
  const reportIdentity = ({ id, slug, name }: RetiredSpecialty, report: Report) => {
    if (!KEBAB.test(id) || !id.startsWith(`${branch.toLowerCase()}-`)) report('invalid-id', id);
    if (isRepeated('id', id)) report('duplicate-id', id);
    if (!KEBAB.test(slug)) report('invalid-slug', slug);
    if (isRepeated('slug', slug)) report('duplicate-slug', slug);
    if (isBlank(name)) report('empty-name', slug);
  };

  for (const category of categories) {
    for (const specialty of category.specialties) {
      const report = reporterFor(specialty.id);
      reportIdentity(specialty, report);
      if (isRepeated('name', specialty.name)) report('duplicate-name', specialty.name);
      if (specialty.branch !== branch) report('wrong-branch', specialty.branch);
      if (specialty.category !== category.id) {
        report('wrong-category', `${specialty.category} dentro de ${category.id}`);
      }
      if (!BADGE.test(specialty.badge)) report('invalid-badge', specialty.badge);
      else if (isRepeated('badge', specialty.badge)) report('duplicate-badge', specialty.badge);
      else if (!badgeExists(specialty)) report('missing-badge', specialty.badge);
      if (isBlank(specialty.description)) report('empty-description', specialty.slug);
      reportKeywords(specialty, report);
      reportRequirements(specialty, knownIds, report);
    }
  }
  for (const specialty of retired) reportIdentity(specialty, reporterFor(specialty.id));
  return issues;
}

/** Problemas de las direcciones anteriores de una rama, que deben llevar a una ficha suya. */
function aliasIssues(catalog: BranchCatalog, others: readonly BranchCatalog[]): CatalogIssue[] {
  const { branch, aliases = [] } = catalog;
  const issues: CatalogIssue[] = [];
  const cards = cardSlugs(catalog);
  const targets = new Map(aliases.map(({ slug, targetSlug }) => [slug, targetSlug]));
  const elsewhere = new Set(
    others.flatMap((other) => [
      ...cardSlugs(other),
      ...(other.aliases ?? []).map(({ slug }) => slug),
    ]),
  );
  const isCircular = (start: string) => {
    const visited = new Set<string>();
    let slug: string | undefined = start;
    while (slug !== undefined && !cards.has(slug)) {
      if (visited.has(slug)) return true;
      visited.add(slug);
      slug = targets.get(slug);
    }
    return false;
  };

  const seen = new Set<string>();
  for (const { slug, targetSlug } of aliases) {
    const report = (code: CatalogIssueCode) =>
      issues.push({ branch, code, detail: `${slug} → ${targetSlug}` });
    if (!KEBAB.test(slug)) report('invalid-alias');
    if (seen.has(slug)) report('duplicate-alias');
    seen.add(slug);
    if (cards.has(slug)) report('alias-conflict');

    if (cards.has(targetSlug)) continue;
    if (isCircular(targetSlug)) report('circular-alias');
    else if (targets.has(targetSlug)) report('chained-alias');
    else if (elsewhere.has(targetSlug)) report('cross-branch-alias');
    else report('unknown-alias-target');
  }
  return issues;
}

/** Direcciones propias de las fichas vigentes y retiradas de una rama. */
function cardSlugs(catalog: BranchCatalog): ReadonlySet<string> {
  return new Set([...listSpecialties(catalog), ...(catalog.retired ?? [])].map(({ slug }) => slug));
}

type Report = (code: CatalogIssueCode, detail: string) => void;

function reportKeywords({ slug, keywords }: Specialty, report: Report): void {
  if (keywords.length === 0) report('missing-keywords', slug);
  const normalized = keywords.map((keyword) => keyword.trim().toLowerCase());
  if (normalized.includes('') || new Set(normalized).size !== normalized.length) {
    report('invalid-keywords', keywords.join(', ') || slug);
  }
}

function reportRequirements(
  { id: specialtyId, slug, requirements }: Specialty,
  knownIds: ReadonlySet<string>,
  report: Report,
): void {
  if (requirements.length === 0) report('missing-requirements', slug);
  const seen = new Set<string>();
  for (const { id, title, text, safetyExcerpt, omissionNote, prerequisiteIds } of requirements) {
    if (!KEBAB.test(id) || POSITIONAL_ID.test(id)) report('invalid-requirement-id', id);
    if (seen.has(id)) report('duplicate-requirement-id', id);
    seen.add(id);
    if ([title, text, omissionNote].some(isBlank)) report('empty-requirement', id);
    if (safetyExcerpt !== undefined && (isBlank(safetyExcerpt) || !text.includes(safetyExcerpt))) {
      report('invalid-safety-excerpt', `${id}: «${safetyExcerpt}»`);
    }
    for (const prerequisite of prerequisiteIds ?? []) {
      if (prerequisite === specialtyId || !knownIds.has(prerequisite)) {
        report('unknown-prerequisite', `${id}: ${prerequisite}`);
      }
    }
  }
}
