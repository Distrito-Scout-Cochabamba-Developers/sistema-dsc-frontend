import type { BranchCatalog, Specialty } from '../specialty.models';

/** Especialidades de la rama en el orden del manual. */
export function listSpecialties(catalog: BranchCatalog): readonly Specialty[] {
  return catalog.categories.flatMap(({ specialties }) => specialties);
}
