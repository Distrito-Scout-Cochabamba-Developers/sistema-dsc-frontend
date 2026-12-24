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

/** Los cuadernillos cerrados no admiten cambios ni decisiones de asesoría. */
export function isBookletClosed(status: BookletStatus): boolean {
  return status === 'LEVEL_CONFIRMED' || status === 'NOT_APPROVED';
}

/** Estado de un vínculo de asesoría. */
export type AdvisoryStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'TERMINATED' | 'CANCELLED';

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
  readonly bookletStatus: BookletStatus;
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

/** Lo que el dirigente debe resolver para que su asesor pueda hacer el envío que sigue. */
export type SubmissionBlocker = 'BRANCH_MISSING' | 'BRANCH_UPDATE_PENDING';

/** Asesoría vista por su asesor. */
export interface MyAdvisoryDto extends AdvisoryDto {
  /** Envío que el asesor puede hacer ahora; ausente si no le toca ninguno. */
  readonly nextSubmission?: NextSubmissionDto | null;
  /** Qué impide hacer el envío que sigue; ausente si nada lo impide. */
  readonly submissionBlocker?: SubmissionBlocker | null;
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

/** Tipo de módulo formativo en el cotejo del tercer envío. */
export type TrainingModuleKind = 'MANDATORY' | 'VOLUNTARY';

/** Requisito de módulos de un nivel formativo en la instantánea del tercer envío. */
export interface ModuleCheckRequirementDto {
  readonly minMandatory: number;
  readonly total: number;
}

/** Módulo aprobado presentado en el tercer envío. */
export interface PresentedModuleDto {
  readonly moduleId: number;
  readonly name: string;
  readonly kind: TrainingModuleKind;
  /** Fecha `yyyy-MM-dd` de aprobación del módulo. */
  readonly approvalDate: string;
}

/** Resultado del cotejo de módulos presentables para un nivel. */
export interface ModuleCheckDto {
  /** Fecha `yyyy-MM-dd` en la que se evaluó el cotejo. */
  readonly asOf: string;
  readonly levelCode: string;
  readonly requirement?: ModuleCheckRequirementDto | null;
  readonly modules: readonly PresentedModuleDto[];
  readonly mandatoryCount: number;
  readonly totalCount: number;
  /** `null` cuando no hay requisito configurado para el nivel. */
  readonly meetsRequirement: boolean | null;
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
  /** Instantánea del cotejo de módulos; presente solo en el tercer envío. */
  readonly moduleCheck?: ModuleCheckDto | null;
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
  /** Módulos presentables elegidos por el asesor; solo en el tercer envío. */
  readonly presentedModuleIds?: readonly number[] | undefined;
}

/** Avance de la subida de un envío. */
export type SubmissionUpload =
  | {
      readonly kind: 'uploading';
      /** Porcentaje subido; `null` si se desconoce el total. */
      readonly percent: number | null;
    }
  | { readonly kind: 'completed'; readonly submission: SubmissionDto };

/** Estado final con el que se cierra un cuadernillo. */
export type BookletClosureStatus = 'LEVEL_CONFIRMED' | 'NOT_APPROVED';

/** Registro de cierre de un cuadernillo (nivel confirmado o marcado como no aprobado). */
export interface BookletClosureDto {
  readonly status: BookletClosureStatus;
  readonly reason?: string | null;
  readonly closedBy: BookletPersonDto;
  readonly closedAt: string;
}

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
  /** Envío que sigue, aunque algo impida hacerlo todavía. */
  readonly nextSubmission?: NextSubmissionDto | null;
  /** Qué impide hacer el envío que sigue; ausente si nada lo impide. */
  readonly submissionBlocker?: SubmissionBlocker | null;
  readonly submissions: readonly BookletSubmissionSummaryDto[];
  /** Presente cuando el cuadernillo está cerrado (`LEVEL_CONFIRMED` o `NOT_APPROVED`). */
  readonly closure?: BookletClosureDto | null;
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

/** Miembro elegible de la Comisión Revisora para este cuadernillo. */
export interface ReviewerCandidateDto extends BookletPersonDto {
  readonly scoutGroup?: string | null;
  readonly activeReviews: number;
  readonly sameScoutGroup: boolean;
  readonly ledBranch: boolean;
}

/** Asignación manual condicionada al estado visto al abrir el detalle. */
export interface ReassignReviewerRequest {
  readonly reviewerPersonId: number;
  readonly expectedAssignmentId: number | null;
  readonly reason: string;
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

/** Alertas operativas de un cuadernillo activo en el panel de seguimiento. */
export type TrackingAlert =
  | 'REVIEW_OVERDUE'
  | 'KEY_DATE_OVERDUE'
  | 'NO_REVIEWER'
  | 'NO_ADVISOR';

/** Grupo scout resumido dentro del panel de seguimiento. */
export interface TrackingScoutGroupDto {
  readonly id: number;
  readonly name: string;
}

/** Envío vigente de un cuadernillo dentro del panel de seguimiento. */
export interface TrackingCurrentSubmissionDto {
  readonly id: number;
  readonly number: number;
  readonly version: number;
  readonly status: SubmissionStatus;
  readonly submittedAt: string;
  /** Días calendario en Bolivia transcurridos desde la fecha de envío. */
  readonly daysSinceSubmission: number;
}

/** Fila del panel de seguimiento de cuadernillos (`GET /api/v1/booklets/tracking`). */
export interface TrackingItemDto {
  readonly id: number;
  readonly leader: BookletPersonDto;
  readonly levelCode: string;
  readonly levelName: string;
  readonly branch?: BookletBranchDto | null;
  readonly scoutGroup?: TrackingScoutGroupDto | null;
  readonly advisor?: BookletPersonDto | null;
  readonly reviewer?: BookletPersonDto | null;
  readonly status: BookletStatus;
  readonly startedAt: string;
  readonly currentSubmission?: TrackingCurrentSubmissionDto | null;
  readonly keyDates?: BookletKeyDatesDto | null;
  readonly alerts: readonly TrackingAlert[];
}

/** Opciones de filtro devueltas por el panel de seguimiento, sin aplicar filtros activos. */
export interface TrackingOptionsDto {
  readonly scoutGroups: readonly TrackingScoutGroupDto[];
  readonly advisors: readonly BookletPersonDto[];
  readonly reviewers: readonly BookletPersonDto[];
}

/** Respuesta de `GET /api/v1/booklets/tracking`. */
export interface BookletTrackingDto {
  readonly items: readonly TrackingItemDto[];
  readonly options: TrackingOptionsDto;
  /** Días configurados para revisar un envío; pasados estos, alerta `REVIEW_OVERDUE`. */
  readonly reviewDays: number;
}

/** Filtros opcionales combinables del panel de seguimiento. */
export interface BookletTrackingFilters {
  readonly status?: string;
  readonly levelCode?: string;
  readonly branchCode?: string;
  readonly scoutGroupId?: number | string;
  readonly advisorPersonId?: number | string;
  readonly reviewerPersonId?: number | string;
  readonly alert?: string;
}

/** Cambio de estado en una asignación de revisor del detalle de cuadernillo. */
export interface ReviewAssignmentChangeDto {
  readonly status: ReviewAssignmentStatus;
  /** Ausente cuando el cambio fue automático del sistema. */
  readonly changedBy?: BookletPersonDto | null;
  readonly changedAt: string;
  readonly reason?: string | null;
}

/** Asignación de revisor con su historial completo dentro del detalle del cuadernillo. */
export interface BookletReviewAssignmentDto {
  readonly id: number;
  readonly reviewer: BookletPersonDto;
  readonly status: ReviewAssignmentStatus;
  readonly assignedAt: string;
  readonly changes: readonly ReviewAssignmentChangeDto[];
}

/** Detalle completo de un cuadernillo para supervisión (`GET /api/v1/booklets/{id}/detail`). */
export interface BookletDetailDto {
  readonly booklet: BookletDto;
  readonly submissions: readonly SubmissionDto[];
  readonly advisories: readonly AdvisoryDto[];
  readonly reviewAssignments: readonly BookletReviewAssignmentDto[];
}

/** Decisión por fila en la confirmación de niveles por lotes. */
export type LevelConfirmationDecision = 'CONFIRM' | 'NOT_YET';

/** Cuadernillo con tercer envío aprobado pendiente de confirmación (`GET /api/v1/level-confirmations/pending`). */
export interface PendingLevelConfirmationDto {
  readonly bookletId: number;
  readonly leader: BookletPersonDto;
  readonly levelCode: string;
  readonly levelName: string;
  readonly branch?: BookletBranchDto | null;
  readonly scoutGroup?: string | null;
  readonly advisor?: BookletPersonDto | null;
  readonly approvedAt: string;
  readonly moduleCheck: ModuleCheckDto;
}

/** Decisión individual enviada en un lote de confirmación de niveles. */
export interface LevelConfirmationDecisionInput {
  readonly bookletId: number;
  readonly decision: LevelConfirmationDecision;
}

/** Solicitud para confirmar niveles por lotes (`POST /api/v1/level-confirmations`). */
export interface ConfirmLevelsRequest {
  readonly decisions: readonly LevelConfirmationDecisionInput[];
}

/** Respuesta de `POST /api/v1/level-confirmations`. */
export interface ConfirmLevelsResponseDto {
  readonly confirmedBookletIds: readonly number[];
  readonly pendingBookletIds: readonly number[];
}
