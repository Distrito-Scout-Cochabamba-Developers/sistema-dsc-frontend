import type {
  BranchCatalog,
  Specialty,
  SpecialtyCategory,
  SpecialtyCategoryId,
} from '../specialty.models';
import type { ProgressState, StartedState } from './specialty-progress.service';
import { matchesSearch } from './specialty-search';

/** Motivo por el que la galería quedó vacía tras aplicar los filtros. */
export type EmptyGalleryReason = 'search' | 'no-started' | 'progress';

/** Filtros de la galería; `null` no restringe. Los de la URL llegan sin validar. */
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
  /** Cantidad total de fichas visibles tras aplicar los filtros. */
  readonly matches: number;
  /** Motivo del vacío cuando no hay coincidencias; `null` si hay resultados o la rama no tiene fichas. */
  readonly emptyReason: EmptyGalleryReason | null;
}

const byName = new Intl.Collator('es').compare;

/**
 * Aplica los filtros al catálogo de una rama y determina en una sola pasada el recuento y el
 * motivo del vacío si no hubo coincidencias.
 *
 * Una categoría desconocida o sin fichas equivale a todas, para que un enlace viejo no quede vacío.
 *
 * @param catalog - Catálogo publicado de la rama.
 * @param filters - Filtros de categoría, búsqueda y progreso personal.
 * @param stateOf - Estado del progreso personal de cada ficha.
 * @returns Grupos visibles, recuento total y motivo del vacío cuando no hay resultados.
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

  let matches = 0;
  let hiddenByProgress = false;
  const groups: SpecialtyCategory[] = [];

  for (const category of selected ? [selected] : categories) {
    const visible: Specialty[] = [];
    for (const specialty of category.specialties) {
      if (!matchesSearch(specialty, search)) continue;
      if (!progress || stateOf(specialty) === progress) {
        visible.push(specialty);
      } else {
        hiddenByProgress = true;
      }
    }
    if (visible.length > 0) {
      visible.sort((a, b) => byName(a.name, b.name));
      matches += visible.length;
      groups.push({ ...category, specialties: visible });
    }
  }

  let emptyReason: EmptyGalleryReason | null = null;
  if (matches === 0 && categories.length > 0) {
    if (!hiddenByProgress) {
      emptyReason = 'search';
    } else {
      const anyStarted = categories.some(({ specialties }) =>
        specialties.some((specialty) => stateOf(specialty) !== 'not-started'),
      );
      emptyReason = anyStarted ? 'progress' : 'no-started';
    }
  }

  return {
    categories,
    category: selected?.id ?? null,
    search,
    progress,
    groups,
    matches,
    emptyReason,
  };
}
