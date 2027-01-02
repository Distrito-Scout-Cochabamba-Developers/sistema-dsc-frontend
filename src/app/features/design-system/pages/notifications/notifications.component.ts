import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ToastContainer } from '@shared/components/feedback/toast-container/toast-container';

/**
 * Página del showcase con los toasts de `NotificationToastService`.
 *
 * @remarks
 * El design system vive fuera de `MainLayout`, así que monta su propio `app-toast-container`.
 */
@Component({
  selector: 'app-design-system-notifications',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, ToastContainer],
  template: `
    <div class="space-y-10 pb-10">
      <header class="space-y-2">
        <h1 class="text-3xl font-bold tracking-tight text-dsc-text">Notificaciones</h1>
        <p class="text-sm text-dsc-muted">
          Toasts globales de éxito, error e información. Se apilan, se cierran solos tras la duración
          configurada (en pausa con el puntero o el foco encima) y también a mano; se anuncian con <code>aria-live</code>.
        </p>
      </header>

      <section class="space-y-4">
        <h2 class="text-lg font-semibold text-dsc-text">Toasts</h2>
        <div class="flex flex-wrap gap-3">
          <app-button color="success" (clicked)="toasts.success('Lista de asistencia guardada.')">Éxito</app-button>
          <app-button color="danger" (clicked)="toasts.error('No se pudo guardar la lista. Intenta de nuevo.')">Error</app-button>
          <app-button variant="outline" (clicked)="toasts.info('La sesión ya tiene la lista anotada.')">Información</app-button>
          <app-button variant="text" (clicked)="toasts.info('Este aviso no se cierra solo.', { durationMs: null })">
            Sin cierre automático
          </app-button>
        </div>
      </section>
    </div>

    <app-toast-container
      [toasts]="toasts.toasts()"
      (dismissed)="toasts.dismiss($event)"
      (heldChange)="$event ? toasts.pause() : toasts.resume()"
    />
  `,
})
export class NotificationsComponent {
  protected readonly toasts = inject(NotificationToastService);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.toasts.resume());
  }
}
