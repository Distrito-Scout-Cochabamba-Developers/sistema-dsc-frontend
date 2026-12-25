import { Location } from '@angular/common';
import { Injectable, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import type { GalleryFilters } from './gallery-filters';
import { PROGRESS_LABELS, type StartedState } from './specialty-progress.service';

const PROGRESS_KEY = 'progreso';

/**
 * Filtros vigentes de la galería, conservados al volver de una ficha y al recargar.
 *
 * @remarks
 * Categoría y búsqueda van en la URL. El progreso es privado: va en el estado de la entrada del
 * historial, que no se copia con el enlace. Se provee en la página de la rama porque depende de su ruta.
 */
@Injectable()
export class GalleryFiltersService {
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
