import type {
  BranchCatalog,
  Specialty,
  SpecialtyCategory,
  SpecialtyCategoryId,
} from '../specialty.models';
import type { ProgressState, StartedState } from './specialty-progress.service';
import { matchesSearch } from './specialty-search';

/** Filtros de la galería de la galería; `null` no restringe. Los de la URL llegan sin validar. */
export interface GalleryFilters {
  readonly category: string | null;
  /** Texto del buscador, tal como se escribió. */
  readonly search: string | null;
  readonly progress: StartedState | null;
}

/** Contenido de la galería tras aplicar los filtros. */
export interface Gallery {
  /** Categorías con fichas en la rama, para ofrecerlas como filtro. */
  readonly categories: readonly SpecialtyCategory[];
  /** Categoría aplicada; `null` cuando se muestran todas. */
  readonly category: SpecialtyCategoryId | null;
  /** Texto buscado, sin espacios en los extremos; vacío cuando no se busca. */
  readonly search: string;
  readonly progress: StartedState | null;
  /** Grupos visibles en el orden del manual, con sus fichas en orden alfabético; vacío si nada coincide. */
  readonly groups: readonly SpecialtyCategory[];
}

const byName = new Intl.Collator('es').compare;

/**
 * Aplica los filtros al catálogo de una rama.
 *
 * Una categoría desconocida o sin fichas equivale a todas, para que un enlace viejo no quede vacío.
 *
 * @param stateOf - Estado del progreso personal de cada ficha.
 */
export function buildGallery(
  catalog: BranchCatalog,
  filters: GalleryFilters,
  stateOf: (specialty: Specialty) => ProgressState,
): Gallery {
  const categories = catalog.categories.filter(({ specialties }) => specialties.length > 0);
  const selected = categories.find(({ id }) => id === filters.category);
  const search = filters.search?.trim() ?? '';
  const { progress } = filters;
  return {
    categories,
    category: selected?.id ?? null,
    search,
    progress,
    groups: (selected ? [selected] : categories)
      .map((category) => ({
        ...category,
        specialties: category.specialties
          .filter(
            (specialty) =>
              matchesSearch(specialty, search) && (!progress || stateOf(specialty) === progress),
          )
          .sort((a, b) => byName(a.name, b.name)),
      }))
      .filter(({ specialties }) => specialties.length > 0),
  };
}
