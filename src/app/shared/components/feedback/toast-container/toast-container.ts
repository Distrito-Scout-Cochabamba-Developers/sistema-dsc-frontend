import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

/** Tipo visual de un toast. */
export type ToastKind = 'success' | 'error' | 'info';

/**
 * Toast que pinta el contenedor.
 */
export interface ToastItem {
  /** Identificador que se devuelve en `dismissed`. */
  readonly id: number;
  /** Tipo visual. */
  readonly kind: ToastKind;
  /** Texto del toast. */
  readonly message: string;
}

/**
 * Pila de toasts fija en la esquina inferior (presentational).
 *
 * @remarks
 * Los errores van en una región `alert` y el resto en una `status`; ambas están siempre en el DOM
 * para que el lector de pantalla anuncie cada toast nuevo. Son `display: contents` y cada toast usa
 * su id como `order`, así la pila se ve en orden de llegada aunque mezcle regiones.
 * El padre decide qué toasts mostrar y cuándo quitarlos (`dismissed`).
 */
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <div
      class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 md:inset-x-auto md:right-6 md:w-96"
      data-testid="toast-region"
    >
      @for (live of liveRegions(); track live.role) {
        <div class="contents" [attr.role]="live.role" aria-atomic="false">
          @for (toast of live.toasts; track toast.id) {
            <div
              class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-dsc-background p-4 shadow-lg"
              [class]="kindClasses[toast.kind]"
              [style.order]="toast.id"
              [attr.data-kind]="toast.kind"
              data-testid="toast"
            >
              <svg class="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path [attr.d]="kindIcons[toast.kind]" />
              </svg>
              <p class="m-0 flex-1 text-sm font-medium text-dsc-text" data-testid="toast-message">{{ toast.message }}</p>
              <app-button variant="text" size="md" ariaLabel="Cerrar aviso" data-testid="toast-close" (clicked)="dismissed.emit(toast.id)">
                <svg button-icon-left class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </app-button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  /** Toasts a mostrar, del más antiguo al más reciente. */
  readonly toasts = input.required<readonly ToastItem[]>();

  /** Regiones vivas; `aria-atomic` evita que un toast nuevo repita los anteriores. */
  protected readonly liveRegions = computed(() => [
    { role: 'status', toasts: this.toasts().filter((toast) => toast.kind !== 'error') },
    { role: 'alert', toasts: this.toasts().filter((toast) => toast.kind === 'error') },
  ]);

  /** Id del toast que el usuario cerró. */
  readonly dismissed = output<number>();

  protected readonly kindClasses: Record<ToastKind, string> = {
    success: 'border-dsc-success/40 text-dsc-success',
    error: 'border-dsc-danger/40 text-dsc-danger',
    info: 'border-dsc-primary/40 text-dsc-dark',
  };

  protected readonly kindIcons: Record<ToastKind, string> = {
    success: 'M5 12.5l4.5 4.5L19 7.5',
    error: 'M12 8v5M12 16.5v.5M12 3l9.5 17h-19z',
    info: 'M12 11v6M12 7.5v.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  };
}
