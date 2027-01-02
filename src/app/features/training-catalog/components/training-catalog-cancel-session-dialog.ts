/**
 * Diálogo de confirmación explícita para cancelar una programación de módulo antes de su finalización.
 */
import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import type { AdminModuleSessionApiDto } from '../training-catalog.models';

@Component({
  selector: 'app-training-catalog-cancel-session-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, ErrorNotice, TextFieldComponent],
  templateUrl: './training-catalog-cancel-session-dialog.html',
  host: { class: 'contents' },
})
export class TrainingCatalogCancelSessionDialog {
  /** Muestra la ventana. */
  readonly open = input(false);

  /** Programación candidata a cancelarse. */
  readonly session = input<AdminModuleSessionApiDto | null>(null);

  /** Error RFC 7807 devuelto al intentar cancelar. */
  readonly cancelError = input('');

  /** Indica si la cancelación está en curso. */
  readonly submitting = input(false);

  /** Cierre sin confirmar (volver, X, fondo o Escape). */
  readonly closed = output<void>();

  /** Confirmación explícita con motivo opcional. */
  readonly confirmed = output<string>();

  protected readonly reason = signal('');

  constructor() {
    effect(() => {
      if (this.open()) {
        this.reason.set('');
      }
    });
  }

  /** Emite la confirmación explícita con el motivo recortado. */
  protected onConfirm(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    this.confirmed.emit(this.reason().trim());
  }
}
