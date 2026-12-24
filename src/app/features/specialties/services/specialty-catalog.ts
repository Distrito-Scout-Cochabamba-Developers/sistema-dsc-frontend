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
}

/** Rama publicada que corresponde a un segmento de URL. */
export function findBranch(slug: string): SpecialtyBranch | undefined {
  return SPECIALTY_BRANCHES.find((branch) => branch.slug === slug);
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

/** URL pública de la insignia; la carpeta sale de la rama para no cruzar homónimas. */
export function badgeUrl(specialty: Pick<Specialty, 'branch' | 'badge'>): string {
  const branch = SPECIALTY_BRANCHES.find(({ code }) => code === specialty.branch)!;
  return `/assets/especialidades/${branch.slug}/${specialty.badge}`;
}
