// PROVISIONAL(#190): reemplazar por la utilidad de fecha compartida y borrar este archivo.
/**
 * Fecha de hoy en Bolivia, la misma referencia que usa el backend para rechazar fechas futuras.
 *
 * @returns Fecha en formato `yyyy-MM-dd`.
 */
export function boliviaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
}
