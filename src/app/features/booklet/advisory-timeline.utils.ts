import type { AuditTimelineEvent } from '@shared/components/ui-elements/audit-timeline/audit-timeline.component';
import { STATUS_BADGE_MAP } from '@shared/components/ui-elements/status-badge/status-badge.map';

import type { AdvisoryDto, AdvisoryStatus } from './booklet.models';

function actionText(status: AdvisoryStatus, advisorName: string): string {
  switch (status) {
    case 'REQUESTED':
      return `Solicitud enviada a ${advisorName}`;
    case 'ACCEPTED':
      return `Vínculo aceptado con ${advisorName}`;
    case 'REJECTED':
      return `Solicitud rechazada por ${advisorName}`;
    case 'TERMINATED':
      return `Vínculo terminado con ${advisorName}`;
    case 'CANCELLED':
      return `Solicitud a ${advisorName} cancelada`;
  }
}

/**
 * Traduce los cambios de uno o más vínculos de asesoría a eventos de {@link AuditTimelineEvent}.
 *
 * @param advisories - Vínculos (por ejemplo todos los de un mismo cuadernillo).
 * @returns Eventos con actor, momento, transición de estado y motivo opcional.
 */
export function advisoriesToTimelineEvents(
  advisories: readonly AdvisoryDto[],
): readonly AuditTimelineEvent[] {
  const events: AuditTimelineEvent[] = [];

  for (const advisory of advisories) {
    const advisorName = advisory.advisor.fullName;

    if (advisory.changes.length === 0) {
      events.push({
        id: `${advisory.id}-initial`,
        at: advisory.requestedAt,
        actor: advisory.leader.fullName,
        action: actionText('REQUESTED', advisorName),
        before: null,
        after: STATUS_BADGE_MAP.REQUESTED.label,
        reason: null,
      });
      continue;
    }

    advisory.changes.forEach((change, index) => {
      const previous = index > 0 ? advisory.changes[index - 1] : null;
      events.push({
        id: `${advisory.id}-${index}-${change.status}-${change.changedAt}`,
        at: change.changedAt,
        actor: change.changedBy.fullName,
        action: actionText(change.status, advisorName),
        before: previous ? STATUS_BADGE_MAP[previous.status].label : null,
        after: STATUS_BADGE_MAP[change.status].label,
        reason: change.reason?.trim() ? change.reason.trim() : null,
      });
    });
  }

  return events;
}
