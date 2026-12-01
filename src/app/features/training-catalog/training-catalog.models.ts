/**
 * Contratos del catálogo de módulos administrativo y del alta de programaciones.
 */

import type { TrainingLineApiDto } from '@core/models/attendance-api.models';

/** Alias del DTO de línea usado en el select/checkboxes. */
export type CatalogTrainingLineDto = TrainingLineApiDto;

/** Sede o ambiente disponible para programar sesiones (`GET /api/v1/admin/facilities`). */
export interface FacilityApiDto {
  readonly id: number;
  readonly code: string | null;
  readonly name: string;
  readonly physicalAddress: string | null;
  readonly capacity: number | null;
  readonly facilityTypeCode: string | null;
  readonly facilityTypeName: string | null;
}

/** Body de POST/PUT de `training_module`. */
export interface WriteTrainingModuleDto {
  name: string;
  description: string;
  trainingLineCodes: string[];
}

/** Un bloque de `training_module_schedule`. */
export interface WriteTrainingModuleScheduleDto {
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly partNumber: number;
  readonly facilityId?: number | null;
  readonly customLocation?: string | null;
}

/** Body de `POST /api/v1/admin/modules/{id}/sessions`. */
export interface WriteTrainingModuleSessionDto {
  readonly schedules: readonly WriteTrainingModuleScheduleDto[];
  readonly statusCode?: string;
  readonly isRegistrationOpen?: boolean;
  readonly capacity?: number | null;
}

/** Draft del modal de programación (uno o más bloques, lugar y cupo). */
export interface ConvocatoriaDraft {
  readonly isRegistrationOpen: boolean;
  readonly facilityId: number | null;
  readonly customLocation: string;
  readonly capacity: number | null;
  readonly schedules: readonly {
    readonly sessionDate: string;
    readonly startTime: string;
    readonly endTime: string;
  }[];
}
