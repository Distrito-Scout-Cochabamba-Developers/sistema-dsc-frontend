import { listSpecialties } from './services/branch-specialties';
import { branchPath, specialtyPath } from './services/specialty-urls';
import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type RetiredSpecialty,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
  type SpecialtyCategory,
} from './specialty.models';

/** Destino definitivo de una ficha dentro de su rama: vigente o retirada. */
export type SpecialtyTarget =
  | {
      readonly kind: 'active';
      readonly branch: SpecialtyBranch;
      readonly path: string;
      readonly specialty: Specialty;
      readonly category: SpecialtyCategory;
      readonly hasGallery: true;
    }
  | {
      readonly kind: 'retired';
      readonly branch: SpecialtyBranch;
      readonly path: string;
      readonly specialty: RetiredSpecialty;
      /** `false` si la rama ya no tiene fichas vigentes y su galería no debe ofrecerse. */
      readonly hasGallery: boolean;
    };

/** Entrada publicable de una ficha vigente, retirada o dirección anterior de su rama. */
export type PublishedSpecialtyLink =
  | SpecialtyTarget
  | {
      readonly kind: 'alias';
      readonly branch: SpecialtyBranch;
      readonly path: string;
      readonly targetSlug: string;
      readonly target: SpecialtyTarget;
      readonly hasGallery: boolean;
    };

/** Resultado único de la política de continuidad para una dirección de ficha. */
export type SpecialtyLink =
  | PublishedSpecialtyLink
  | {
      readonly kind: 'unknown';
      readonly branch?: SpecialtyBranch;
      /** `true` solo cuando la rama existe y ofrece galería con fichas vigentes. */
      readonly hasGallery: boolean;
    };

/** Salida ofrecida cuando una ficha fue retirada o no existe. */
export interface ContinuityExit {
  readonly label: string;
  readonly path: string;
}

/** Rama publicada que corresponde a un segmento de URL. */
export function findBranch(slug: string): SpecialtyBranch | undefined {
  return SPECIALTY_BRANCHES.find((branch) => branch.slug === slug);
}

/** Especialidad vigente de la rama con ese segmento de URL, junto con su categoría. */
export function findSpecialty(
  catalog: BranchCatalog,
  slug: string,
): { readonly specialty: Specialty; readonly category: SpecialtyCategory } | undefined {
  for (const category of catalog.categories) {
    const specialty = category.specialties.find((item) => item.slug === slug);
    if (specialty) return { specialty, category };
  }
  return undefined;
}

/** Ficha retirada de la rama con ese segmento de URL. */
export function findRetired(catalog: BranchCatalog, slug: string): RetiredSpecialty | undefined {
  return catalog.retired?.find((item) => item.slug === slug);
}

/** Segmento de URL actual de una dirección anterior de la rama. */
export function findAliasTarget(catalog: BranchCatalog, slug: string): string | undefined {
  return catalog.aliases?.find((alias) => alias.slug === slug)?.targetSlug;
}

/** Indica si una rama tiene fichas vigentes y debe ofrecer su galería. */
export function hasPublishedGallery(catalog: BranchCatalog): boolean {
  return listSpecialties(catalog).length > 0;
}

/**
 * Resuelve una dirección de ficha según la política única de continuidad de su rama.
 *
 * Las direcciones anteriores solo resuelven hacia una ficha vigente o retirada de la misma rama,
 * sin encadenar alias ni cruzar a otras ramas.
 *
 * @param catalog - Catálogo de la rama.
 * @param slug - Segmento de especialidad en la URL.
 */
export function resolveSpecialtyLink(catalog: BranchCatalog, slug: string): SpecialtyLink {
  const branch = branchByCode(catalog.branch);
  const hasGallery = hasPublishedGallery(catalog);

  const direct = resolveTarget(catalog, branch, hasGallery, slug);
  if (direct) return direct;

  const targetSlug = findAliasTarget(catalog, slug);
  if (targetSlug) {
    const target = resolveTarget(catalog, branch, hasGallery, targetSlug);
    if (target) {
      return {
        kind: 'alias',
        branch,
        path: specialtyPath({ branch: catalog.branch, slug }),
        targetSlug,
        target,
        hasGallery,
      };
    }
  }

  return { kind: 'unknown', branch, hasGallery };
}

/**
 * Enumera la galería vigente (si existe) y todos los enlaces publicables de una rama usando la
 * misma resolución que la navegación.
 *
 * Si se retiró la última ficha vigente, `galleryPath` es `null` pero los retiros y sus alias
 * conservan su entrada.
 *
 * @param catalog - Catálogo de la rama.
 * @throws {Error} Si una dirección anterior no lleva a una ficha vigente o retirada de su rama.
 */
export function listBranchContinuity(catalog: BranchCatalog): {
  readonly branch: SpecialtyBranch;
  readonly galleryPath: string | null;
  readonly entries: readonly PublishedSpecialtyLink[];
} {
  const branch = branchByCode(catalog.branch);
  const slugs = [
    ...listSpecialties(catalog).map(({ slug }) => slug),
    ...(catalog.retired ?? []).map(({ slug }) => slug),
    ...(catalog.aliases ?? []).map(({ slug }) => slug),
  ];
  const entries = slugs.map((slug) => {
    const link = resolveSpecialtyLink(catalog, slug);
    if (link.kind === 'unknown') {
      const targetSlug = findAliasTarget(catalog, slug) ?? slug;
      throw new Error(
        `${specialtyPath({ branch: catalog.branch, slug })} lleva a una ficha inexistente: ${targetSlug}`,
      );
    }
    return link;
  });
  return {
    branch,
    galleryPath: hasPublishedGallery(catalog) ? branchPath(branch) : null,
    entries,
  };
}

/**
 * Destino de salida cuando una ficha fue retirada o no existe: la galería de la rama si tiene
 * fichas vigentes, o el selector de ramas si la rama quedó vacía o no existe.
 */
export function continuityExit(
  link: Pick<SpecialtyLink, 'branch' | 'hasGallery'>,
): ContinuityExit {
  if (link.hasGallery && link.branch) {
    return {
      label: `Ver las especialidades de ${link.branch.name}`,
      path: branchPath(link.branch),
    };
  }
  return {
    label: 'Elegir una rama',
    path: '/especialidades',
  };
}

function resolveTarget(
  catalog: BranchCatalog,
  branch: SpecialtyBranch,
  hasGallery: boolean,
  slug: string,
): SpecialtyTarget | undefined {
  const active = findSpecialty(catalog, slug);
  if (active) {
    return {
      kind: 'active',
      branch,
      path: specialtyPath(active.specialty),
      specialty: active.specialty,
      category: active.category,
      hasGallery: true,
    };
  }
  const retired = findRetired(catalog, slug);
  if (retired) {
    return {
      kind: 'retired',
      branch,
      path: specialtyPath({ branch: catalog.branch, slug: retired.slug }),
      specialty: retired,
      hasGallery,
    };
  }
  return undefined;
}

function branchByCode(code: SpecialtyBranchCode): SpecialtyBranch {
  return SPECIALTY_BRANCHES.find((branch) => branch.code === code)!;
}
