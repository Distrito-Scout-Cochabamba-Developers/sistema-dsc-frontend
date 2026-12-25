import type { SubmissionBlocker } from '@core/models/submission-blocker';
import type { SubmissionStepInput } from '@shared/components/indicators/submission-stepper/submission-stepper';
import type { StatusBadgeCode } from '@shared/components/ui-elements/status-badge/status-badge';

/** Línea o nivel de formación. */
export interface HomeCatalogItem {
  readonly code: string;
  readonly name: string;
}

/** Fecha y horario de una sesión. */
export interface HomeSchedule {
  readonly startsAt: string;
  readonly endsAt: string;
}

/** Programación del calendario, con lo necesario para decidir la inscripción desde la portada. */
export interface HomeSession {
  readonly id: number;
  /** Id del módulo de formación en texto. */
  readonly moduleCode: string;
  readonly moduleName: string;
  /** Línea principal del módulo; se usa si faltan `lines`. */
  readonly moduleTypeCode?: string;
  readonly moduleTypeName?: string;
  /** Líneas de formación del módulo; ausente en un backend anterior. */
  readonly lines?: readonly HomeCatalogItem[];
  /** Niveles que piden el módulo como obligatorio; ausente en un backend anterior. */
  readonly mandatoryLevels?: readonly HomeCatalogItem[];
  /** Sesiones no canceladas, en orden; ausente en un backend anterior. */
  readonly schedules?: readonly HomeSchedule[];
  readonly startsAt: string;
  readonly endsAt: string;
  readonly location: string | null;
  readonly status: string;
  /** Cupos libres; `null` si no hay límite. */
  readonly remainingSeats: number | null;
  readonly isEnrolled: boolean;
  readonly isEnrollmentOpen: boolean;
  /** Si la persona puede cancelar su inscripción; ausente en un backend anterior. */
  readonly canCancelEnrollment?: boolean;
}

/** Respuesta al inscribirse a una programación. */
export interface HomeEnrollment {
  readonly enrollmentId: number;
  readonly session: HomeSession;
}

/** Fecha clave de un cuadernillo. */
export interface HomeKeyDate {
  readonly date: string;
  readonly status: 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'MET';
  readonly overdue: boolean;
}

/** Cuadernillo propio, con lo mínimo para la portada. */
export interface HomeBooklet {
  readonly id: number;
  readonly levelCode: string;
  readonly levelName: string;
  readonly status: Extract<
    StatusBadgeCode,
    | 'AWAITING_ADVISOR'
    | 'IN_PROGRESS'
    | 'THIRD_SUBMISSION_APPROVED'
    | 'LEVEL_CONFIRMED'
    | 'NOT_APPROVED'
  >;
  readonly advisory?: {
    readonly status: 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'TERMINATED' | 'CANCELLED';
    readonly advisor: { readonly fullName: string };
  } | null;
  readonly reviewer?: { readonly fullName: string } | null;
  readonly keyDates?: {
    readonly secondSubmission: HomeKeyDate;
    readonly thirdSubmission: HomeKeyDate;
  } | null;
  readonly nextSubmission?: { readonly number: number; readonly version: number } | null;
  /** Qué impide hacer el envío que sigue; ausente si nada lo impide. */
  readonly submissionBlocker?: SubmissionBlocker | null;
  readonly submissions: readonly SubmissionStepInput[];
}

/** Cuadernillos propios y si se puede iniciar otro. */
export interface HomeBooklets {
  readonly start: {
    readonly canStart: boolean;
    readonly levelCode?: string | null;
    readonly levelName?: string | null;
  };
  readonly booklets: readonly HomeBooklet[];
}

/** Historial formativo propio, con lo mínimo para la portada. */
export interface HomeTrainingHistory {
  readonly leader: { readonly fullName: string };
  readonly levels: readonly { readonly levelName: string; readonly grantedOn: string }[];
  readonly modules: readonly {
    readonly moduleId: number;
    readonly approved: boolean;
    readonly presentableToday: boolean;
  }[];
}

/** Tarea que espera a la persona de la sesión. */
export interface HomeTask {
  readonly id: string;
  readonly text: string;
  readonly path: string;
}

/** Acción importante de la portada. */
export interface HomeStep {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly action: {
    readonly label: string;
    readonly path: string;
    readonly queryParams?: Readonly<Record<string, number>>;
  } | null;
  readonly deadline: HomeKeyDate | null;
  /** Cuadernillo del paso; solo si hay varios abiertos y hay que distinguirlos. */
  readonly booklet?: HomeBooklet;
}
