/**
 * Modelos del historial formativo del dirigente.
 * Corresponden a los contratos HTTP de `/api/v1/me/training-history`,
 * `/api/v1/leaders/{personId}/training-history`, `/api/v1/leaders/{personId}/prior-modules`,
 * `/api/v1/leaders/{personId}/training-levels`, `/api/v1/training-levels`,
 * `/api/v1/training-history/leaders` y `/api/v1/files`.
 */

import type { RoverProgramming } from '@shared/components/rover-programmings';


/** Origen de un módulo aprobado: calculado por el sistema o registro manual previo al sistema. */
export type ModuleApprovalOrigin = 'SYSTEM' | 'MANUAL_REGISTRATION';

/** Origen de un nivel obtenido: Registro manual o Confirmación de nivel. */
export type TrainingLevelOrigin = 'MANUAL_REGISTRATION' | 'LEVEL_CONFIRMATION';

/** Carácter del módulo: obligatorio en algún requisito de nivel de sus líneas, o voluntario. */
export type ModuleKind = 'MANDATORY' | 'VOLUNTARY';

/** Persona referida en el historial (quién registró u otorgó); sin CI ni correo. */
export interface PersonRefDto {
  /** Identificador de la persona. */
  readonly personId: number;
  /** Nombre completo. */
  readonly fullName: string;
}

/** Dirigente dueño del historial. */
export interface TrainingHistoryLeaderDto {
  /** Identificador de la persona. */
  readonly personId: number;
  /** Nombre completo. */
  readonly fullName: string;
  /** Carnet de Identidad. */
  readonly ci: string;
}

/** Nivel de formación vigente obtenido por el dirigente. */
export interface TrainingLevelEntryDto {
  /** Código estable del nivel (p. ej. `PJ_BASIC`). */
  readonly levelCode: string;
  /** Nombre visible del nivel. */
  readonly levelName: string;
  /** Código de la línea de formación del nivel. */
  readonly lineCode: string;
  /** Fecha en que se obtuvo (`yyyy-MM-dd`). */
  readonly grantedOn: string;
  /** Instante en que se registró (ISO-8601 UTC). */
  readonly grantedAt: string;
  /** Cómo se obtuvo el nivel. */
  readonly origin: TrainingLevelOrigin;
  /** Quién lo otorgó. */
  readonly grantedBy: PersonRefDto | null;
}

/** Nivel en cuya aprobación se usó un módulo. */
export interface UsedInLevelDto {
  /** Código del nivel. */
  readonly levelCode: string;
  /** Fecha de la Confirmación de nivel (`yyyy-MM-dd`). */
  readonly confirmedOn: string;
}

/** Módulo del historial: una aprobación (o no aprobación) por programación o registro manual. */
export interface TrainingModuleEntryDto {
  /** Identificador del módulo. */
  readonly moduleId: number;
  /** Nombre del módulo. */
  readonly moduleName: string;
  /** Códigos de las líneas de formación del módulo. */
  readonly lineCodes: readonly string[];
  /** Obligatorio o voluntario. */
  readonly kind: ModuleKind;
  /** Niveles en cuyos requisitos el módulo es obligatorio. */
  readonly mandatoryForLevelCodes: readonly string[];
  /** Indica si el módulo está aprobado. */
  readonly approved: boolean;
  /** Fecha de aprobación (`yyyy-MM-dd`); `null` si no está aprobado. */
  readonly approvalDate: string | null;
  /** Indica si hoy (hora de Bolivia) es un módulo presentable. */
  readonly presentableToday: boolean;
  /** Niveles vigentes en cuya aprobación se usó, del más reciente al más antiguo; vacío si no se usó. */
  readonly usedInLevels: readonly UsedInLevelDto[];
  /** Nivel del cuadernillo en curso cuyo tercer envío lo incluye como voluntario; `null` si no está reservado. */
  readonly reservedForLevelCode: string | null;
  /** Origen de la aprobación. */
  readonly origin: ModuleApprovalOrigin;
  /** Quién cargó el registro manual; `null` si el origen es el sistema. */
  readonly registeredBy: PersonRefDto | null;
  /** Archivo del certificado del registro manual; `null` si el origen es el sistema. */
  readonly certificateFileId: number | null;
}

/** Módulo en el que el dirigente es disertante; las sesiones canceladas no cuentan. */
export interface TaughtModuleEntryDto {
  /** Identificador del módulo. */
  readonly moduleId: number;
  /** Nombre del módulo. */
  readonly moduleName: string;
  /** Sesiones ya disertadas. */
  readonly deliveredSessions: number;
  /** Fecha de la última sesión disertada (`yyyy-MM-dd`). */
  readonly lastDeliveredOn: string | null;
  /** Sesiones por disertar, incluidas las de hoy. */
  readonly pendingSessions: number;
  /** Fecha de la próxima sesión (`yyyy-MM-dd`). */
  readonly nextSessionOn: string | null;
}

/** Historial formativo de un dirigente. */
export interface TrainingHistoryDto {
  /** Dirigente dueño del historial. */
  readonly leader: TrainingHistoryLeaderDto;
  /** Fecha de referencia del cálculo de presentable (`yyyy-MM-dd`, hoy en Bolivia). */
  readonly asOf: string;
  /** Niveles vigentes. */
  readonly levels: readonly TrainingLevelEntryDto[];
  /** Módulos: por fecha de aprobación descendente y los no aprobados al final. */
  readonly modules: readonly TrainingModuleEntryDto[];
  /** Módulos en los que es disertante, por nombre. */
  readonly taughtModules: readonly TaughtModuleEntryDto[];
  /** Participaciones anteriores a la promoción. */
  readonly roverProgrammings?: readonly RoverProgramming[];
}

/** Datos para registrar a mano un módulo aprobado antes del sistema. */
export interface RegisterPriorModuleDto {
  /** Módulo aprobado. */
  readonly moduleId: number;
  /** Fecha de aprobación (`yyyy-MM-dd`); no puede ser futura. */
  readonly approvalDate: string;
  /** Certificado subido antes con el propósito `PRIOR_MODULE_CERTIFICATE`. */
  readonly certificateFileId: number;
  /** Observaciones opcionales. */
  readonly notes?: string | null;
}

/** Registro manual de módulo previo creado. */
export interface PriorModuleRecordDto {
  /** Identificador del registro. */
  readonly id: number;
  /** Dirigente al que pertenece. */
  readonly personId: number;
  /** Módulo aprobado. */
  readonly moduleId: number;
  /** Fecha de aprobación (`yyyy-MM-dd`). */
  readonly approvalDate: string;
  /** Siempre `MANUAL_REGISTRATION`. */
  readonly origin: 'MANUAL_REGISTRATION';
  /** Quién lo cargó. */
  readonly registeredBy: PersonRefDto;
  /** Instante del registro (ISO-8601 UTC). */
  readonly registeredAt: string;
  /** Certificado vinculado. */
  readonly certificateFileId: number;
}

/** Archivo subido devuelto por `POST /api/v1/files`. */
export interface UploadedFileDto {
  /** Identificador del archivo. */
  readonly id: number;
  /** Nombre original. */
  readonly originalName: string;
  /** Content-Type guardado. */
  readonly contentType: string;
  /** Tamaño en bytes. */
  readonly sizeBytes: number;
}

/** Dirigente encontrado al buscar por Carnet de Identidad o nombre. */
export interface LeaderSearchResultDto {
  /** Identificador de la persona. */
  readonly personId: number;
  /** Nombre completo. */
  readonly fullName: string;
  /** Carnet de Identidad. */
  readonly ci: string;
  /** Grupo scout del dirigente, si tiene. */
  readonly groupName: string | null;
}

/** Longitud máxima del motivo de retiro de un nivel, sin contar espacios de los extremos. */
export const WITHDRAWAL_REASON_MAX_LENGTH = 255;

/** Datos para registrar a mano un nivel ya obtenido. */
export interface GrantTrainingLevelDto {
  /** Código del nivel del catálogo. */
  readonly levelCode: string;
  /** Fecha en que se obtuvo (`yyyy-MM-dd`); no puede ser futura en hora de Bolivia. */
  readonly grantedOn: string;
  /** Certificado opcional subido antes con el propósito `TRAINING_LEVEL_CERTIFICATE`. */
  readonly certificateFileId?: number;
}

/** Retiro de un nivel otorgado. */
export interface TrainingLevelWithdrawalDto {
  /** Motivo del retiro. */
  readonly reason: string;
  /** Instante del retiro (ISO-8601 UTC). */
  readonly withdrawnAt: string;
  /** Quién lo retiró. */
  readonly withdrawnBy: PersonRefDto;
}

/** Nivel otorgado a un dirigente, vigente o retirado. */
export interface LeaderTrainingLevelDto {
  /** Identificador del nivel otorgado; identifica el retiro. */
  readonly id: number;
  /** Código estable del nivel (p. ej. `PJ_BASIC`). */
  readonly levelCode: string;
  /** Nombre visible del nivel. */
  readonly levelName: string;
  /** Código de la línea de formación del nivel. */
  readonly lineCode: string;
  /** Fecha en que se obtuvo (`yyyy-MM-dd`). */
  readonly grantedOn: string;
  /** Instante en que se registró (ISO-8601 UTC). */
  readonly grantedAt: string;
  /** Cómo se obtuvo el nivel. */
  readonly origin: TrainingLevelOrigin;
  /** Quién lo otorgó. */
  readonly grantedBy: PersonRefDto;
  /** Certificado de respaldo; `null` si no se adjuntó. */
  readonly certificateFileId: number | null;
  /** `true` si está vigente; `false` si fue retirado. */
  readonly current: boolean;
  /** Datos del retiro; `null` si está vigente. */
  readonly withdrawal: TrainingLevelWithdrawalDto | null;
}

/** Nivel de formación del catálogo (`GET /api/v1/training-levels`). */
export interface TrainingLevelCatalogItemDto {
  /** Código estable del nivel; se envía como `levelCode` al registrarlo. */
  readonly code: string;
  /** Nombre visible del nivel. */
  readonly name: string;
  /** Código de la línea de formación (`PJ`, `GI`, `AE`). */
  readonly trainingLineCode: string;
  /** Nombre visible de la línea de formación. */
  readonly lineName: string;
  /** Indica si el nivel está activo. */
  readonly isActive: boolean;
}
