/**
 * Contratos del catálogo de módulos administrativo y del alta de programaciones.
 */

import type { TrainingLineApiDto, TrainingModuleApiDto } from '@core/models/attendance-api.models';

/** Alias del DTO de línea usado en el select/checkboxes. */
export type CatalogTrainingLineDto = TrainingLineApiDto;

/** Lugar donde se realizan sesiones presenciales (`/api/v1/admin/facilities`). */
export interface FacilityApiDto {
  readonly id: number;
  readonly name: string;
  /** Personas que caben; `null` si no limita el cupo. */
  readonly capacity: number | null;
  /** Desactivado: no se ofrece al programar, pero conserva su historial. */
  readonly isActive: boolean;
  /** Ya se usó: solo puede desactivarse. */
  readonly isUsed: boolean;
}

/** Programación vigente cuyo cupo supera la capacidad de su lugar. */
export interface ExceedingSessionApiDto {
  readonly id: number;
  readonly moduleName: string;
  readonly startsAt: string;
  readonly capacity: number | null;
}

/** Respuesta de `PUT /api/v1/admin/facilities/{id}`; las programaciones solo se avisan, no cambian. */
export interface UpdatedFacilityApiDto extends FacilityApiDto {
  readonly exceedingSessions?: readonly ExceedingSessionApiDto[];
}

/** Body de alta o edición de un lugar. */
export interface WriteFacilityDto {
  readonly name: string;
  readonly capacity: number | null;
  readonly isActive?: boolean;
}

/** Nivel cuyo mínimo obligatorio supera los elegibles que quedan en su línea. */
export interface UnreachableLevelApiDto {
  readonly code: string;
  readonly name: string;
  readonly trainingLineCode: string;
  readonly minMandatoryModulesCount: number;
  readonly eligibleInLineCount: number;
}

/** Respuesta de `PUT /api/v1/admin/modules/{id}`; los niveles solo informan, el cambio ya se guardó. */
export interface UpdatedTrainingModuleApiDto extends TrainingModuleApiDto {
  readonly unreachableLevels?: readonly UnreachableLevelApiDto[];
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

/** Modalidad de una sesión. */
export type SessionModality = 'IN_PERSON' | 'VIRTUAL';

/** Un bloque de `training_module_schedule`. */
export interface WriteTrainingModuleScheduleDto {
  readonly id?: number | undefined;
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly partNumber: number;
  readonly facilityId?: number | null;
  readonly customLocation?: string | null;
  readonly modality: SessionModality;
  readonly instructor: WriteTrainingModuleInstructorDto;
}

/** Body de `POST /api/v1/admin/modules/{id}/sessions` y `PUT /api/v1/admin/sessions/{id}`. */
export interface WriteTrainingModuleSessionDto {
  readonly schedules: readonly WriteTrainingModuleScheduleDto[];
  readonly statusCode?: string;
  readonly isRegistrationOpen?: boolean;
  readonly capacity?: number | null;
}

/** Body opcional al cancelar una programación o una de sus sesiones. */
export interface CancelTrainingModuleSessionDto {
  readonly reason?: string | null;
}

/** Disertante asignado a un bloque horario en la respuesta administrativa. */
export interface AdminSessionInstructorApiDto {
  readonly type: 'INTERNAL' | 'EXTERNAL';
  readonly fullName: string;
  readonly phone: string | null;
  readonly institution: string | null;
  readonly personId: number | null;
  readonly userId: number | null;
  readonly partNumber: number | null;
}

/** Bloque horario detallado de una programación devuelta para administración. */
export interface AdminModuleScheduleApiDto {
  readonly id: number;
  readonly partNumber: number;
  readonly partTitle: string | null;
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly facilityId: number | null;
  readonly facilityName: string | null;
  readonly customLocation: string | null;
  readonly modality: SessionModality;
  readonly status: 'SCHEDULED' | 'CANCELLED';
  readonly cancelledAt: string | null;
  readonly cancelledBy: string | null;
  readonly cancellationReason: string | null;
  readonly instructor: AdminSessionInstructorApiDto | null;
}

/** Programación administrativa de un módulo (`GET /api/v1/admin/sessions`). */
export interface AdminModuleSessionApiDto {
  readonly id: number;
  readonly trainingModuleId: number;
  readonly moduleName: string;
  readonly schedules: readonly AdminModuleScheduleApiDto[];
  readonly capacity: number | null;
  readonly enrolledCount: number;
  readonly status: string;
  readonly isRegistrationOpen: boolean;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly isEditable: boolean;
  /** Solo al editar: personas cuya inscripción se canceló porque ahora son disertantes. */
  readonly cancelledEnrollments?: readonly string[] | null;
}

/**
 * Determina si una programación sigue siendo editable en el cliente considerando la bandera del servidor,
 * su estado (`FINISHED` / `CANCELLED`) y el fin de la última sesión respecto al reloj actual.
 *
 * @param session - Programación administrativa.
 * @param now - Reloj de referencia.
 * @returns `true` cuando la programación aún puede editarse.
 */
export function isAdminSessionEditable(
  session: AdminModuleSessionApiDto,
  now: Date = new Date(),
): boolean {
  if (!session.isEditable) {
    return false;
  }
  if (session.status === 'FINISHED' || session.status === 'CANCELLED') {
    return false;
  }
  const endsAtMs = Date.parse(session.endsAt);
  if (Number.isNaN(endsAtMs)) {
    return false;
  }
  return now.getTime() < endsAtMs;
}

/**
 * Mensaje legible del motivo por el que una programación no admite modificaciones.
 *
 * @param session - Programación administrativa evaluada.
 * @param now - Reloj de referencia.
 * @returns Motivo descriptivo, o cadena vacía si sigue siendo editable.
 */
export function sessionImmutabilityMessage(
  session: AdminModuleSessionApiDto,
  now: Date = new Date(),
): string {
  if (isAdminSessionEditable(session, now)) {
    return '';
  }
  if (session.status === 'CANCELLED') {
    return 'Edición bloqueada por inmutabilidad histórica: programación cancelada.';
  }
  if (session.status === 'FINISHED') {
    return 'Edición bloqueada por inmutabilidad histórica: programación cerrada o finalizada.';
  }
  return 'Edición bloqueada por inmutabilidad histórica: la última sesión ya finalizó.';
}

/** Bloque borrador del modal de programación con horario, ubicación y disertante. */
export interface SessionScheduleDraft {
  readonly id?: number | undefined;
  readonly sessionDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly facilityId: number | null;
  readonly customLocation: string;
  readonly modality: SessionModality;
  readonly instructor: WriteTrainingModuleInstructorDto;
}

/** Sesión elegida para cancelarla sin tocar las demás de su programación. */
export interface ScheduleCancellationTarget {
  readonly session: AdminModuleSessionApiDto;
  readonly schedule: AdminModuleScheduleApiDto;
}

/** Draft del modal de programación (uno o más bloques, cupo y estado de inscripción). */
export interface TrainingSessionDraft {
  readonly module: Pick<TrainingModuleApiDto, 'id' | 'name'>;
  readonly isRegistrationOpen: boolean;
  readonly capacity: number | null;
  readonly schedules: readonly SessionScheduleDraft[];
}
