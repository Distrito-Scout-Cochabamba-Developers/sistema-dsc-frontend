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

/**
 * Candidato a disertante interno (dirigente con cuenta activa) devuelto por
 * `GET /api/v1/admin/instructors/candidates`.
 */
export interface InternalInstructorCandidateApiDto {
  readonly userId: number;
  readonly personId: number;
  readonly fullName: string;
  readonly email: string;
  readonly roles: readonly string[];
}

/**
 * Disertante asignado a una sesión de módulo al programar.
 */
export interface WriteTrainingModuleInstructorDto {
  readonly type: 'INTERNAL' | 'EXTERNAL';
  readonly userId?: number | null;
  readonly personId?: number | null;
  readonly externalName?: string | null;
  readonly externalPhone?: string | null;
  readonly externalInstitution?: string | null;
}

/** Un bloque de `training_module_schedule`. */
export interface WriteTrainingModuleScheduleDto {
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly partNumber: number;
  readonly facilityId?: number | null;
  readonly customLocation?: string | null;
  readonly instructor?: WriteTrainingModuleInstructorDto;
}

/** Body de `POST /api/v1/admin/modules/{id}/sessions`. */
export interface WriteTrainingModuleSessionDto {
  readonly schedules: readonly WriteTrainingModuleScheduleDto[];
  readonly statusCode?: string;
  readonly isRegistrationOpen?: boolean;
  readonly capacity?: number | null;
  readonly instructor?: WriteTrainingModuleInstructorDto;
}

/** Bloque borrador del modal de programación con horario y disertante. */
export interface ConvocatoriaScheduleDraft {
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly instructor: WriteTrainingModuleInstructorDto;
}

/** Draft del modal de programación (uno o más bloques, lugar, cupo y disertante). */
export interface ConvocatoriaDraft {
  readonly isRegistrationOpen: boolean;
  readonly facilityId: number | null;
  readonly customLocation: string;
  readonly capacity: number | null;
  readonly schedules: readonly ConvocatoriaScheduleDraft[];
}
