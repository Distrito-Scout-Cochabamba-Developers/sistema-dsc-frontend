import { boliviaDate } from '@shared/utils/bolivia-today';
import {
  formatDateTime,
  formatDateTimeRange,
  type WeekdayStyle,
} from '@shared/utils/format-date';

/** Horario de una sesión: instantes ISO-8601 de inicio y fin. */
export interface SessionSchedule {
  readonly startsAt: string;
  readonly endsAt: string;
}

/** Horario de una programación, con el detalle de sus sesiones cuando la API lo envía. */
export interface ProgrammingSchedule extends SessionSchedule {
  readonly schedules?: readonly SessionSchedule[] | null;
}

/**
 * Fecha y horario de una programación, una línea por sesión.
 *
 * @remarks
 * Sin el detalle de sesiones, una programación que termina otro día muestra su inicio y su fin por
 * separado: no se sabe qué días hay sesión y un rango continuo parecería una sola.
 *
 * @param programming - Programación.
 * @param weekday - Día abreviado o completo.
 */
export function sessionWhen(
  programming: ProgrammingSchedule,
  weekday: WeekdayStyle = 'long',
): readonly string[] {
  const { startsAt, endsAt, schedules } = programming;
  if (schedules?.length) {
    return schedules.map((item) => formatDateTimeRange(item.startsAt, item.endsAt, weekday));
  }
  return boliviaDate(new Date(startsAt)) === boliviaDate(new Date(endsAt))
    ? [formatDateTimeRange(startsAt, endsAt, weekday)]
    : [
        `Empieza: ${formatDateTime(startsAt, weekday)}`,
        `Termina: ${formatDateTime(endsAt, weekday)}`,
      ];
}
