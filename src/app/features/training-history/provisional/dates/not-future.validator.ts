import { type SchemaPath, type SchemaPathRules, validate } from '@angular/forms/signals';

import { boliviaToday } from './bolivia-today';

/** Opciones del validador {@link notFuture}. */
export interface NotFutureOptions {
  /** Mensaje del error; por defecto uno genérico. */
  readonly message?: string;
}

// PROVISIONAL(#190): reemplazar por el validador compartido y borrar este archivo.
/**
 * Valida en Signal Forms que una fecha `yyyy-MM-dd` no sea posterior a hoy en Bolivia.
 * El campo vacío es válido: la obligatoriedad se declara aparte con `required`.
 *
 * @param path - Campo de fecha del esquema.
 * @param options - Mensaje propio del error `notFuture`.
 */
export function notFuture(
  path: SchemaPath<string, SchemaPathRules.Supported>,
  options?: NotFutureOptions,
): void {
  validate(path, ({ value }) => {
    const date = value();
    return date && date > boliviaToday()
      ? { kind: 'notFuture', message: options?.message ?? 'La fecha no puede ser futura.' }
      : undefined;
  });
}
