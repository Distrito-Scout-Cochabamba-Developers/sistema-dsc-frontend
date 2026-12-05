// PROVISIONAL(#190): reemplazar por la utilidad de fecha compartida y borrar este archivo.
const BOLIVIA_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/La_Paz',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Fecha calendario en Bolivia de un instante.
 *
 * @returns Fecha en formato `yyyy-MM-dd`.
 */
export function boliviaDate(instant: Date): string {
  return BOLIVIA_DATE.format(instant);
}

/**
 * Fecha de hoy en Bolivia, la misma referencia que usa el backend para rechazar fechas futuras.
 *
 * @returns Fecha en formato `yyyy-MM-dd`.
 */
export function boliviaToday(): string {
  return boliviaDate(new Date());
}
