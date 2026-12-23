/** Persona mencionada por la API del cuadernillo. */
export interface BookletPersonDto {
  readonly personId: number;
  readonly fullName: string;
}

/** Rama de un cuadernillo. */
export interface BookletBranchDto {
  readonly code: string;
  readonly name: string;
}

/** Estado de un cuadernillo. */
export type BookletStatus =
  | 'AWAITING_ADVISOR'
  | 'IN_PROGRESS'
  | 'THIRD_SUBMISSION_APPROVED'
  | 'LEVEL_CONFIRMED'
  | 'NOT_APPROVED';

/** Estado de un vínculo de asesoría. */
export type AdvisoryStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'TERMINATED';

/** Cambio de estado de un vínculo de asesoría. */
export interface AdvisoryChangeDto {
  readonly status: AdvisoryStatus;
  readonly changedBy: BookletPersonDto;
  readonly changedAt: string;
  readonly reason?: string | null;
}

/** Vínculo entre un dirigente en vías de aprobación y su Asesor Personal de Formación. */
export interface AdvisoryDto {
  readonly id: number;
  readonly bookletId: number;
  readonly leader: BookletPersonDto;
  readonly advisor: BookletPersonDto;
  readonly levelCode: string;
  readonly status: AdvisoryStatus;
  readonly requestedAt: string;
  readonly changes: readonly AdvisoryChangeDto[];
}

/** Estado de una fecha clave. */
export type KeyDateStatus = 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'MET';

/** Fecha clave estimada de la práctica supervisada. */
export interface KeyDateDto {
  /** Fecha `yyyy-MM-dd`. */
  readonly date: string;
  readonly status: KeyDateStatus;
  /** Venció sin cumplirse a tiempo; sigue en `true` aunque el envío se haya hecho después. */
  readonly overdue: boolean;
}

/** Fechas clave calculadas al hacer el primer envío. */
export interface BookletKeyDatesDto {
  /** Inicio estimado de la práctica supervisada, `yyyy-MM-dd`. */
  readonly startDate: string;
  readonly cycleEnd: KeyDateDto;
  readonly secondSubmission: KeyDateDto;
  readonly thirdSubmission: KeyDateDto;
}

/** Parámetros vigentes de los plazos, para explicarlos antes del primer envío. */
export interface DeadlineRulesDto {
  /** Reunión límite del primer envío (del último ciclo, si hay más de uno). */
  readonly deadlineMeeting: number;
  /** Reunión límite en Rovers; solo llega si el cuadernillo aún no tiene rama. */
  readonly roversDeadlineMeeting?: number | null;
  readonly meetingsPerCycle: number;
  readonly cycles: number;
  /** Días tras el fin del último ciclo para el segundo envío. */
  readonly secondSubmissionDays: number;
  /** Años tras el inicio para el tercer envío. */
  readonly thirdSubmissionYears: number;
}

/** Estado de un envío. */
export type SubmissionStatus = 'UNDER_REVIEW' | 'OBSERVED' | 'APPROVED';

/** Resumen de una versión de un envío. */
export interface BookletSubmissionSummaryDto {
  readonly number: number;
  readonly version: number;
  readonly status: SubmissionStatus;
}

/** Envío que sigue en el proceso. */
export interface NextSubmissionDto {
  readonly number: number;
  readonly version: number;
  /** `false` si el envío todavía no se puede hacer en el sistema. */
  readonly available: boolean;
}

/** Tipo de archivo de un envío. */
export type SubmissionFileKind = 'BOOKLET' | 'PROGRAM_CYCLE' | 'ATTACHMENT';

/** Archivo de un envío. */
export interface SubmissionFileDto {
  /** Identificador del archivo dentro del envío. */
  readonly id: number;
  /** Identificador para descargarlo con `GET /files/{fileId}`. */
  readonly fileId: number;
  readonly kind: SubmissionFileKind;
  readonly name: string;
  readonly sizeBytes: number;
  /** Observación del revisor sobre este archivo. */
  readonly observation?: string | null;
}

/** Resultado de la revisión de un envío. */
export type ReviewResult = Exclude<SubmissionStatus, 'UNDER_REVIEW'>;

/** Revisión terminada de un envío. */
export interface SubmissionReviewDto {
  readonly result: ReviewResult;
  readonly reviewer: BookletPersonDto;
  readonly finishedAt: string;
}

/** Versión de un envío, con sus archivos y su revisión. */
export interface SubmissionDto {
  readonly id: number;
  readonly bookletId: number;
  readonly number: number;
  readonly version: number;
  readonly status: SubmissionStatus;
  readonly submittedAt: string;
  readonly submittedBy: BookletPersonDto;
  /** Se hizo después de la fecha límite. */
  readonly isLate: boolean;
  readonly files: readonly SubmissionFileDto[];
  readonly review?: SubmissionReviewDto | null;
}

/** Datos para hacer un envío. */
export interface NewSubmission {
  /** Número de envío que la pantalla mostraba; si ya no es el siguiente, la API lo rechaza. */
  readonly expectedNumber: number;
  /** Versión que la pantalla mostraba. */
  readonly expectedVersion: number;
  /** Cuadernillo en PDF. */
  readonly booklet: File;
  /** Ciclo de programa en Excel. */
  readonly programCycle: File;
  readonly attachments: readonly File[];
  /** Rama confirmada por el asesor; solo en el primer envío. */
  readonly confirmedBranchCode?: string | undefined;
}

/** Avance de la subida de un envío. */
export type SubmissionUpload =
  | {
      readonly kind: 'uploading';
      /** Porcentaje subido; `null` si se desconoce el total. */
      readonly percent: number | null;
    }
  | { readonly kind: 'completed'; readonly submission: SubmissionDto };

/** Cuadernillo de la práctica supervisada. */
export interface BookletDto {
  readonly id: number;
  readonly leader: BookletPersonDto;
  readonly levelCode: string;
  readonly levelName: string;
  readonly status: BookletStatus;
  readonly startedAt: string;
  readonly branch?: BookletBranchDto | null;
  readonly leaderCurrentBranch?: BookletBranchDto | null;
  readonly branchUpdatePending: boolean;
  readonly advisory?: AdvisoryDto | null;
  readonly reviewer?: BookletPersonDto | null;
  readonly deadlineRules: DeadlineRulesDto;
  /** Ausente hasta el primer envío. */
  readonly keyDates?: BookletKeyDatesDto | null;
  readonly nextSubmission?: NextSubmissionDto | null;
  readonly submissions: readonly BookletSubmissionSummaryDto[];
}

/** Motivo por el que el dirigente no puede iniciar un cuadernillo. */
export type BookletStartBlockedReason =
  | 'LEVEL_COMPLETED'
  | 'THIRD_SUBMISSION_REQUIRED'
  | 'BOOKLET_ACTIVE';

/** Indica si el dirigente puede iniciar un cuadernillo y de qué nivel. */
export interface BookletStartDto {
  readonly canStart: boolean;
  readonly levelCode?: string | null;
  readonly levelName?: string | null;
  readonly blockedReason?: BookletStartBlockedReason | null;
}

/** Respuesta de `GET /api/v1/me/booklets`. */
export interface MyBookletsDto {
  readonly start: BookletStartDto;
  readonly booklets: readonly BookletDto[];
}

/** Asesor Personal de Formación elegible. */
export interface TrainingAdvisorDto extends BookletPersonDto {
  readonly scoutGroup?: string | null;
}

/** Estado de una asignación de revisor. */
export type ReviewAssignmentStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'REPLACED';

/** Resumen del cuadernillo incluido en una asignación de revisor. */
export interface ReviewAssignmentBookletDto {
  readonly id: number;
  readonly leader: BookletPersonDto;
  readonly levelCode: string;
  readonly branch?: BookletBranchDto | null;
}

/** Asignación de un miembro de la Comisión Revisora a un cuadernillo. */
export interface ReviewAssignmentDto {
  readonly id: number;
  readonly booklet: ReviewAssignmentBookletDto;
  readonly status: ReviewAssignmentStatus;
  readonly assignedAt: string;
  /** Identificador del envío pendiente de revisión, si hay uno `UNDER_REVIEW`. */
  readonly pendingSubmissionId?: number | null;
}

/** Observación de texto sobre un archivo concreto de un envío. */
export interface FileObservationInput {
  /** Identificador del archivo dentro del envío (`SubmissionFileDto.id`). */
  readonly submissionFileId: number;
  readonly text: string;
}

/** Solicitud para terminar la revisión de un envío (`POST /api/v1/submissions/{id}/review`). */
export interface FinishReviewRequest {
  readonly result: ReviewResult;
  readonly observations: readonly FileObservationInput[];
}
