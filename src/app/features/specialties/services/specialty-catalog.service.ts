import { Injectable } from '@angular/core';

import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
} from '../specialty.models';
import { listSpecialties } from './branch-specialties';

export {
  findAliasTarget,
  findBranch,
  findRetired,
  findSpecialty,
} from '../specialty-continuity';

const LOADERS: Record<SpecialtyBranchCode, () => Promise<BranchCatalog>> = {
  CUBS: () => import('../data/cubs/cubs.catalog').then((m) => m.CUBS_CATALOG),
  SCOUTS: () => import('../data/scouts/scouts.catalog').then((m) => m.SCOUTS_CATALOG),
};

/** Rama y cantidad de fichas publicadas en ella. */
export interface BranchCount {
  readonly branch: SpecialtyBranch;
  readonly count: number;
}

/** Ordena el resumen por edad y excluye las ramas que solo conservan fichas retiradas. */
export function publishedBranches(
  summary: Readonly<Record<SpecialtyBranchCode, { readonly count: number }>>,
): readonly BranchCount[] {
  return SPECIALTY_BRANCHES.map((branch) => ({ branch, count: summary[branch.code].count })).filter(
    ({ count }) => count > 0,
  );
}

/**
 * Acceso al catálogo de especialidades.
 *
 * @remarks
 * Cada rama es un chunk propio que se descarga al consultarla. No importar `data/` desde la app
 * por otra vía: el contenido acabaría en otro bundle.
 */
@Injectable({ providedIn: 'root' })
export class SpecialtyCatalogService {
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
   * @throws {TypeError} Si no se puede descargar el resumen generado al validar el catálogo.
   */
  async loadBranchCounts(): Promise<readonly BranchCount[]> {
    const { SPECIALTY_SUMMARY } = await import('../specialty-summary.generated');
    return publishedBranches(SPECIALTY_SUMMARY);
  }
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
