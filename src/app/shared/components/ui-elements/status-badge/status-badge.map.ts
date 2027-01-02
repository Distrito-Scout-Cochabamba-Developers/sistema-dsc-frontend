import type { BadgeColor } from '@shared/components/ui-elements/badge/badge.component';

/** Códigos de estado de dominio que pinta {@link StatusBadge}. */
export type StatusBadgeCode =
  // Historial formativo y módulos
  | 'APPROVED'
  | 'NOT_APPROVED'
  | 'PRESENTABLE'
  | 'NOT_PRESENTABLE'
  | 'MANDATORY'
  | 'VOLUNTARY'
  | 'SYSTEM'
  | 'MANUAL_REGISTRATION'
  | 'LEVEL_CONFIRMATION'
  | 'LEVEL_CURRENT'
  | 'LEVEL_WITHDRAWN'
  // Cuadernillo (Booklet.status)
  | 'AWAITING_ADVISOR'
  | 'IN_PROGRESS'
  | 'THIRD_SUBMISSION_APPROVED'
  | 'LEVEL_CONFIRMED'
  // Vínculo de asesoría (Advisory.status)
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'TERMINATED'
  | 'CANCELLED'
  // Comisión Revisora y asignaciones (Membership.status, Assignment.status)
  | 'PENDING'
  | 'INVITATION_CANCELLED'
  | 'EXPIRED'
  | 'REMOVED'
  | 'REPLACED'
  // Envíos (Submission.status)
  | 'UNDER_REVIEW'
  | 'OBSERVED'
  | 'NOT_SUBMITTED'
  // Fechas clave (KeyDate.status)
  | 'UPCOMING'
  | 'DUE_SOON'
  | 'OVERDUE'
  | 'MET'
  // Historial de grupo, rama y cargo (BranchRecord.isCurrent, isPrimary)
  | 'CURRENT'
  | 'PRIMARY';

/** Etiqueta y color de un estado de dominio. */
export interface StatusBadgeAppearance {
  /** Etiqueta en español según GLOSSARY. */
  readonly label: string;
  /** Color semántico de `app-badge`. */
  readonly color: BadgeColor;
}

/** Mapeo único estado → etiqueta y color. */
export const STATUS_BADGE_MAP: Readonly<Record<StatusBadgeCode, StatusBadgeAppearance>> = {
  // Historial formativo y módulos
  APPROVED: { label: 'Aprobado', color: 'success' },
  NOT_APPROVED: { label: 'No aprobado', color: 'danger' },
  PRESENTABLE: { label: 'Presentable', color: 'info' },
  NOT_PRESENTABLE: { label: 'No presentable', color: 'default' },
  MANDATORY: { label: 'Obligatorio', color: 'primary' },
  VOLUNTARY: { label: 'Voluntario', color: 'secondary' },
  SYSTEM: { label: 'Sistema', color: 'default' },
  MANUAL_REGISTRATION: { label: 'Registro manual', color: 'info' },
  LEVEL_CONFIRMATION: { label: 'Confirmación de nivel', color: 'success' },
  LEVEL_CURRENT: { label: 'Vigente', color: 'success' },
  LEVEL_WITHDRAWN: { label: 'Retirado', color: 'danger' },

  // Cuadernillo
  AWAITING_ADVISOR: { label: 'En espera de Asesor Personal de Formación', color: 'warning' },
  IN_PROGRESS: { label: 'En curso', color: 'info' },
  THIRD_SUBMISSION_APPROVED: { label: 'Tercer envío aprobado', color: 'success' },
  LEVEL_CONFIRMED: { label: 'Nivel confirmado', color: 'success' },

  // Vínculo de asesoría
  REQUESTED: { label: 'Solicitado', color: 'warning' },
  ACCEPTED: { label: 'Aceptado', color: 'success' },
  REJECTED: { label: 'Rechazado', color: 'danger' },
  TERMINATED: { label: 'Terminado', color: 'default' },
  CANCELLED: { label: 'Cancelado', color: 'default' },

  // Comisión Revisora y asignaciones
  PENDING: { label: 'Pendiente', color: 'warning' },
  INVITATION_CANCELLED: { label: 'Cancelada', color: 'default' },
  EXPIRED: { label: 'Expirado', color: 'default' },
  REMOVED: { label: 'Dado de baja', color: 'danger' },
  REPLACED: { label: 'Reemplazado', color: 'default' },

  // Envíos
  UNDER_REVIEW: { label: 'En revisión', color: 'info' },
  OBSERVED: { label: 'Observado', color: 'warning' },
  NOT_SUBMITTED: { label: 'No realizado', color: 'default' },

  // Fechas clave
  UPCOMING: { label: 'Próxima', color: 'default' },
  DUE_SOON: { label: 'Por vencer', color: 'warning' },
  OVERDUE: { label: 'Vencida', color: 'danger' },
  MET: { label: 'Cumplida', color: 'success' },

  // Historial de grupo, rama y cargo
  CURRENT: { label: 'Actual', color: 'success' },
  PRIMARY: { label: 'Principal', color: 'primary' },
};
