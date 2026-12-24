import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';

import { ButtonComponent, type ButtonColor } from '@shared/components/buttons/button/button.component';
import { TextareaComponent } from '@shared/components/form-controls/textarea/textarea.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

let nextReasonDialogId = 0;

/**
 * Diálogo de confirmación con campo de motivo, sobre `app-dialog`.
 *
 * Proyecta el mensaje como contenido. Con `reasonRequired` el botón de confirmar queda
 * deshabilitado mientras el motivo esté vacío (solo espacios cuenta como vacío). Es controlado:
 * el padre decide `open` y lo pone en `false` al recibir `confirmed` o `cancelled`. El motivo se
 * vacía cada vez que se abre. Con `busy` no se puede cancelar ni editar mientras se guarda.
 *
 * @example
 * <app-reason-dialog
 *   [open]="abierto()"
 *   title="Corregir asistencia"
 *   [reasonRequired]="false"
 *   [busy]="guardando()"
 *   (confirmed)="guardar($event)"
 *   (cancelled)="abierto.set(false)"
 * >
 *   <p>Se guardarán los cambios de la lista.</p>
 * </app-reason-dialog>
 */
@Component({
  selector: 'app-reason-dialog',
  imports: [ButtonComponent, DialogComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <app-dialog [open]="open()" size="md" [dismissible]="!busy()" (closed)="cancel()">
      <h2 dialog-header class="m-0">{{ title() }}</h2>
      <div class="flex flex-col gap-4">
        <div class="text-sm text-dsc-muted"><ng-content /></div>
        <app-textarea
          [inputId]="reasonId"
          [label]="fieldLabel()"
          [(value)]="reason"
          [maxLength]="maxLength()"
          [required]="reasonRequired()"
          [disabled]="busy()"
          [hint]="reasonHint()"
          [placeholder]="reasonPlaceholder()"
        />
      </div>
      <app-button
        dialog-footer
        data-testid="reason-dialog-cancel"
        variant="outline"
        [disabled]="busy()"
        (clicked)="cancel()"
      >{{ cancelLabel() }}</app-button>
      <app-button
        dialog-footer
        data-testid="reason-dialog-confirm"
        [color]="confirmColor()"
        [disabled]="!canConfirm()"
        [loading]="busy()"
        (clicked)="confirm()"
      >{{ confirmLabel() }}</app-button>
    </app-dialog>
  `,
})
export class ReasonDialogComponent {
  /** Muestra (`true`) u oculta (`false`) el diálogo. */
  readonly open = input(false);

  /** Título del diálogo. */
  readonly title = input.required<string>();

  /** Si es `true`, no se puede confirmar con el motivo vacío. */
  readonly reasonRequired = input(true);

  /** Cantidad máxima de caracteres del motivo. */
  readonly maxLength = input(255);

  /** Etiqueta del campo de motivo; si es opcional se le añade "(opcional)". */
  readonly reasonLabel = input('Motivo');

  /** Texto de ayuda bajo el campo de motivo. */
  readonly reasonHint = input('');

  /** Placeholder del campo de motivo. */
  readonly reasonPlaceholder = input('');

  /** Texto del botón de confirmar. */
  readonly confirmLabel = input('Confirmar');

  /** Texto del botón de cancelar. */
  readonly cancelLabel = input('Cancelar');

  /** Color del botón de confirmar; `danger` para acciones destructivas. */
  readonly confirmColor = input<ButtonColor>('primary');

  /** Acción en curso: confirmar muestra carga y no se puede cancelar, cerrar ni editar el motivo. */
  readonly busy = input(false);

  /** El usuario confirmó; emite el motivo sin espacios sobrantes (cadena vacía si es opcional y no lo escribió). */
  readonly confirmed = output<string>();

  /** El usuario canceló (botón cancelar, Esc, botón de cerrar o clic en el fondo). */
  readonly cancelled = output<void>();

  protected readonly reasonId = `app-reason-dialog-reason-${nextReasonDialogId++}`;
  protected readonly reason = linkedSignal({ source: this.open, computation: () => '' });

  protected readonly fieldLabel = computed(() =>
    this.reasonRequired() ? this.reasonLabel() : `${this.reasonLabel()} (opcional)`,
  );

  protected readonly canConfirm = computed(() => {
    const trimmed = this.reason().trim();
    if (this.busy() || trimmed.length > this.maxLength()) {
      return false;
    }
    return !this.reasonRequired() || trimmed.length > 0;
  });

  protected confirm(): void {
    if (this.canConfirm()) {
      this.confirmed.emit(this.reason().trim());
    }
  }

  protected cancel(): void {
    if (!this.busy()) {
      this.cancelled.emit();
    }
  }
}
