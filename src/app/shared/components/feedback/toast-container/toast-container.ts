import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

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
 * Pila de toasts fija en la esquina inferior, anunciada con `aria-live` (presentational).
 *
 * @remarks
 * La región viva está siempre en el DOM para que el lector de pantalla anuncie cada toast nuevo.
 * El padre decide qué toasts mostrar y cuándo quitarlos (`dismissed`).
 */
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <ol
      class="pointer-events-none fixed inset-x-4 bottom-4 z-50 m-0 flex list-none flex-col gap-2 p-0 md:inset-x-auto md:right-6 md:w-96"
      role="status"
      aria-live="polite"
      data-testid="toast-region"
    >
      @for (toast of toasts(); track toast.id) {
        <li
          class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-dsc-background p-4 shadow-lg"
          [class]="kindClasses[toast.kind]"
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
        </li>
      }
    </ol>
  `,
})
export class ToastContainer {
  /** Toasts a mostrar, del más antiguo al más reciente. */
  readonly toasts = input.required<readonly ToastItem[]>();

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
