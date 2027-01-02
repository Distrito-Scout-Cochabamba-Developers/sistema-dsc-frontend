/**
 * Confirmación modal para eliminar un módulo del catálogo de módulos.
 */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

@Component({
  selector: 'app-training-catalog-delete-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, ErrorNotice],
  templateUrl: './training-catalog-delete-dialog.html',
  host: { class: 'contents' },
})
export class TrainingCatalogDeleteDialog {
  /** Muestra la ventana. */
  readonly open = input(false);

  /** Módulo a eliminar. */
  readonly module = input<TrainingModuleApiDto | null>(null);

  /** Error RFC 7807 de un intento de borrar. */
  readonly deleteError = input('');

  /** True mientras DELETE está en curso. */
  readonly submitting = input(false);

  /** Cierre (cancelar, X, fondo o Escape). */
  readonly closed = output<void>();

  /** El usuario confirmó el borrado. */
  readonly confirmed = output<void>();
}
