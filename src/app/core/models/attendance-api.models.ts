/**
 * Contratos HTTP compartidos: módulos de formación y errores (camelCase, DSC.Application.DTOs).
 */

/** Línea de formación (`training_line`) embebida en el módulo. */
export interface TrainingLineApiDto {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
}

/** `GET api/v1/training-modules` y `GET api/v1/admin/modules`. */
export interface TrainingModuleApiDto {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly trainingLines: readonly TrainingLineApiDto[];
}

/** RFC 7807 Problem Details. */
export interface ProblemDetailsApi {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
}
