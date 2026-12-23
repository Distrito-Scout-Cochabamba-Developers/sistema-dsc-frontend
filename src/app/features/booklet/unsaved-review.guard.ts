import type { CanDeactivateFn } from '@angular/router';
import type { Observable } from 'rxjs';

/** Componente de revisión que puede avisar antes de salir si hay observaciones sin guardar. */
export interface CanLeaveReview {
  /** Confirma si puede abandonar la pantalla sin perder observaciones escritas. */
  canLeave(): boolean | Observable<boolean> | Promise<boolean>;
}

/**
 * Guard `canDeactivate` para la pantalla de revisión: evita perder observaciones escritas al
 * navegar hacia otra ruta dentro de la aplicación.
 */
export const unsavedReviewGuard: CanDeactivateFn<CanLeaveReview> = (component) =>
  component.canLeave();
