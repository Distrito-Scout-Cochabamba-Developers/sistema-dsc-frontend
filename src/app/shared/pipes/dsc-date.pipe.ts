import { Pipe, PipeTransform } from '@angular/core';

import { formatDate, formatDateTime, type WeekdayStyle } from '@shared/utils/format-date';

/**
 * Fecha con día de la semana, `vie 25/12/26`; ver {@link formatDate}.
 *
 * @example
 * {{ module.approvalDate | dscDate }}
 * {{ session.date | dscDate: 'long' }}
 */
@Pipe({ name: 'dscDate' })
export class DscDatePipe implements PipeTransform {
  /**
   * @param value - Fecha `yyyy-MM-dd` o instante ISO-8601.
   * @param weekday - Día abreviado o completo.
   * @returns La fecha, o cadena vacía si no hay valor.
   */
  transform(value: string | null | undefined, weekday: WeekdayStyle = 'short'): string {
    return value ? formatDate(value, weekday) : '';
  }
}

/**
 * Fecha y hora de Bolivia, `vie 25/12/26, 21:00`; ver {@link formatDateTime}.
 *
 * @example
 * {{ event.at | dscDateTime }}
 */
@Pipe({ name: 'dscDateTime' })
export class DscDateTimePipe implements PipeTransform {
  /**
   * @param value - Instante ISO-8601.
   * @param weekday - Día abreviado o completo.
   * @returns La fecha y hora, o cadena vacía si no hay valor.
   */
  transform(value: string | null | undefined, weekday: WeekdayStyle = 'short'): string {
    return value ? formatDateTime(value, weekday) : '';
  }
}
