import {
  SPECIALTY_BRANCHES,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
} from '../specialty.models';

/** URL pública de la insignia; la carpeta sale de la rama para no cruzar homónimas. */
export function badgeUrl(specialty: Pick<Specialty, 'branch' | 'badge'>): string {
  return `/assets/especialidades/${findByCode(specialty.branch).slug}/${specialty.badge}`;
}

/** URL pública del emblema de la rama. */
export function emblemUrl({ slug }: SpecialtyBranch): string {
  return `/assets/ramas/${slug}.svg`;
}

/** Ruta de la galería de una rama. */
export function branchPath({ slug }: Pick<SpecialtyBranch, 'slug'>): string {
  return `/especialidades/${slug}`;
}

/** Ruta de la ficha dentro de su propia rama. */
export function specialtyPath(specialty: Pick<Specialty, 'branch' | 'slug'>): string {
  return `${branchPath(findByCode(specialty.branch))}/${specialty.slug}`;
}

function findByCode(code: SpecialtyBranchCode): SpecialtyBranch {
  return SPECIALTY_BRANCHES.find((branch) => branch.code === code)!;
}
