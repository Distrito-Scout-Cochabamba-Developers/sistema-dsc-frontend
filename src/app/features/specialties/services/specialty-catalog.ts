import { Injectable } from '@angular/core';

import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
  type SpecialtyCategory,
} from '../specialty.models';

const LOADERS: Record<SpecialtyBranchCode, () => Promise<BranchCatalog>> = {
  CUBS: () => import('../data/cubs/cubs.catalog').then((m) => m.CUBS_CATALOG),
  SCOUTS: () => import('../data/scouts/scouts.catalog').then((m) => m.SCOUTS_CATALOG),
};

/** Rama y cantidad de fichas publicadas en ella. */
export interface BranchCount {
  readonly branch: SpecialtyBranch;
  readonly count: number;
}

/**
 * Acceso al catálogo de especialidades.
 *
 * @remarks
 * Cada rama es un chunk propio que se descarga al consultarla. No importar `data/` desde la app
 * por otra vía: el contenido acabaría en otro bundle.
 */
@Injectable({ providedIn: 'root' })
export class SpecialtyCatalog {
  /**
   * Descarga el catálogo de una rama.
   *
   * @throws {TypeError} Si el chunk no se puede descargar; se puede reintentar.
   */
  loadBranch(branch: SpecialtyBranchCode): Promise<BranchCatalog> {
    return LOADERS[branch]();
  }

  /**
   * Ramas con al menos una ficha publicada y su cantidad, en orden de edad.
   *
   * @throws {TypeError} Si el contenido de alguna rama no se puede descargar.
   */
  async loadBranchCounts(): Promise<readonly BranchCount[]> {
    const counts = await Promise.all(
      SPECIALTY_BRANCHES.map(async (branch) => ({
        branch,
        count: listSpecialties(await this.loadBranch(branch.code)).length,
      })),
    );
    return counts.filter(({ count }) => count > 0);
  }
}

/** Rama publicada que corresponde a un segmento de URL. */
export function findBranch(slug: string): SpecialtyBranch | undefined {
  return SPECIALTY_BRANCHES.find((branch) => branch.slug === slug);
}

/** Especialidades de la rama en el orden del manual. */
export function listSpecialties(catalog: BranchCatalog): readonly Specialty[] {
  return catalog.categories.flatMap(({ specialties }) => specialties);
}

/** Especialidad de la rama con ese segmento de URL, junto con su categoría. */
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

/**
 * Especialidades que los requisitos de una ficha exigen de forma explícita, sin repetir.
 *
 * @param catalog - Catálogo de la misma rama que la ficha.
 */
export function findPrerequisites(
  catalog: BranchCatalog,
  { requirements }: Specialty,
): readonly Specialty[] {
  const ids = new Set(requirements.flatMap(({ prerequisiteIds }) => prerequisiteIds ?? []));
  return listSpecialties(catalog).filter(({ id }) => ids.has(id));
}

/** URL pública de la insignia; la carpeta sale de la rama para no cruzar homónimas. */
export function badgeUrl(specialty: Pick<Specialty, 'branch' | 'badge'>): string {
  return `/assets/especialidades/${branchSlug(specialty.branch)}/${specialty.badge}`;
}

/** URL pública del emblema de la rama. */
export function emblemUrl({ slug }: SpecialtyBranch): string {
  return `/assets/ramas/${slug}.svg`;
}

/** Ruta de la ficha dentro de su propia rama. */
export function specialtyPath(specialty: Pick<Specialty, 'branch' | 'slug'>): string {
  return `/especialidades/${branchSlug(specialty.branch)}/${specialty.slug}`;
}

function branchSlug(code: SpecialtyBranchCode): string {
  return SPECIALTY_BRANCHES.find((branch) => branch.code === code)!.slug;
}
