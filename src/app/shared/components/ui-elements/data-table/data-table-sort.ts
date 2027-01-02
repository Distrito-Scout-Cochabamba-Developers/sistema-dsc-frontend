/** Valor por el que se ordena una fila; `null`, `undefined`, `''` y fechas inválidas son «sin valor». */
export type DataTableSortValue = string | number | boolean | Date | null | undefined;

/** Orden vigente de la tabla. */
export interface DataTableSort {
  /** Clave de la columna ordenada. */
  readonly key: string;
  /** Sentido del orden. */
  readonly direction: 'asc' | 'desc';
}

const ISO_DATE_OR_INSTANT =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const SPANISH = new Intl.Collator('es', { numeric: true });

function toComparable(value: unknown): number | string | null {
  if (typeof value === 'string') {
    const text = value.trim();
    const instant = ISO_DATE_OR_INSTANT.test(text) ? Date.parse(text) : NaN;
    return Number.isNaN(instant) ? text || null : instant;
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value instanceof Date) {
    const number = Number(value);
    return Number.isNaN(number) ? null : number;
  }
  return null;
}

function compare(a: number | string, b: number | string): number {
  if (typeof a === 'string' && typeof b === 'string') {
    return SPANISH.compare(a, b);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a < b ? -1 : Number(a > b);
  }
  return typeof a === 'number' ? -1 : 1;
}

/**
 * Copia ordenada de las filas: números y fechas por magnitud, textos según el español.
 * Los empates conservan el orden recibido y las filas sin valor quedan al final en ambos sentidos.
 *
 * @param rows - Filas originales; no se modifican.
 * @param valueOf - Valor de orden de cada fila. Un texto ISO-8601 se compara como fecha.
 * @param direction - Sentido del orden.
 */
export function sortRows<T>(
  rows: readonly T[],
  valueOf: (row: T) => unknown,
  direction: DataTableSort['direction'],
): readonly T[] {
  const sign = direction === 'asc' ? 1 : -1;
  return rows
    .map((row) => ({ row, value: toComparable(valueOf(row)) }))
    .sort((a, b) => {
      if (a.value === null || b.value === null) {
        return Number(a.value === null) - Number(b.value === null);
      }
      return sign * compare(a.value, b.value);
    })
    .map(({ row }) => row);
}
