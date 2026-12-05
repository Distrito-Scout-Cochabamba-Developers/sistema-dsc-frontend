import { Pipe, PipeTransform } from '@angular/core';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const BOLIVIA_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/La_Paz',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Formatea fechas del contrato como `dd/MM/yyyy` (es-BO).
 *
 * @remarks
 * PROVISIONAL: sustituir por el pipe `dscDate` de `shared/` cuando se cierre #190.
 * Las fechas `yyyy-MM-dd` se formatean sin pasar por `Date` para no desplazarlas;
 * los instantes ISO-8601 se convierten a la zona `America/La_Paz`.
 *
 * @example
 * {{ module.approvalDate | dscDate }}
 */
@Pipe({ name: 'dscDate' })
export class DscDatePipe implements PipeTransform {
  /**
   * @param value - Fecha `yyyy-MM-dd` o instante ISO-8601.
   * @returns La fecha `dd/MM/yyyy`, o cadena vacía si no hay valor.
   */
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const match = ISO_DATE.exec(value) ?? ISO_DATE.exec(BOLIVIA_DATE.format(new Date(value)));
    if (!match) {
      return value;
    }
    const [, year, month, day] = match;
    return `${day}/${month}/${year}`;
  }
}
