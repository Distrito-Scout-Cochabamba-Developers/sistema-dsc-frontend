/**
 * Códigos de rol persistidos en `role.code` (JWT claim `roles`).
 * No usar abreviaturas: coinciden con la semilla del backend.
 */
export const AUTH_ROLE_CODES = [
  'ADMIN',
  'DISTRICT_DIRECTOR',
  'COMMUNICATIONS_OFFICER',
  'DISTRICT_SECRETARY',
  'FINANCE_COMMISSIONER',
  'YOUTH_PROGRAM_COORDINATOR',
  'ADULT_RESOURCES_COORDINATOR',
  'QUARTERMASTER',
  'OPERATIONS_OFFICER',
  'BRANCH_COMMISSIONER',
  'DISTRICT_TRAINING_MANAGER',
] as const;

/** Código de rol emitido por la API. */
export type AuthRoleCode = (typeof AUTH_ROLE_CODES)[number];

/** Roles que crean, editan o eliminan módulos en el catálogo curricular. */
export const CATALOG_ADMIN_ROLES = [
  'ADMIN',
  'DISTRICT_SECRETARY',
] as const satisfies readonly AuthRoleCode[];

/** Roles que acceden a `/admin/modulos` y pueden programar módulos de formación. */
export const TRAINING_CATALOG_ROLES = [
  'ADMIN',
  'DISTRICT_SECRETARY',
  'ADULT_RESOURCES_COORDINATOR',
] as const satisfies readonly AuthRoleCode[];

/** Roles que administran requisitos de formación por nivel. */
export const CURRICULUM_CONFIG_ROLES = [
  'ADULT_RESOURCES_COORDINATOR',
  'DISTRICT_DIRECTOR',
  'DISTRICT_SECRETARY',
] as const satisfies readonly AuthRoleCode[];

/**
 * Roles que anotan la lista de asistencia de cualquier sesión (espejo de
 * `AttendanceRegistrationRoles` del backend). El Disertante no tiene rol: anota sus propias sesiones.
 */
export const ATTENDANCE_REGISTRATION_ROLES = [
  'DISTRICT_SECRETARY',
  'ADULT_RESOURCES_COORDINATOR',
] as const satisfies readonly AuthRoleCode[];

/** Roles que corrigen una lista de asistencia ya anotada (espejo de `AttendanceCorrectionRoles`). */
export const ATTENDANCE_CORRECTION_ROLES = [
  'DISTRICT_SECRETARY',
] as const satisfies readonly AuthRoleCode[];

/**
 * Roles que consultan el historial formativo de cualquier dirigente (espejo de
 * `TrainingHistoryReadRoles`). Un dirigente solo ve el suyo.
 */
export const TRAINING_HISTORY_READER_ROLES = [
  'DISTRICT_SECRETARY',
  'DISTRICT_TRAINING_MANAGER',
  'ADULT_RESOURCES_COORDINATOR',
] as const satisfies readonly AuthRoleCode[];

/** Roles que registran a mano módulos aprobados antes del sistema (espejo de `PriorModuleRegistrationRoles`). */
export const PRIOR_MODULE_REGISTRATION_ROLES = [
  'DISTRICT_TRAINING_MANAGER',
] as const satisfies readonly AuthRoleCode[];

/** Roles que registran y retiran niveles de formación a mano (espejo de `TrainingLevelGrantRoles`). */
export const TRAINING_LEVEL_GRANT_ROLES = [
  'DISTRICT_TRAINING_MANAGER',
  'ADULT_RESOURCES_COORDINATOR',
] as const satisfies readonly AuthRoleCode[];

/**
 * Roles que supervisan cuadernillos y vínculos de asesoría (espejo de
 * `BookletSupervisionRoles` del backend).
 */
export const BOOKLET_SUPERVISION_ROLES = [
  'DISTRICT_TRAINING_MANAGER',
  'ADULT_RESOURCES_COORDINATOR',
] as const satisfies readonly AuthRoleCode[];

/** Roles que invitan y dan de baja en la Comisión Revisora; los demás de supervisión solo consultan. */
export const REVIEW_COMMISSION_MANAGER_ROLES = [
  'DISTRICT_TRAINING_MANAGER',
] as const satisfies readonly AuthRoleCode[];

/**
 * Roles que listan y confirman niveles por lotes (espejo de
 * `TrainingLevelConfirmationRoles` del backend).
 */
export const LEVEL_CONFIRMATION_ROLES = [
  'DISTRICT_TRAINING_MANAGER',
] as const satisfies readonly AuthRoleCode[];
