import type { BadgeColor } from '@shared/components/ui-elements/badge/badge.component';

import type { TrackingAlert } from './booklet.models';

/** Metadatos visuales y accesibles de una alerta del panel de seguimiento. */
export interface TrackingAlertMeta {
  /** Etiqueta breve visible en el badge y en el filtro. */
  readonly label: string;
  /** Descripción accesible del motivo de la alerta. */
  readonly description: string;
  /** Color semántico de `app-badge`. */
  readonly color: BadgeColor;
}

/** Códigos de alerta en el orden de presentación del panel de seguimiento. */
export const TRACKING_ALERT_CODES: readonly TrackingAlert[] = [
  'REVIEW_OVERDUE',
  'KEY_DATE_OVERDUE',
  'NO_REVIEWER',
  'NO_ADVISOR',
];

/** Mapeo único de alertas operativas a texto visible, descripción accesible y color. */
export const TRACKING_ALERT_META: Readonly<Record<TrackingAlert, TrackingAlertMeta>> = {
  REVIEW_OVERDUE: {
    label: 'Revisión vencida',
    description: 'Revisión con más de 14 días',
    color: 'danger',
  },
  KEY_DATE_OVERDUE: {
    label: 'Fecha clave vencida',
    description: 'Fecha clave vencida',
    color: 'danger',
  },
  NO_REVIEWER: {
    label: 'Sin revisor',
    description: 'Cuadernillo sin revisor asignado',
    color: 'warning',
  },
  NO_ADVISOR: {
    label: 'Sin Asesor Personal de Formación',
    description: 'Cuadernillo sin Asesor Personal de Formación',
    color: 'warning',
  },
};

/**
 * Formatea los días transcurridos desde un envío.
 *
 * @param days - Días calendario en Bolivia transcurridos desde la fecha de envío.
 */
export function formatDaysSinceSubmission(days: number): string {
  if (days === 1) {
    return '1 día';
  }
  return `${days} días`;
}
