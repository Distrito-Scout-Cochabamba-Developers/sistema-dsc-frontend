import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';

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

/** Errores de un bloque, cada uno bajo su campo. */
export interface SessionScheduleErrors {
  readonly date?: string;
  readonly start?: string;
  readonly end?: string;
}

const DEFAULT_DURATION_MINUTES = 90;
const END_STEP_MINUTES = 15;
const LAST_MINUTE = 24 * 60 - 1;

/**
 * Control reutilizable para seleccionar fecha y rango horario (inicio/fin) de un bloque de sesión.
 *
 * Al cambiar el inicio, el fin pasa a hora y media después; solo se ofrecen fines posteriores al inicio.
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

  /** Errores de validación por campo. */
  readonly errors = input<SessionScheduleErrors>({});

  /** Se emite cada vez que cambia la fecha, la hora de inicio o la hora de fin. */
  readonly scheduleChange = output<SessionScheduleValue>();

  /** Se emite cuando algún campo del bloque pierde el foco. */
  readonly touch = output<void>();

  protected readonly endOptions = computed(() => {
    const { startTime, endTime } = this.value();
    const start = toMinutes(startTime);
    const current = toMinutes(endTime);
    const minutes = new Set<number>();
    if (start !== null) {
      for (let end = start + END_STEP_MINUTES; end < LAST_MINUTE; end += END_STEP_MINUTES) {
        minutes.add(end);
      }
      if (start < LAST_MINUTE) {
        minutes.add(LAST_MINUTE);
      }
    }
    if (current !== null && (start === null || current > start)) {
      minutes.add(current);
    }
    return [...minutes]
      .sort((a, b) => a - b)
      .map((value) => ({ value: toTime(value), label: toTimeLabel(value) }));
  });

  /**
   * Actualiza un campo del horario desde un evento nativo de entrada.
   *
   * @param field - Propiedad de horario a modificar.
   * @param event - Evento del input de hora.
   */
  protected onTimeInput(field: 'startTime' | 'endTime', event: Event): void {
    const nextValue = (event.target as HTMLInputElement | HTMLSelectElement).value;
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
      ...(field === 'startTime' ? { endTime: defaultEnd(fieldValue, current.endTime) } : {}),
    };
    this.value.set(updated);
    this.scheduleChange.emit(updated);
  }

  /** Propaga la pérdida de foco de los controles internos. */
  protected onTouch(): void {
    this.touch.emit();
  }
}

function defaultEnd(startTime: string, currentEnd: string): string {
  const start = toMinutes(startTime);
  if (start === null) {
    return currentEnd;
  }
  return start < LAST_MINUTE ? toTime(Math.min(start + DEFAULT_DURATION_MINUTES, LAST_MINUTE)) : '';
}

function toMinutes(time: string): number | null {
  const match = /^(\d{2}):(\d{2})/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function toTime(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Usa el idioma del navegador, igual que el campo nativo de hora de inicio. */
function toTimeLabel(minutes: number): string {
  return new Date(2000, 0, 1, 0, minutes).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
