/**
 * Modelos del historial de rama del dirigente ("mi historial").
 * Corresponden a los contratos HTTP de `/api/v1/me/branch-history` y de los catálogos
 * `/api/v1/scout-groups`, `/api/v1/branches` y `/api/v1/scout-positions`.
 */

/**
 * Código estable de una rama: `CUBS` (Lobatos), `SCOUTS` (Exploradores),
 * `VENTURERS` (Pioneros) o `ROVERS` (Rovers).
 */
export type BranchCode = 'CUBS' | 'SCOUTS' | 'VENTURERS' | 'ROVERS';

/** Rama devuelta por `GET /api/v1/branches` y como rama actual del historial. */
export interface BranchDto {
  /** Código estable de la rama. */
  readonly code: BranchCode;
  /** Nombre visible (p. ej. `Exploradores`). */
  readonly name: string;
}

/** Grupo scout activo devuelto por `GET /api/v1/scout-groups`, ordenado por nombre. */
export interface ScoutGroupDto {
  /** Identificador numérico del grupo scout. */
  readonly id: number;
  /** Nombre del grupo scout. */
  readonly name: string;
}

/** Cargo del catálogo devuelto por `GET /api/v1/scout-positions`. */
export interface ScoutPositionDto {
  /** Identificador numérico del cargo. */
  readonly id: number;
  /** Nombre del cargo. */
  readonly name: string;
  /** Aclaración obligatoria que se muestra junto al cargo. */
  readonly description: string;
}

/** Registro del historial de rama: un periodo en el que el dirigente lideró una rama de un grupo scout. */
export interface BranchRecordDto {
  /** Identificador del registro. */
  readonly id: number;
  /** Grupo scout del registro. */
  readonly scoutGroupId: number;
  /** Nombre del grupo scout. */
  readonly scoutGroupName: string;
  /** Código de la rama liderada. */
  readonly branchCode: BranchCode;
  /** Nombre de la rama liderada. */
  readonly branchName: string;
  /** Cargo del catálogo. */
  readonly positionId: number;
  /** Nombre del cargo. */
  readonly positionName: string;
  /** Fecha de inicio (`yyyy-MM-dd`). */
  readonly startDate: string;
  /** Fecha de fin (`yyyy-MM-dd`); `null` si el registro está vigente. */
  readonly endDate: string | null;
  /** Indica si es el registro principal; solo puede haber un principal vigente. */
  readonly isPrimary: boolean;
  /** `true` si no tiene fecha de fin (calculado por el backend). */
  readonly isCurrent: boolean;
}

/** Historial de rama del dirigente autenticado. */
export interface BranchHistoryDto {
  /** Rama del registro principal vigente; `null` si no hay ninguno. */
  readonly currentBranch: BranchDto | null;
  /** Registros: el vigente primero y luego por `startDate` descendente. */
  readonly records: readonly BranchRecordDto[];
}

/** Datos para crear o corregir un registro del historial de rama. */
export interface WriteBranchRecordDto {
  /** Grupo scout del registro. */
  readonly scoutGroupId: number;
  /** Código de la rama liderada. */
  readonly branchCode: BranchCode;
  /** Cargo del catálogo. */
  readonly positionId: number;
  /** Fecha de inicio (`yyyy-MM-dd`); no puede ser futura. */
  readonly startDate: string;
  /** Fecha de fin (`yyyy-MM-dd`), mayor o igual al inicio y no futura; `null` si sigue vigente. */
  readonly endDate: string | null;
  /** Indica si es el registro principal. */
  readonly isPrimary: boolean;
}
