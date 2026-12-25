import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

/**
 * Confirmación para cancelar la inscripción propia a una programación.
 *
 * Es controlado: el padre decide `open`, hace la petición al recibir `confirmed` y lo cierra.
 */
@Component({
  selector: 'app-cancel-enrollment-dialog',
  imports: [ButtonComponent, DialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <app-dialog [open]="open()" size="md" [dismissible]="!busy()" (closed)="dismissed.emit()">
      <h2 dialog-header class="m-0 text-lg">¿Cancelar tu inscripción?</h2>
      <div class="flex flex-col gap-3 text-sm text-dsc-text">
        <div>
          <p data-testid="cancel-enrollment-module" class="m-0 font-bold break-words">
            {{ moduleName() }}
          </p>
          <ul class="mt-1 mb-0 flex list-none flex-col gap-0.5 p-0 tabular-nums">
            @for (date of dates(); track $index) {
              <li>{{ date }}</li>
            }
          </ul>
        </div>
        <p class="m-0 text-dsc-muted">
          Se libera tu cupo{{ dates().length > 1 ? ' en todas las sesiones' : '' }}. Puedes volver a
          inscribirte mientras haya cupo y la inscripción siga abierta.
        </p>
      </div>
      <app-button
        dialog-footer
        data-testid="cancel-enrollment-keep"
        variant="outline"
        [disabled]="busy()"
        (clicked)="dismissed.emit()"
        >Conservar inscripción</app-button
      >
      <app-button
        dialog-footer
        data-testid="cancel-enrollment-confirm"
        color="danger"
        [loading]="busy()"
        (clicked)="confirmed.emit()"
        >Cancelar inscripción</app-button
      >
    </app-dialog>
  `,
})
export class CancelEnrollmentDialog {
  /** Muestra (`true`) u oculta (`false`) el diálogo. */
  readonly open = input(false);

  /** Módulo de la programación. */
  readonly moduleName = input('');

  /** Fecha y horario de cada sesión, ya formateados. */
  readonly dates = input<readonly string[]>([]);

  /** Petición en curso: no se puede cerrar ni volver a confirmar. */
  readonly busy = input(false);

  /** La persona confirmó la cancelación. */
  readonly confirmed = output<void>();

  /** La persona conserva su inscripción. */
  readonly dismissed = output<void>();
}
