import type { AuditTimelineEvent } from '@shared/components/ui-elements/audit-timeline/audit-timeline.component';
import { STATUS_BADGE_MAP } from '@shared/components/ui-elements/status-badge/status-badge.map';

import type { BookletReviewAssignmentDto, ReviewAssignmentStatus } from './booklet.models';

function actionText(status: ReviewAssignmentStatus, reviewerName: string): string {
  switch (status) {
    case 'PENDING':
      return `Asignado a ${reviewerName}`;
    case 'ACCEPTED':
      return `Asignación aceptada por ${reviewerName}`;
    case 'REJECTED':
      return `Asignación rechazada por ${reviewerName}`;
    case 'REPLACED':
      return `Revisor ${reviewerName} reemplazado`;
  }
}

/**
 * Traduce los cambios de las asignaciones de revisor de un cuadernillo a eventos de
 * {@link AuditTimelineEvent}.
 *
 * @param assignments - Asignaciones de revisor del cuadernillo.
 * @returns Eventos con actor (o «Sistema» si fue automático), fecha, transición y motivo opcional.
 */
export function reviewAssignmentsToTimelineEvents(
  assignments: readonly BookletReviewAssignmentDto[],
): readonly AuditTimelineEvent[] {
  const events: AuditTimelineEvent[] = [];

  for (const assignment of assignments) {
    const reviewerName = assignment.reviewer.fullName;

    if (assignment.changes.length === 0) {
      events.push({
        id: `${assignment.id}-initial`,
        at: assignment.assignedAt,
        actor: 'Sistema',
        action: actionText(assignment.status, reviewerName),
        before: null,
        after: STATUS_BADGE_MAP[assignment.status].label,
        reason: null,
      });
      continue;
    }

    assignment.changes.forEach((change, index) => {
      const previous = index > 0 ? assignment.changes[index - 1] : null;
      events.push({
        id: `${assignment.id}-${index}-${change.status}-${change.changedAt}`,
        at: change.changedAt,
        actor: change.changedBy?.fullName ?? 'Sistema',
        action: actionText(change.status, reviewerName),
        before: previous ? STATUS_BADGE_MAP[previous.status].label : null,
        after: STATUS_BADGE_MAP[change.status].label,
        reason: change.reason?.trim() ? change.reason.trim() : null,
      });
    });
  }

  return events;
}
