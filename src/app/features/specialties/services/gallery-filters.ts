import { Location } from '@angular/common';
import { Injectable, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import type {
  BranchCatalog,
  Specialty,
  SpecialtyCategory,
  SpecialtyCategoryId,
} from '../specialty.models';
import { PROGRESS_LABELS, type ProgressState, type StartedState } from './specialty-progress';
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

const PROGRESS_KEY = 'progreso';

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

/**
 * Filtros vigentes de la galería, conservados al volver de una ficha y al recargar.
 *
 * @remarks
 * Categoría y búsqueda van en la URL. El progreso es privado: va en el estado de la entrada del
 * historial, que no se copia con el enlace. Se provee en la página de la rama porque depende de su ruta.
 */
@Injectable()
export class GalleryFilterState {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly path = toSignal(this.route.paramMap, { requireSync: true });

  private readonly current = linkedSignal<GalleryFilters>(() => {
    this.path(); // Cambiar de rama sin cambiar los parámetros también cambia de entrada.
    return {
      category: this.params().get('categoria'),
      search: this.params().get('buscar'),
      progress: readProgress(this.location.getState()),
    };
  });

  /** Filtros de la entrada actual, con los cambios recientes aplicados sin esperar a la navegación. */
  readonly filters = this.current.asReadonly();

  /**
   * Cambia los filtros indicados y conserva los demás.
   *
   * Reemplaza la entrada del historial: «atrás» sale de la galería en vez de deshacer filtros.
   */
  update(changes: Partial<GalleryFilters>): void {
    const filters = { ...this.current(), ...changes };
    this.current.set(filters);
    // Se escriben todos: una navegación aún en curso se cancela y perdería su cambio.
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { categoria: filters.category || null, buscar: filters.search || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      state: { [PROGRESS_KEY]: filters.progress },
      // El progreso no cambia la URL y el router ignoraría la navegación.
      onSameUrlNavigation: 'reload',
      scroll: 'manual',
    });
  }
}

/** Filtro de progreso guardado en una entrada del historial, o `null` si no hay uno válido. */
function readProgress(state: unknown): StartedState | null {
  const value = (state as Record<string, unknown> | null)?.[PROGRESS_KEY];
  return typeof value === 'string' && Object.hasOwn(PROGRESS_LABELS, value)
    ? (value as StartedState)
    : null;
}
