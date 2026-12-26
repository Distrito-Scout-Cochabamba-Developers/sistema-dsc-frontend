/**
 * Contratos del calendario (`GET /api/v1/calendar/sessions`).
 * `moduleCode` es el id del módulo en texto (el catálogo de módulos ya no tiene `code`).
 */

import type { ModuleProgramming } from '@shared/components/module-card/module-programming';

/** Estado de programación alineado a `TrainingModuleSessionStatus`. */
export type CalendarSessionStatus =
  | 'SCHEDULED'
  | 'OPEN'
  | 'FULL'
  | 'IN_PROGRESS'
  | 'FINISHED'
  | 'CANCELLED';

/** Programación visible en el calendario; `isEnrolled` siempre es `false` sin sesión iniciada. */
export interface CalendarSessionApiDto extends ModuleProgramming {
  readonly status: CalendarSessionStatus;
  readonly capacity: number | null;
}

/** Modo de presentación de la página. */
export type CalendarViewMode = 'month' | 'list';
