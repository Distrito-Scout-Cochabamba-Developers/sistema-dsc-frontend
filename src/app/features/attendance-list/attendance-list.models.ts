/**
 * Modelos de la lista de asistencia por sesión.
 * Corresponden a los contratos HTTP de `/api/v1/attendance-lists` y
 * `/api/v1/sessions/{scheduleId}/attendance-list` (incluidas sus correcciones).
 */

/**
 * Tipo de inscrito según su condición y su cuenta al inscribirse; no cambia si después se promueve.
 * `UNKNOWN` si no se registró su condición.
 */
export type AttendeeType = 'LEADER' | 'ROVER' | 'ROVER_WITHOUT_ACCOUNT' | 'UNKNOWN';

/**
 * Alcance de las sesiones a anotar: `mine` (donde el usuario es Disertante) o `all`
 * (solo roles de registro de asistencia).
 */
export type AttendanceSessionScope = 'mine' | 'all';

/**
 * Por qué no se puede anotar una lista pendiente: sesión cancelada, aún no iniciada o plazo del
 * Disertante cerrado al terminar la programación.
 */
export type AttendanceRecordingBlock = 'CANCELLED' | 'NOT_STARTED' | 'CLOSED';

/** Persona usuaria que anotó o corrigió una lista. */
export interface UserRefDto {
  /** Identificador del usuario. */
  readonly userId: number;
  /** Identificador de la persona del usuario. */
  readonly personId: number;
  /** Nombre completo para mostrar. */
  readonly fullName: string;
}

/** Inscrito de la programación dentro de la lista de una sesión. */
export interface AttendeeDto {
  /** Inscripción a la programación; identifica la entrada de la lista. */
  readonly enrollmentId: number;
  /** Persona inscrita. */
  readonly personId: number;
  /** Nombres. */
  readonly firstName: string;
  /** Apellidos. */
  readonly lastName: string;
  /** Número de Carnet de Identidad. */
  readonly ciNumber: string;
  /** Extensión del Carnet de Identidad; `null` si no aplica. */
  readonly ciExtension: string | null;
  /** Tipo de inscrito al inscribirse. */
  readonly attendeeType: AttendeeType;
  /** Asistió; `null` si la lista aún no está anotada. */
  readonly present: boolean | null;
}

/** Sesión que el usuario puede ver para anotar su lista (`GET /api/v1/attendance-lists/sessions`). */
export interface AttendanceSessionDto {
  /** Identificador de la sesión. */
  readonly scheduleId: number;
  /** Identificador de la programación del módulo. */
  readonly programmingId: number;
  /** Nombre del módulo de formación. */
  readonly moduleName: string;
  /** Número de la sesión dentro de la programación. */
  readonly partNumber: number;
  /** Fecha de la sesión (`yyyy-MM-dd`). */
  readonly sessionDate: string;
  /** Hora de inicio (`HH:mm`). */
  readonly startTime: string;
  /** Hora de fin (`HH:mm`). */
  readonly endTime: string;
  /** La sesión o su programación están canceladas. */
  readonly cancelled: boolean;
  /** La lista ya fue anotada. */
  readonly isRecorded: boolean;
  /** El usuario puede anotarla ahora. */
  readonly canRecord: boolean;
  /** Por qué no puede anotarla; `null` si puede o si ya está anotada. */
  readonly recordingBlock: AttendanceRecordingBlock | null;
}

/** Filtros de `GET /api/v1/attendance-lists/sessions`; los omitidos los decide la API. */
export interface AttendanceSessionsQuery {
  /** Alcance de las sesiones. */
  readonly scope?: AttendanceSessionScope;
  /** Fecha mínima de la sesión (`yyyy-MM-dd`). */
  readonly from?: string;
  /** Fecha máxima de la sesión (`yyyy-MM-dd`). */
  readonly to?: string;
}

/** Lista de asistencia de una sesión, anotada o no. */
export interface AttendanceListDto {
  /** Identificador de la sesión. */
  readonly scheduleId: number;
  /** Identificador de la programación del módulo. */
  readonly programmingId: number;
  /** Nombre del módulo de formación. */
  readonly moduleName: string;
  /** Fecha de la sesión (`yyyy-MM-dd`). */
  readonly sessionDate: string;
  /** La sesión o su programación están canceladas. */
  readonly cancelled: boolean;
  /** La lista ya fue anotada. */
  readonly isRecorded: boolean;
  /** Quién anotó la lista; `null` si no está anotada. */
  readonly recordedBy: UserRefDto | null;
  /** Instante ISO-8601 UTC de la anotación; `null` si no está anotada. */
  readonly recordedAt: string | null;
  /** El usuario puede anotarla ahora. */
  readonly canRecord: boolean;
  /** Por qué no puede anotarla; `null` si puede o si ya está anotada. */
  readonly recordingBlock: AttendanceRecordingBlock | null;
  /** El usuario puede corregirla: solo la Secretaría Distrital y si ya está anotada. */
  readonly canCorrect: boolean;
  /** Inscritos ordenados por apellidos y nombres. */
  readonly attendees: readonly AttendeeDto[];
}

/** Asistencia de un inscrito al anotar o corregir. */
export interface AttendanceEntryDto {
  /** Inscripción a la programación. */
  readonly enrollmentId: number;
  /** Asistió. */
  readonly present: boolean;
}

/** Cuerpo de la anotación: todas las inscripciones de la programación, presentes y ausentes. */
export interface RecordAttendanceListDto {
  /** Una entrada por inscripción. */
  readonly entries: readonly AttendanceEntryDto[];
}

/** Cuerpo de una corrección de la Secretaría Distrital; las entradas sin cambio se ignoran. */
export interface CorrectAttendanceListDto {
  /** Entradas a corregir. */
  readonly entries: readonly AttendanceEntryDto[];
  /** Motivo opcional, de hasta 255 caracteres. */
  readonly reason?: string | null;
}

/** Corrección de una entrada de la lista, del historial de la sesión. */
export interface AttendanceCorrectionDto {
  /** Identificador de la corrección. */
  readonly id: number;
  /** Inscripción corregida. */
  readonly enrollmentId: number;
  /** Nombre completo del inscrito. */
  readonly attendeeFullName: string;
  /** Tipo de inscrito al inscribirse. */
  readonly attendeeType: AttendeeType;
  /** Valor anterior. */
  readonly previousPresent: boolean;
  /** Valor nuevo. */
  readonly newPresent: boolean;
  /** Motivo; `null` si no hubo. */
  readonly reason: string | null;
  /** Quién corrigió. */
  readonly correctedBy: UserRefDto;
  /** Instante ISO-8601 UTC de la corrección. */
  readonly correctedAt: string;
}
