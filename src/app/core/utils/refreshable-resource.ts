import { HttpErrorResponse } from '@angular/common/http';
import { type ResourceRef, inject } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationSkipped, NavigationSkippedCode, Router } from '@angular/router';
import { type Observable, catchError, filter, of, throwError } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';

/** Red o 5xx, también si un error de dominio envuelve la respuesta en `cause`. */
function isTransient(error: unknown): boolean {
  const source = error instanceof Error && !(error instanceof HttpErrorResponse) ? error.cause : error;
  return source instanceof HttpErrorResponse && (source.status === 0 || source.status >= 500);
}

/**
 * Ejecuta una acción cuando se navega a la URL que ya está abierta, por ejemplo desde una
 * notificación: el router no vuelve a crear la pantalla. Requiere contexto de inyección.
 *
 * @param action - Normalmente, volver a pedir los datos de la pantalla.
 */
export function onSameUrlNavigation(action: () => void): void {
  inject(Router)
    .events.pipe(
      filter(
        (event) =>
          event instanceof NavigationSkipped &&
          event.code === NavigationSkippedCode.IgnoredSameUrlNavigation,
      ),
      takeUntilDestroyed(),
    )
    .subscribe(() => action());
}

/**
 * `rxResource` para los datos de una pantalla, que se actualiza al volver a abrir su misma URL.
 * Requiere contexto de inyección.
 *
 * @remarks
 * Si esa actualización falla por red o 5xx, avisa y conserva los datos: reemplazarlos por un error
 * borraría lo que el usuario esté escribiendo. Un 403 o 404 sí los reemplaza.
 *
 * @param options - `params` y `stream`, como en `rxResource`.
 */
export function refreshableResource<T, R = unknown>(options: {
  readonly params?: () => R;
  readonly stream: (request: { readonly params: Exclude<R, undefined> }) => Observable<T>;
}): ResourceRef<T | undefined> {
  const toasts = inject(NotificationToastService);
  let refreshing = false;

  const resource: ResourceRef<T | undefined> = rxResource<T, R>({
    // Sin `params`, un valor fijo: `undefined` dejaría el recurso inactivo.
    params: options.params ?? (() => null as R),
    stream: (request) => {
      const shown = refreshing && resource.hasValue() ? resource.value() : undefined;
      refreshing = false;
      const source = options.stream(request);
      return shown === undefined
        ? source
        : source.pipe(
            catchError((error: unknown) => {
              if (!isTransient(error)) {
                return throwError(() => error);
              }
              toasts.error('No se pudieron actualizar los datos. Se muestran los anteriores.');
              return of(shown);
            }),
          );
    },
  });

  onSameUrlNavigation(() => {
    refreshing = resource.reload();
  });
  return resource;
}
