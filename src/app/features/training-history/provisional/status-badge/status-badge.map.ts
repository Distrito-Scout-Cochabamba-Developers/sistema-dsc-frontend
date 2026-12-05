import type { BadgeColor } from '@shared/components/ui-elements/badge/badge.component';

/** Códigos de estado de dominio que pinta {@link StatusBadgeComponent}. */
export type StatusBadgeCode =
  | 'APPROVED'
  | 'NOT_APPROVED'
  | 'PRESENTABLE'
  | 'NOT_PRESENTABLE'
  | 'MANDATORY'
  | 'VOLUNTARY'
  | 'USED_IN_LEVEL'
  | 'SYSTEM'
  | 'MANUAL_REGISTRATION'
  | 'LEVEL_CONFIRMATION';

/** Etiqueta y color de un estado de dominio. */
export interface StatusBadgeAppearance {
  /** Etiqueta en español según GLOSSARY. */
  readonly label: string;
  /** Color semántico de `app-badge`. */
  readonly color: BadgeColor;
}

/** Mapeo único estado → etiqueta y color (provisional hasta #187). */
export const STATUS_BADGE_MAP: Readonly<Record<StatusBadgeCode, StatusBadgeAppearance>> = {
  APPROVED: { label: 'Aprobado', color: 'success' },
  NOT_APPROVED: { label: 'No aprobado', color: 'danger' },
  PRESENTABLE: { label: 'Presentable', color: 'info' },
  NOT_PRESENTABLE: { label: 'No presentable', color: 'default' },
  MANDATORY: { label: 'Obligatorio', color: 'primary' },
  VOLUNTARY: { label: 'Voluntario', color: 'secondary' },
  USED_IN_LEVEL: { label: 'Usado en nivel', color: 'warning' },
  SYSTEM: { label: 'Sistema', color: 'default' },
  MANUAL_REGISTRATION: { label: 'Registro manual', color: 'info' },
  LEVEL_CONFIRMATION: { label: 'Confirmación de nivel', color: 'success' },
};
