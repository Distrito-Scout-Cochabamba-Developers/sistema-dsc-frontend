import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';

import { DatePickerComponent } from '../date-picker/date-picker.component';

/**
 * Valor de fecha y rango horario de un bloque de sesión.
 */
export interface SessionScheduleValue {
  /** Fecha de la sesión en formato `YYYY-MM-DD`. */
  readonly sessionDate: string;
  /** Hora de inicio en formato `HH:mm`. */
  readonly startTime: string;
  /** Hora de fin en formato `HH:mm`. */
  readonly endTime: string;
}

/**
 * Control reutilizable para seleccionar fecha y rango horario (inicio/fin) de un bloque de sesión.
 *
 * Reutiliza {@link DatePickerComponent} para mantener una única iconografía de calendario
 * y soporte de fecha mínima sin acoplarse a lógica de negocio de features.
 */
@Component({
  selector: 'app-session-schedule-picker',
  standalone: true,
  imports: [DatePickerComponent],
  templateUrl: './session-schedule-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class SessionSchedulePickerComponent {
  /** Prefijo único para los `id` de fecha, hora de inicio y hora de fin. */
  readonly idPrefix = input.required<string>();

  /** Valor actual de fecha y rango horario. */
  readonly value = model<SessionScheduleValue>({
    sessionDate: '',
    startTime: '',
    endTime: '',
  });

  /** Fecha mínima permitida en formato `YYYY-MM-DD`. */
  readonly minDate = input<string | undefined>(undefined);

  /** Etiqueta del selector de fecha. */
  readonly dateLabel = input<string>('Fecha');

  /** Etiqueta del campo de hora de inicio. */
  readonly startLabel = input<string>('Inicio');

  /** Etiqueta del campo de hora de fin. */
  readonly endLabel = input<string>('Fin');

  /** Indica si los campos del bloque son obligatorios. */
  readonly required = input<boolean>(false);

  /** Deshabilita todos los campos del bloque. */
  readonly disabled = input<boolean>(false);

  /** Mensaje de error de validación asociado al bloque. */
  readonly errorMessage = input<string>('');

  /** Se emite cada vez que cambia la fecha, la hora de inicio o la hora de fin. */
  readonly scheduleChange = output<SessionScheduleValue>();

  /** Se emite cuando algún campo del bloque pierde el foco. */
  readonly touch = output<void>();

  /**
   * Actualiza un campo del horario desde un evento nativo de entrada.
   *
   * @param field - Propiedad de horario a modificar.
   * @param event - Evento del input de hora.
   */
  protected onTimeInput(field: 'startTime' | 'endTime', event: Event): void {
    const nextValue = (event.target as HTMLInputElement).value;
    this.updateField(field, nextValue);
  }

  /**
   * Actualiza una propiedad del bloque y notifica al componente padre.
   *
   * @param field - Campo modificado.
   * @param fieldValue - Nuevo valor en formato ISO parcial.
   */
  protected updateField(field: keyof SessionScheduleValue, fieldValue: string): void {
    const current = this.value();
    if (current[field] === fieldValue) {
      return;
    }

    const updated: SessionScheduleValue = {
      ...current,
      [field]: fieldValue,
    };
    this.value.set(updated);
    this.scheduleChange.emit(updated);
  }

  /** Propaga la pérdida de foco de los controles internos. */
  protected onTouch(): void {
    this.touch.emit();
  }
}
