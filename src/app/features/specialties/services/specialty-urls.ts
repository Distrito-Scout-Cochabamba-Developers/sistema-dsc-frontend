import {
  SPECIALTY_BRANCHES,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
} from '../specialty.models';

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
