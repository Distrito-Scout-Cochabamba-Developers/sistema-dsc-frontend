import { Pipe, PipeTransform } from '@angular/core';

import { boliviaDate, boliviaToday } from '@shared/utils/bolivia-today';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Días de calendario transcurridos hasta hoy en Bolivia: `Hoy`, `Ayer` o `Hace 15 días`.
 *
 * @remarks
 * Acompaña a la fecha visible, no la sustituye. Una fecha futura indica cuánto falta (`Mañana`, `En 15 días`), para que un plazo nunca se lea como
 * vencido. Es un pipe puro: el texto se recalcula al cambiar el valor, no al pasar la medianoche.
 *
 * @example
 * {{ submission.submittedAt | dscDate }} · {{ submission.submittedAt | daysAgo }}
 */
@Pipe({ name: 'daysAgo' })
export class DaysAgoPipe implements PipeTransform {
  /**
   * @param value - Fecha `yyyy-MM-dd`, que no se desplaza, o instante ISO-8601, que pasa a su día en Bolivia.
   * @returns El texto, cadena vacía si no hay valor, o el mismo valor si no es una fecha.
   */
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const instant = new Date(value);
    if (Number.isNaN(instant.getTime())) {
      return value;
    }
    const day = DATE_ONLY.test(value) ? value : boliviaDate(instant);
    const days = (Date.parse(boliviaToday()) - Date.parse(day)) / DAY_MS;
    switch (days) {
      case 0:
        return 'Hoy';
      case 1:
        return 'Ayer';
      case -1:
        return 'Mañana';
      default:
        return days > 0 ? `Hace ${days} días` : `En ${-days} días`;
    }
  }
}
