/**
 * Contratos del calendario (`GET /api/v1/calendar/sessions`).
 * `moduleCode` es el id del módulo en texto (el catálogo de módulos ya no tiene `code`).
 */

import type { SessionSchedule } from '@shared/utils/session-when';

/** Estado de programación alineado a `TrainingModuleSessionStatus`. */
export type CalendarSessionStatus =
  | 'SCHEDULED'
  | 'OPEN'
  | 'FULL'
  | 'IN_PROGRESS'
  | 'FINISHED'
  | 'CANCELLED';

/** Tipo de disertante asignado a una sesión. */
export type CalendarInstructorType = 'INTERNAL' | 'EXTERNAL';

/**
 * Disertante asignado a una sesión o bloque de programación en el calendario.
 */
export interface CalendarSessionInstructorApiDto {
  readonly type: CalendarInstructorType;
  readonly fullName: string;
  readonly phone: string | null;
  readonly institution: string | null;
  readonly personId: number | null;
  readonly userId: number | null;
  readonly partNumber?: number | null;
}

/** Línea o nivel de formación. */
export interface CalendarCodeNameApiDto {
  readonly code: string;
  readonly name: string;
}

/**
 * Sesión visible en el calendario (`GET /api/v1/calendar/sessions`).
 * `isEnrolled` solo es significativo con Bearer; anónimo siempre `false`.
 */
export interface CalendarSessionApiDto {
  readonly id: number;
  readonly moduleCode: string;
  readonly moduleName: string;
  readonly moduleTypeCode: string;
  readonly moduleTypeName: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly location: string | null;
  readonly status: CalendarSessionStatus;
  readonly capacity: number | null;
  readonly enrolledCount: number;
  readonly remainingSeats: number | null;
  readonly isEnrolled: boolean;
  /** Mismo criterio que valida la inscripción en el servidor (fin, cierre, cupo y asistencia). */
  readonly isEnrollmentOpen: boolean;
  /** Si la persona inscrita todavía puede cancelar su inscripción; ausente equivale a `false`. */
  readonly canCancelEnrollment?: boolean;
  /** Sesiones no canceladas, en orden cronológico. */
  readonly schedules?: readonly SessionSchedule[];
  /** Todas las líneas de formación del módulo; `moduleTypeName` solo trae la primera. */
  readonly lines?: readonly CalendarCodeNameApiDto[];
  /** Niveles de formación en los que el módulo es obligatorio. */
  readonly mandatoryLevels?: readonly CalendarCodeNameApiDto[];
  readonly instructor?: CalendarSessionInstructorApiDto | null;
  readonly instructors?: readonly CalendarSessionInstructorApiDto[];
}

/** Respuesta 201 de `POST /api/v1/calendar/sessions/{id}/enrollments`. */
export interface CalendarEnrollmentApiDto {
  readonly enrollmentId: number;
  readonly session: CalendarSessionApiDto;
}

/** Insignia visual de una tarjeta de sesión. */
export type CalendarSessionBadge =
  | 'available'
  | 'enrolled'
  | 'full'
  | 'closed'
  | 'finished'
  | 'cancelled';

/** Modo de presentación de la página. */
export type CalendarViewMode = 'month' | 'list';
