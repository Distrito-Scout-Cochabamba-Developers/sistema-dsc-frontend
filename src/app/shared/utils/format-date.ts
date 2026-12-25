import { boliviaDate } from '@shared/utils/bolivia-today';

/** Día de la semana: `short` para tablas y texto corrido, `long` para fechas que se deciden. */
export type WeekdayStyle = 'short' | 'long';

const WEEKDAYS: Readonly<Record<WeekdayStyle, readonly string[]>> = {
  short: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  long: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const BOLIVIA_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/La_Paz',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Formato único de fecha de la interfaz: día de la semana y `dd/mm/yy`.
 *
 * @param value - Fecha `yyyy-MM-dd`, que no se desplaza, o instante ISO-8601, que pasa a hora de Bolivia.
 * @param weekday - Día abreviado (`vie 26/12/26`) o completo (`Viernes 26/12/26`).
 * @returns La fecha, o el mismo valor si no es una fecha.
 */
export function formatDate(value: string, weekday: WeekdayStyle = 'short'): string {
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) {
    return value;
  }
  const [, year, month, day] = (ISO_DATE.exec(value) ?? ISO_DATE.exec(boliviaDate(instant)))!;
  const weekdayIndex = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))).getUTCDay();
  return `${WEEKDAYS[weekday][weekdayIndex]} ${day}/${month}/${year!.slice(-2)}`;
}

/**
 * Hora de Bolivia de un instante, en 24 horas (`21:00`).
 *
 * @param instant - Instante ISO-8601.
 */
export function formatTime(instant: string): string {
  return BOLIVIA_TIME.format(new Date(instant));
}

/**
 * Fecha y hora de Bolivia de un instante (`vie 26/12/26, 21:00`).
 *
 * @param instant - Instante ISO-8601.
 * @param weekday - Día abreviado o completo.
 */
export function formatDateTime(instant: string, weekday: WeekdayStyle = 'short'): string {
  return `${formatDate(instant, weekday)}, ${formatTime(instant)}`;
}

/**
 * Fecha y horario de una sesión (`vie 26/12/26, 21:00 a 22:30`); repite la fecha si termina otro día.
 *
 * @param startsAt - Inicio, instante ISO-8601.
 * @param endsAt - Fin, instante ISO-8601.
 * @param weekday - Día abreviado o completo.
 */
export function formatDateTimeRange(
  startsAt: string,
  endsAt: string,
  weekday: WeekdayStyle = 'short',
): string {
  const sameDay = boliviaDate(new Date(startsAt)) === boliviaDate(new Date(endsAt));
  const end = sameDay ? formatTime(endsAt) : formatDateTime(endsAt, weekday);
  return `${formatDateTime(startsAt, weekday)} a ${end}`;
}
