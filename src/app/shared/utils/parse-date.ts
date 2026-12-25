import { boliviaToday } from '@shared/utils/bolivia-today';

const WEEKDAY_PREFIX = /^(?:dom|lun|mar|mi[eé]|jue|vie|s[aá]b)[a-z]*[.,]?\s*/i;
const YEAR_FIRST = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/;
const DAY_FIRST = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})$/;
const DIGITS_ONLY = /^(\d{2})(\d{2})(\d{4}|\d{2})$/;
const MAX_YEARS_AHEAD = 20;

/**
 * Interpreta una fecha escrita a mano: día, mes y año con `/`, `-`, `.`, espacio o sin separador,
 * con el día de la semana opcional delante (`vie 25/12/26`), o `yyyy-MM-dd`.
 *
 * @remarks
 * Un año de dos cifras es de este siglo, salvo que caiga a más de 20 años en el futuro.
 *
 * @param text - Texto del campo.
 * @param today - Hoy (`yyyy-MM-dd`), referencia para el siglo.
 * @returns La fecha `yyyy-MM-dd`, o `null` si no se entiende o no existe en el calendario.
 */
export function parseDate(text: string, today: string = boliviaToday()): string | null {
  const clean = text.trim().replace(WEEKDAY_PREFIX, '');
  const yearFirst = YEAR_FIRST.exec(clean);
  if (yearFirst) {
    return toIsoDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }
  const dayFirst = DAY_FIRST.exec(clean) ?? DIGITS_ONLY.exec(clean);
  if (!dayFirst) {
    return null;
  }
  const year = Number(dayFirst[3]);
  const fullYear = dayFirst[3]!.length === 2 ? withCentury(year, Number(today.slice(0, 4))) : year;
  return toIsoDate(fullYear, Number(dayFirst[2]), Number(dayFirst[1]));
}

function withCentury(year: number, currentYear: number): number {
  return 2000 + year > currentYear + MAX_YEARS_AHEAD ? 1900 + year : 2000 + year;
}

function toIsoDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists =
    year >= 1000 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date.toISOString().slice(0, 10) : null;
}
