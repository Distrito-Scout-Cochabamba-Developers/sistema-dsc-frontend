import { type SchemaPath, type SchemaPathRules, validate } from '@angular/forms/signals';

/** Opciones del validador {@link endNotBeforeStart}. */
export interface EndNotBeforeStartOptions {
  /** Mensaje del error; por defecto uno genérico. */
  readonly message?: string;
}

/**
 * Valida en Signal Forms que una fecha de fin `yyyy-MM-dd` no sea anterior a la de inicio.
 * El error queda en el campo de fin y se recalcula al cambiar cualquiera de las dos fechas.
 * Acepta fechas iguales y cualquiera de los dos campos vacío: la obligatoriedad se declara aparte
 * con `required`.
 *
 * @param end - Campo de la fecha de fin, que recibe el error.
 * @param start - Campo de la fecha de inicio.
 * @param options - Mensaje propio del error `endNotBeforeStart`.
 */
export function endNotBeforeStart(
  end: SchemaPath<string, SchemaPathRules.Supported>,
  start: SchemaPath<string, SchemaPathRules.Supported>,
  options?: EndNotBeforeStartOptions,
): void {
  validate(end, ({ value, valueOf }) => {
    const endDate = value();
    const startDate = valueOf(start);
    return endDate && startDate && endDate < startDate
      ? {
          kind: 'endNotBeforeStart',
          message: options?.message ?? 'La fecha de fin no puede ser anterior a la de inicio.',
        }
      : undefined;
  });
}
