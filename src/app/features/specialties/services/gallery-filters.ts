import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import type { BranchCatalog, SpecialtyCategory, SpecialtyCategoryId } from '../specialty.models';

/** Filtros de la galería tal como llegan de la URL, sin validar; `null` no restringe. */
export interface GalleryFilters {
  readonly category: string | null;
}

/** Contenido de la galería tras aplicar los filtros. */
export interface Gallery {
  /** Categorías con fichas en la rama, para ofrecerlas como filtro. */
  readonly categories: readonly SpecialtyCategory[];
  /** Categoría aplicada; `null` cuando se muestran todas. */
  readonly category: SpecialtyCategoryId | null;
  /** Grupos visibles en el orden del manual, con sus fichas en orden alfabético. */
  readonly groups: readonly SpecialtyCategory[];
}

const PARAMS: Readonly<Record<keyof GalleryFilters, string>> = { category: 'categoria' };

const byName = new Intl.Collator('es').compare;

/**
 * Aplica los filtros al catálogo de una rama.
 *
 * Una categoría desconocida o sin fichas equivale a todas, para que un enlace viejo no quede vacío.
 */
export function buildGallery(catalog: BranchCatalog, filters: GalleryFilters): Gallery {
  const categories = catalog.categories.filter(({ specialties }) => specialties.length > 0);
  const selected = categories.find(({ id }) => id === filters.category);
  return {
    categories,
    category: selected?.id ?? null,
    groups: (selected ? [selected] : categories).map((category) => ({
      ...category,
      specialties: [...category.specialties].sort((a, b) => byName(a.name, b.name)),
    })),
  };
}

/**
 * Filtros vigentes de la galería, guardados en la URL para conservarlos al volver de una ficha.
 *
 * @remarks
 * Se provee en la página de la rama porque depende de su ruta.
 */
@Injectable()
export class GalleryFilterState {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  /** Filtros leídos de la URL. */
  readonly filters = computed<GalleryFilters>(() => ({
    category: this.params().get(PARAMS.category),
  }));

  /**
   * Cambia los filtros indicados y conserva los demás.
   *
   * Reemplaza la entrada del historial: «atrás» sale de la galería en vez de deshacer filtros.
   */
  update(changes: Partial<GalleryFilters>): void {
    const queryParams = Object.fromEntries(
      Object.entries(changes).map(([key, value]) => [
        PARAMS[key as keyof GalleryFilters],
        value || null,
      ]),
    );
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
